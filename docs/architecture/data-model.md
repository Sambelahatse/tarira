# Tarira — Initial data model

**Status:** conceptual relational model. This is not yet a Prisma schema or a database migration.

## 1. Core modeling principles

- One `families` row represents one independent genealogical tree.
- A user can belong to many families; membership and role are scoped to each family.
- A `persons` row belongs to exactly one family. The same real-world individual may therefore have separate local records in different trees.
- Cross-tree matching is represented by `person_links`; it never merges local records.
- Parent-child relationships and unions are separate concepts.
- Genealogical dates may be incomplete or estimated.
- Family-scoped data must always be queried through an authorized family context.
- Access to every person's detailed record, living or deceased, is controlled independently for each person.

## 2. Entities

### Account deletion requests

Account deletion export during the reflection period:
- During the 30-calendar-day reflection period, let the user request one of two export scopes before permanent deletion: (1) a full export containing the user's account data plus genealogical data and contributions the user is currently authorized to access across their family memberships; or (2) a personal-data-only export containing the user's own account/profile data and personal contribution history, without exporting other family members' genealogical profiles as a complete tree.
- Both export scopes must enforce current family membership, person-level visibility, media authorization, and all other access controls at generation time. A full export must not bypass privacy restrictions or disclose records the user cannot ordinarily access. Never include password hashes, raw session tokens, reset/verification tokens, or other authentication secrets.
- Export availability is a convenience during the reflection period and does not pause, extend, or cancel the 30-day deletion countdown. A user who cancels deletion may still request an export through the ordinary account-data export feature if one is later provided.
- Export format, delivery mechanism, download-link lifetime, encryption/password protection, and export-generation limits remain to be specified before implementation.

Account deletion is a user-initiated, delayed process. The user must explicitly confirm the request by entering the exact phrase `sudo delete my account`. Starting the request begins a 30-calendar-day reflection period; the user may cancel it during that period by re-authenticating with their current password and entering the exact phrase `sudo cancel account deletion`. On successful verification, cancel the pending deletion immediately and preserve the account and its access. If the 30-calendar-day reflection period expires without a successful cancellation, execute permanent account deletion automatically; do not require a second confirmation, another sign-in, or another phrase from the user. The deletion job must re-check that the request is still pending and the deadline has passed, then execute the defined retention/anonymization rules idempotently. Before accepting or completing the request, inspect every family tree created/owned by the account. If the user is the only active administrator of any such tree, block the deletion request from proceeding until another existing active member has been promoted to active `admin` for that tree. Never leave a family without at least one active administrator. The user must resolve every affected tree; Tarira must not automatically transfer ownership or silently delete a tree. After all affected trees have another active administrator, the deletion request may proceed through the remaining reflection period. When the 30-calendar-day reflection period ends and permanent account deletion is executed, preserve genealogical records and shared contributions created by that user in family trees where other members remain. This includes people, relationships, unions, events, media associations, comments, and historical proposals or other retained contribution records; do not delete or detach shared family content merely because its author account is deleted. Replace the deleted user's displayed authorship/attribution with the neutral label `Ancien membre` wherever that attribution is retained or shown, including relevant contribution and audit-history views. Permanently remove the user's account identity and authentication data (including credentials, active sessions, and account contact details) and ensure retained records cannot be used to recover or expose the deleted person's former account identity. For memberships in trees created/owned by other accounts, revoke access immediately as part of account deletion, but leave an anonymized historical membership entry for the relevant family administrators to review. Each affected family administrator decides whether to remove that historical membership entry entirely or retain it in the family membership history under the label `Ancien membre`. This decision affects only the historical membership trace: it never preserves access, restores the deleted account, or delays account deletion. Do not retain the former account's email or other identifying account data in the membership history. Preserve family operation and existing administrator assignments; the account-deletion safeguard must already have ensured that every tree created/owned by the user has another active admin. Define only the minimum technical retention needed for integrity, security, and legal obligations, and do not retain unnecessary personal account data. After permanent deletion, keep the former email address unavailable for reuse for a further 7 calendar days; once that cooldown expires, the address may be used to register a new account. Do not retain the deleted account's identifying data solely to enforce this cooldown; use a privacy-preserving mechanism such as a keyed, non-reversible address digest with tightly limited retention.

### `users`

Authenticated Tarira accounts.

Suggested fields:
- `id` (UUID, primary key)
- `email` (unique, normalized)
- `password_hash` (nullable if an external identity provider is used)
- `display_name`
- `preferred_locale` (`fr` or `mg`)
- `email_verified_at`
- `created_at`, `updated_at`, `deleted_at`

Authentication credentials must never be stored in plaintext. Passwords must contain at least 8 characters, including at least one uppercase letter, one lowercase letter, one digit, and one special character. Enforce this policy on both account creation and password changes, with authoritative validation on the server. In the initial release, users may reuse a previously used password; do not maintain password history yet. A later release is planned to prevent reuse of the three most recently used passwords. When implemented, store only secure password hashes and compare new passwords against the retained recent hashes; never store plaintext passwords. Do not check proposed passwords against external or known-compromised-password databases in the initial release. Email-address changes require the current password and verification of the proposed new address: create a pending change, send a single-use confirmation link to the new address, and retain the existing email as the account's active address until confirmation succeeds. On successful verification, atomically replace the email; expired or used links cannot be reused. Store only a secure hash of the verification token and avoid disclosing whether the proposed address is already registered. The initial release uses email/password authentication. For sign-in protection, after multiple failed password attempts, require a CAPTCHA challenge before allowing further sign-in attempts. Use an adaptive threshold and risk signals where available; do not lock or temporarily disable the user's account solely because of repeated incorrect passwords. Keep CAPTCHA challenges separate from general infrastructure-level rate limiting and abuse prevention, and avoid revealing internal thresholds or risk decisions. In the initial release, apply adaptive sign-in rate limiting using a combination of source IP, normalized account identifier, request frequency, and broader service-level abuse signals. Use shared/distributed counters across API instances, progressive throttling or short cooldowns, and stronger challenges when warranted. Do not permanently lock an account or rely on IP-only blocking, which can penalize shared networks; keep responses resistant to account enumeration and do not reveal thresholds or risk scores. The initial release does not include two-factor authentication (2FA); keep the authentication design extensible so an additional factor can be introduced in a later release. Do not apply extra verification or a special notification flow to unusual or unfamiliar sign-ins in the initial release: allow the sign-in under the ordinary email/password and CAPTCHA rules, without a separate in-app alert. This policy may be enhanced in a later release with an in-app notification for unusual sign-ins. Authenticated sessions have a maximum absolute lifetime of 7 days from creation; after expiry, the user must authenticate again. Do not silently extend a session beyond this seven-day lifetime. Do not impose an additional inactivity-based automatic logout; an otherwise valid session remains active until its seven-day absolute expiry or explicit revocation. A user may maintain authenticated sessions on multiple devices simultaneously without a product-imposed device-count limit. Track and revoke each device session independently; password reset revokes all sessions across devices. Email verification is optional: an unverified user may access and use their account and family tree; verification is encouraged as a security and account-recovery aid, not a prerequisite for ordinary access. Password recovery uses a time-limited, single-use reset link sent to the account email address. Opening the link redirects the user to a Tarira page where they enter and confirm a new password; after successful reset, the token is invalidated. Store only a secure hash of reset tokens. Each reset link is valid for 30 minutes, expires after that period, and can be used only once. After a successful reset, invalidate the link, revoke every existing authenticated session for that user across all devices, and create a fresh authenticated session for the device completing the reset; redirect that user to their Tarira family workspace. Protect password-reset requests with adaptive anti-abuse rate limiting rather than a single fixed quota. Evaluate signals such as normalized email address, source IP, request frequency, device/session signals where available, and suspicious automation patterns; apply proportionate temporary throttling or cooldowns and stronger challenges when warranted. Use shared/distributed counters so limits remain effective across API instances, and protect the email-delivery pipeline against bursts. Keep responses indistinguishable whether or not the email is registered, and do not expose internal risk decisions. Google sign-in is deferred to a later release; keep the account identity model extensible so a Google identity can later be linked to an existing user without duplicating the account or its family memberships.



### `pending_email_changes`

Pending account email-address changes awaiting proof of control of the proposed new address.

Suggested fields:
- `id` (UUID, primary key)
- `user_id` (FK → users)
- `new_email` (normalized proposed address; enforce uniqueness against existing account emails and other active pending changes)
- `verification_token_hash` (unique; store only a secure hash, never the raw token)
- `created_at`, `expires_at`, `consumed_at`, `cancelled_at`

Require the user's current password before creating a pending email change. Send a single-use verification link to the proposed new address, valid for 30 minutes. Keep the existing account email unchanged and usable until the link is successfully verified; only then atomically replace the account email and mark the pending change consumed. Expired, consumed, or cancelled links cannot be reused; the user must request a fresh link after expiration. Do not reveal whether the proposed address is already associated with another account. Record the request and completion in the security audit trail. After a successful email change, create an account-level in-app security notification for the user; do not send an email notification to the previous address in the initial release. Preserve the authenticated session on the device that completed and confirmed the email change, but immediately revoke all other active sessions for that user across devices. The current device must remain signed in without requiring reauthentication; other devices must sign in again using the new email address. Retain the previous email address in a restricted account-security history for 90 calendar days after the change, then permanently remove it from that history. Limit access to this history to authorized security/account-management operations; never expose it to other family members or use it as a public profile or membership-history field.

### `user_sessions`

One independently revocable authenticated session per signed-in device/browser.

Suggested fields:
- `id` (UUID, primary key)
- `user_id` (foreign key to `users`)
- `token_hash` (unique; never store the raw session token)
- `created_at`, `last_seen_at`, `expires_at`, `revoked_at`
- `user_agent` or normalized device metadata sufficient to display device type, operating system, and browser where detectable
- Optional security metadata such as a coarse IP address representation, subject to data-minimization and retention rules

Users can view their own active sessions in account security settings, including device/OS, browser, and last activity where available. Identify the current session in that list and allow the user to revoke any individual session immediately. Revocation invalidates that session only; other devices remain signed in. Expired and revoked sessions are not active and must not be shown as active. Session records must be scoped to their owning user and never expose raw credentials. Password reset continues to revoke all sessions across devices. Maintain a separate account connection-history record for each sign-in event, including timestamp, normalized device/OS and browser metadata where detectable, and source IP address for security review. Retain these connection-history records for 90 calendar days from the event, then delete them automatically. Keep this historical log distinct from active session records; restrict access to the account owner and authorized security operations, and apply data minimization and appropriate protection to IP addresses.

### `families`

One row per independent family tree.

Suggested fields:
- `id` (UUID, primary key)
- `name`, `description`
- `created_by` (FK → users)
- `default_locale` (`fr` or `mg`)
- `visibility` (private by default)
- `created_at`, `updated_at`, `archived_at`

### `family_memberships`

Joins users to family trees and stores the role in that tree.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (FK → families)
- `user_id` (FK → users)
- `role` (`admin`, `editor`, `member`)
- `status` (`active`, `suspended`, `left`)
- `joined_at`, `created_at`, `updated_at`

Constraints:
- Unique `(family_id, user_id)`.
- Only active memberships grant access.
- A family must always have at least one active admin. Enforce this in a transaction/service rule; a simple row-level check cannot guarantee it.

### `family_invitations`

Invitation-based access to a family.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (FK → families)
- `email` (normalized)
- `proposed_role`
- `token_hash` (unique)
- `invited_by` (FK → users)
- `expires_at`, `accepted_at`, `revoked_at`, `created_at`

Invitation tokens should be generated with a cryptographically secure random generator, shown only once, stored as hashes, and expire. Acceptance must verify the intended email/account and create or activate the membership transactionally.

Account registration and initial family creation:
- Public self-registration is enabled. A person may create a Tarira account directly from the website; the account creator is not joining an existing family at this stage.
- The initial registration flow creates the `users` account, one new `families` tree, and an active `family_memberships` row with role `admin` for that user, as one atomic operation. If any part fails, roll back the entire operation so there is no orphan account or ownerless family.
- The creator becomes the initial owner/administrator of that newly created family tree and can invite other people to join it.
- After registration, additional people join that family only through a valid invitation. An invitation may assign one of the supported roles (`admin`, `editor`, `member`); the inviter must be authorized to grant that role, and the family must always retain at least one active admin.
- A public account registration does not automatically grant access to any existing family. An account may later belong to multiple families through separate invitations/memberships.
- Collect the initial family/tree name during registration. The family and initial admin membership must be created in the same transaction as the account.

Tree creation plans and Premium tiers:
- The initial product uses a freemium model: the Free plan permits an account to create one family tree.
- Premium will offer multiple subscription formulas with different tree-creation limits. The number of Premium formulas, their names, prices, and exact tree limits are intentionally undecided and must be defined before billing is implemented.
- Model plan limits as configurable entitlements (for example, a maximum number of trees an account may create) rather than hard-coding a single Premium allowance. The eventual plan catalog should support several Premium tiers.
- The limit applies to trees created/owned by the account, not to the number of family trees the account may join through invitations. A Free account may therefore be an active member of multiple other people's trees.
- Every tree created by an account is independent and receives its own family-scoped membership, role, data, and privacy boundary. The creator becomes an active admin of each tree they create.
- Enforce the account's current plan entitlement in the API when creating a tree, using a transactional check or equivalent concurrency-safe rule. Do not rely on a disabled UI button as enforcement.
- The initial registration flow creates the account's first tree under the Free allowance. Creating additional trees requires a plan whose configured entitlement allows it.
- Account-level plan, subscription, and entitlement modeling remains to be designed before billing implementation; no payment provider or billing workflow is assumed at this stage.
- If a subscription expires or an account downgrades to a plan with a lower tree limit than its current number of created trees, start a configurable grace period. During the grace period, all existing trees remain accessible and no tree data is automatically deleted or archived.
- Before the grace period ends, notify the account owner in the application and ask them to choose which trees to keep within the new plan's limit.
- If the owner makes no choice before the grace period expires, apply a read-only restriction to the excess trees: they remain viewable, but users cannot modify their genealogical content or other data in those trees. Do not automatically archive or delete them; preserve their data.
- While the account is over its plan limit, block creation of additional trees. This restriction does not affect trees the account joins through invitations.
- The 7-calendar-day grace period starts **immediately when the downgrade takes effect or the Premium subscription actually expires**, provided that this event puts the account over its tree limit. A scheduled cancellation alone does not start the grace period before the subscription's effective expiration. During the 7 days, all trees remain accessible and writable.
- If the owner makes no selection before the 7-day grace period expires, do not automatically choose a subset of trees to remain writable: apply read-only mode to **all trees created by that account** until the owner explicitly selects which trees to keep within the current plan limit. Once the owner confirms the selection, only the selected trees remain writable; the others stay read-only. **The first confirmed selection is final immediately:** the owner cannot change it again, even if part of the 7-day grace period remains. This avoids silently prioritizing trees based on creation date or another arbitrary rule.
- Invitations to trees owned by other accounts do not count toward this account's created-tree limit and are not affected by a downgrade.

### `persons`

A local genealogical record belonging to exactly one tree.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (FK → families)
- `first_names`, `last_name`, `birth_name` (nullable where unknown)
- `gender` (optional; do not force a value)
- `biography`
- `birth_date_value`, `birth_date_precision`, `birth_date_end`
- `birth_place`
- `death_date_value`, `death_date_precision`, `death_date_end`
- `death_place`
- `is_living` (unknown should be representable)
- `visibility` (`ADMINS_ONLY`, `SELECTED_MEMBERS`, `ALL_MEMBERS`; safest default is `ADMINS_ONLY`)
- `created_by`, `updated_by` (FK → users)
- `created_at`, `updated_at`, `archived_at`

Date precision should support at least `exact`, `month`, `year`, `approximate`, `before`, `after`, and `range`. Do not fabricate day/month values for an uncertain date. The API should validate the combination of date value, precision, and optional end value.

Privacy behavior:
- The visibility setting is evaluated independently for each person; there is no automatic inheritance from parents, children, partners, events, or other related records.
- The same per-person visibility policy applies to living and deceased people: `ADMINS_ONLY` allows active family admins; `SELECTED_MEMBERS` allows active family admins plus explicitly granted active family members; `ALL_MEMBERS` allows all active family members.
- There is no automatic visibility expansion when a person is marked deceased. The existing `visibility` value remains in force, and the default for every new person is `ADMINS_ONLY` regardless of living status.
- A person's visibility setting does not grant access to the rest of the family tree, another family, or a cross-tree linked record.
- Administrators may always view records in their own family. Only administrators should be able to change a person's visibility or manage that person's access grants in the initial version.
- When a membership is suspended or becomes inactive, all access derived from that membership stops immediately, including person-specific grants.
- Unknown living status must be handled conservatively as living for privacy defaults and access checks until reviewed. A person's living/deceased status does not otherwise change the visibility rules.
- The API must enforce access on detail, list, search, graph, export, and media endpoints. Filter inaccessible records before pagination and aggregation to avoid leaking their existence through counts or relationship results.
- A private person's relationships and attached media must not reveal protected information. Do not return a hidden person's identifying details as a placeholder unless a future, explicit family setting defines that behavior.



### Person archival

Person removal in the initial version is **archival only**. There is no permanent-deletion workflow.

- An active family admin may archive a person directly.
- An active editor may submit an archival request through `proposed_changes`; a different active admin must review and approve it.
- Members cannot submit archival requests.
- Archival sets `persons.archived_at`; it does not physically delete the row.
- Archived people are excluded from the normal family tree, search, suggestions, and ordinary lists. Authorized admins can find archived records in a dedicated archive view.
- Only an active family admin can restore an archived person. Restoration clears `archived_at` and is audited.
- Preserve relationships, event associations, media associations, grants, and historical proposals while archived. They remain inaccessible through ordinary views and must not leak the archived person's details.
- Archiving and restoring a person must be recorded in `audit_logs`.
- No user role can permanently delete a person in the initial version. Any future permanent-erasure feature requires a separate product, retention, and legal-policy decision.

### `person_access_grants`

Explicit access grants for the `SELECTED_MEMBERS` visibility mode.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (FK → families)
- `person_id` (FK → persons)
- `user_id` (FK → users)
- `granted_by` (FK → users; must be an active admin of the same family)
- `created_at`, `revoked_at`
- Optional `expires_at` for temporary access

Constraints and validation:
- Unique active grant per `(person_id, user_id)` (use a partial unique index or equivalent transaction rule).
- Person and grant must belong to the same family; the grantee must have an active membership in that family.
- Granting access never creates a family membership and never grants access to other persons.
- Revocation, membership suspension, or membership departure immediately removes effective access. Keep revoked grant records for auditability.
- A grant is effective only while the person's visibility is `SELECTED_MEMBERS`; retain or revoke old grants according to the administrator's explicit choice when changing visibility.

A future version may add time-bounded grants and approval workflows, but the initial model can support expiry without requiring it in the first UI.

A database constraint or service rule must ensure that referenced people and their family IDs belong to the same family for every intra-tree relationship.

### `proposed_changes`

A review workflow for suggestions submitted by ordinary family members. It separates proposed content from the official genealogical records.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (FK → families)
- `entity_type` (for example `person`, `parent_child_relation`, `union`, `family_event`, `media_asset`)
- `entity_id` (nullable for a proposal to create a new record)
- `operation` (`create`, `update`, `archive`; archival requests are supported only for `person` records)
- `proposed_data` (JSON containing only validated, allow-listed fields for the entity type; for a person archival request, store a concise reason or request context rather than replacement person data)
- `base_version` or `base_updated_at` (the official record version observed when the proposal was submitted; null for create)
- `status` (`pending`, `needs_changes`, `approved`, `rejected`, `withdrawn`)
- `submitted_by` (FK → users)
- `reviewed_by` (FK → users, nullable)
- `review_note` (nullable)
- `created_at`, `updated_at`, `reviewed_at`, `applied_at`

Workflow and rules:
1. An active family member may submit a create or update proposal for supported family data. Submission never changes the official record. For person removal, only an active `editor` may submit an `archive` request; an `admin` may archive a person directly.
2. Only an active `admin` of that same family may review it. Editors and ordinary members cannot approve, reject, or request changes. The submitter cannot approve their own proposal, even if they are an admin; a different active admin must act.
3. Reviewers may approve, reject, or request changes. A request for changes sets `needs_changes`; the submitter may revise and resubmit it, returning it to `pending`.
4. Approval applies the proposal to the official record in a transaction, revalidating permissions, family ownership, privacy, and business constraints at approval time.
5. For updates, compare `base_version` / `base_updated_at` with the current record. If the official record changed meanwhile, do not silently overwrite it: mark it for renewed review or conflict resolution.
6. A proposal must not bypass person visibility. A member may only propose changes to a person they are authorized to access. Review queues must not disclose protected record details to unauthorized reviewers.
7. Members cannot request or perform person archival. Editors may request archival of a person they are authorized to access, but cannot archive the person directly. Only an active admin of the same family may approve an editor's archival request. The editor who submitted the request cannot approve it, even if their role later changes. Requests must not reveal protected person details to unauthorized reviewers. Visibility settings, access grants, memberships/roles, and cross-tree approvals remain administrator-controlled.
8. Validate proposed JSON against a strict schema per entity type; reject unknown fields and client-supplied family IDs, ownership fields, audit fields, or privileged flags.
9. Keep the submitted payload and review outcome for traceability. Record approval/rejection and application in `audit_logs`; do not store secrets or unnecessary sensitive data in review notes.
10. A submitter may withdraw their own pending proposal or archival request. Approved, rejected, or withdrawn proposals remain historical records and cannot be silently rewritten.

The application should display proposal status and reviewer feedback to its submitter. Notification delivery can be added later and is not required for the core data model.

### Direct person-record editing by admins and editors

Active family `admin` and `editor` memberships may directly create and update official person records in their own family, subject to person-level visibility, same-family ownership, field-level validation, and audit logging. Only active family admins may change a person's visibility or manage `person_access_grants`.

An active `member` cannot directly change an official person record. A member may submit a create or update proposal through `proposed_changes`; an active family admin other than the submitter must review it. Editors may also submit proposals, but their direct editing permissions do not grant proposal-review permissions. A submitter cannot approve their own proposal, even if their role later changes.

Person archival follows the rules in the Person archival section; permanent deletion is not available in the initial version.

### Direct relationship management by editors and admins

Active family `admin` and `editor` memberships may directly create, update, and remove official genealogical relationships within their own family, without proposal review. This applies to:
- `parent_child_relations` (parent-child edges)
- `unions` and `union_participants` (unions and their participants)

Every direct mutation must still enforce same-family ownership, person-level visibility and authorization, duplicate prevention, ancestry-cycle detection, and all relevant business constraints. Record these changes in `audit_logs`, including actor, action, affected relationship, and timestamp.

An active `member` cannot directly mutate official relationships. They may submit a proposal for an allowed create or update operation; an active family admin must review it. Editors may also submit proposals, but their direct relationship-management permission does not grant them proposal-review permission. For person removal, an active editor may request archival, but only a different active family admin may approve it. Members cannot submit archival requests. An active admin may archive directly. Archival is reversible; permanent deletion is not available in the initial version.

### `parent_child_relations`

Parent-child edges are separate records, not fixed `father_id` / `mother_id` columns.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (FK → families)
- `parent_person_id` (FK → persons)
- `child_person_id` (FK → persons)
- `relation_type` (`biological`, `adoptive`, `legal`, `step`, `guardian`, `other`)
- `notes`
- `created_by`, `created_at`, `updated_at`

Constraints and validation:
- Parent and child must be different people.
- Both people must belong to the stated family.
- Prevent duplicate equivalent edges.
- Detect and reject ancestry cycles.
- Do not assume every person has exactly two parents.

### `unions` and `union_participants`

Unions are independent from parent-child edges. This supports marriages, partnerships, multiple unions, and family recomposition.

`unions` suggested fields:
- `id`, `family_id`
- `union_type` (`marriage`, `partnership`, `other`)
- `status` (for example `ongoing`, `ended`, `unknown`)
- `start_date_value`, `start_date_precision`
- `end_date_value`, `end_date_precision`
- `notes`, `created_by`, `created_at`, `updated_at`

`union_participants` suggested fields:
- `union_id` (FK → unions)
- `person_id` (FK → persons)
- Composite primary key `(union_id, person_id)`.

Every participant must belong to the same family as the union. Use a join table rather than fixed `person_a_id` / `person_b_id` columns so the model is not artificially limited to two participants.

### `person_links`

An explicit proposed match between two local person records in different family trees.

Suggested fields:
- `id` (UUID, primary key)
- `source_family_id`, `source_person_id`
- `target_family_id`, `target_person_id`
- `status` (`pending`, `accepted`, `rejected`, `revoked`)
- `requested_by` (FK → users)
- `source_approved_by`, `target_approved_by` (FK → users, nullable)
- `requested_at`, `resolved_at`, `revoked_at`
- `review_note` (avoid copying sensitive profile details)

Rules:
1. Source and target families must be different.
2. Each person must belong to the family specified alongside it.
3. The requester must be an active administrator of the source family.
4. A separate active administrator of the target family must approve the request.
5. The link becomes `accepted` only after both sides' approvals have been recorded.
6. Rejection or revocation must retain an audit trail.
7. A link never merges records, copies profile fields, changes family membership, or grants access to the other tree.
8. Review notifications and screens expose only the minimum information needed; target profile details are not disclosed before authorization.
9. Do not infer transitive identity: if A is linked to B and B to C, do not automatically link A to C.

A future implementation may add a dedicated approval-history table to preserve every approval/rejection action, rather than relying only on the current status columns. This is recommended if multiple review rounds are supported.

### `family_events`

Family-scoped events such as births, deaths, weddings, reunions, and anniversaries.

Suggested fields:
- `id`, `family_id`
- `event_type`, `title`, `description`
- `event_date_value`, `event_date_precision`
- `place`
- `created_by`, `created_at`, `updated_at`

Use `family_event_people` (`event_id`, `person_id`, optional `participant_role`) to associate multiple people with an event. Event responses must not expose information about people the requesting member cannot view.

Event management permissions:
- Active family `admin` and `editor` memberships may directly create, update, and archive official family events in their own family.
- An active `member` may submit event creation or update proposals through `proposed_changes`; proposals never modify official event data until approved.
- Only an active family `admin` other than the submitter may approve, reject, or request changes to an event proposal. Editors may submit proposals but cannot review them.
- Event archival is reversible and follows the same admin/editor direct-management and member-proposal permissions. An editor's archival request requires approval by a different active admin.
- Event creation, updates, archival, and restoration must be audited.
- Every event read or mutation must enforce family membership and person-level privacy for all associated people. Filter inaccessible person associations and their identifying details before returning event data; do not leak protected details through titles, descriptions, participant lists, search, counts, or media.

### `media_assets` and associations

Store metadata for uploaded files; store file bytes with a dedicated media provider.

`media_assets` suggested fields:
- `id`, `family_id`
- `provider`, `provider_asset_id`, `storage_url`
- `original_filename`, `mime_type`, `size_bytes`
- `uploaded_by`, `created_at`, `deleted_at`

Use explicit association tables such as `person_media` and `family_event_media` with foreign keys. Validate that the associated record belongs to the same family as the asset. Do not accept arbitrary client-provided storage URLs as trusted media. Access to media attached to a person must be at least as restrictive as access to that person; use short-lived signed delivery URLs or an authenticated media proxy for private assets.

Media management permissions:
- Active family `admin` and `editor` memberships may directly upload, associate, update metadata for, and archive media assets in their own family, subject to family ownership, file validation, privacy, and audit rules.
- An active `member` cannot publish or modify family media directly. A member may propose adding a media asset through `proposed_changes`; the proposal must be reviewed by an active family admin other than the submitter.
- Member-uploaded files must remain in private staging storage and must not appear in family galleries, person profiles, event pages, search, or public delivery URLs until an admin approves the proposal. Approval promotes or associates the validated asset within a transaction; rejection or withdrawal schedules staged-file cleanup.
- Editors may submit media proposals but cannot review proposals. Members and editors cannot approve their own proposals; only a different active family admin may approve, reject, or request changes.
- A proposal must identify the intended family and target association without trusting client-supplied ownership fields. Validate MIME type, file size, file signature, malware scanning where available, and target-record access before publication.
- Archiving a media asset is reversible and must not physically remove a shared provider object while it remains referenced elsewhere. Permanent deletion is not part of the initial media workflow.
- Media delivery must enforce the visibility of every associated person or event. A media asset associated with multiple records must not expose protected content through a less restrictive association.
- Upload, approval, rejection, association changes, archival, and restoration must be recorded in `audit_logs`.

### `notifications`

In-app notifications only in the initial version. Email and SMS delivery are explicitly out of scope for now.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (nullable FK → families; null for account-level notifications such as a new-device sign-in)
- `recipient_user_id` (FK → users)
- `type` (controlled notification type, including account-security events such as `new_device_login`, plus invitation, proposal status, comment, event update, or moderation action)
- `title`, `body` (short localized display text or localization keys with structured parameters)
- `target_type`, `target_id` (nullable reference to the relevant in-family resource)
- `created_at`, `read_at` (nullable), `archived_at` (nullable)

Notification rules:
- Notifications are delivered and displayed only inside Tarira; do not send email or SMS in the initial version.
- When a successful sign-in creates a session on a device not previously recognized for that user, create an in-app `new_device_login` notification for the account owner. Include only safe context such as device/browser and approximate activity time where available; do not include credentials, session tokens, or unnecessary precise location data. Email alerts for new-device sign-ins are deferred; they may be considered for a later release.
- Create notifications only for users who are authorized to know about the underlying action. Notification content and target links must not reveal protected person, event, or media information.
- Re-check family membership and target visibility when a notification is opened. A notification must not grant access to a record.
- When membership is suspended or ends, stop delivering new family notifications to that user and prevent access to protected notification details from that family.
- Support marking a notification as read and archiving it. Keep notification delivery idempotent to avoid duplicates when an action is retried.
- Store notification type and structured parameters where possible so the interface can render French or Malagasy text using the user's preferred locale.
- Notification creation and read-state changes should be auditable where security-relevant. Notifications are not a substitute for the authoritative proposal or audit history.

### `comments`

Comments attached to an existing person, family event, or media asset. The initial version does not include independent discussion topics or forum threads.

Suggested fields:
- `id` (UUID, primary key)
- `family_id` (FK → families)
- `target_type` (`person`, `family_event`, `media_asset`)
- `target_id` (identifier of the target record)
- `author_user_id` (FK → users)
- `body` (comment text)
- `status` (`visible`, `hidden`; visible by default)
- `created_at`, `updated_at`, `hidden_at`, `hidden_by` (nullable)

Comment permissions and moderation:
- Any active member of a family may comment on a person, event, or media asset only if they are authorized to view that target.
- A comment inherits the privacy restrictions of its target. It must not appear in unauthorized lists, search results, notifications, exports, or previews, and must not disclose protected person or event details.
- Only active family admins may hide or restore comments in the initial version. Moderation actions must be audited and may include a moderation note.
- Hidden comments are excluded from ordinary views; retain them for moderation history rather than physically deleting them in the initial version.
- Validate family ownership and target visibility on both comment creation and every read. Do not trust client-supplied `family_id`, author, target ownership, or moderation fields.
- Enforce reasonable text length limits and sanitize rendered content to prevent script or markup injection. Comments are plain text in the initial version; no attachments, reactions, replies, or independent discussion threads are included.
- Comment creation and moderation must be rate-limited and recorded in `audit_logs`.

### `audit_logs`

Append-only records for security-relevant actions.

Suggested fields:
- `id`, `family_id` (nullable for account-level actions)
- `actor_user_id`
- `action`, `entity_type`, `entity_id`
- `metadata` (minimal JSON; never store passwords, tokens, or unnecessary sensitive data)
- `created_at`

Audit at least membership/role changes, invitations, person-link decisions, visibility changes, access-grant creation/revocation, sensitive profile edits, exports, comment creation and moderation, media lifecycle actions, and archival/restoration.

## 3. Simplified relationship map

```text
users ──< family_memberships >── families
families ──< persons ──< person_access_grants >── users
families ──< proposed_changes >── users
families ──< family_invitations
families ──< parent_child_relations >── persons
families ──< unions ──< union_participants >── persons
families ──< family_events ──< family_event_people >── persons
families ──< media_assets ──< person_media >── persons\nfamilies ──< comments (on persons, events, or media)\nusers ──< notifications >── families

person_links:
  (source family, source person) ── approved cross-tree match ──
  (target family, target person)
```

## 4. Data isolation and authorization

- Resolve the active user's membership before reading or mutating family-scoped records.
- Include `family_id` in all family-scoped repository operations.
- Validate same-family ownership for every intra-tree foreign-key relationship.
- Apply the person's visibility policy in addition to family membership and role checks; family membership alone is not sufficient for restricted living-person records.
- Treat member-submitted changes as untrusted proposals; never mutate official records until a different active admin approves them. Active editors may directly manage official parent-child relationships and unions in their own family, subject to all authorization and integrity checks; they cannot review proposals. Person-archival requests may be submitted by editors only and require approval by a different active family admin.
- Revalidate all authorization, privacy, same-family constraints, and record versions when a proposal is approved.
- Never expose a person-link target's private details merely because a link was requested.
- Treat accepted links as identity assertions only, not as authorization grants.
- Use database transactions for membership changes, administrator protection, invitation acceptance, person access-grant changes, and two-sided link approval.
- Consider PostgreSQL row-level security as an additional defense-in-depth layer; it does not replace API authorization.

## 5. Migration and implementation order

1. Accounts, families, memberships, and invitations.
2. Person records, date precision, and per-person visibility.
3. Person access grants and authorization tests for all read paths.
4. Member-submitted change proposals and reviewer workflow.
5. Parent-child relations and cycle validation.
6. Unions and participants.
7. Cross-tree person-link requests and two-sided approvals.
8. Events, media, comments, in-app notifications, and audit logs.

Before production, add indexes for family-scoped lookups, foreign keys, unique constraints, reversible archival policies, and integration tests for tenant isolation, living-person privacy, media access, cross-tree authorization, person and event archival/restoration.
