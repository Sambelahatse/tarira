# Tarira — relational schema and database rules

**Status:** initial implementation baseline for PostgreSQL and Prisma.  
**Prisma source:** `packages/database/prisma/schema.prisma`  
**Branch:** `develop`  
**Important:** this is a schema definition, not an applied migration. Do not connect it to production or run a destructive migration without review, generated migration SQL, and tests.

## 1. Entity relationship overview

The schema separates account identity from family-tree data. Every family is a tenant boundary; person records are local to one family.

```mermaid
erDiagram
  USER ||--o{ FAMILY_MEMBERSHIP : joins
  FAMILY ||--o{ FAMILY_MEMBERSHIP : has
  USER ||--o{ FAMILY : creates
  FAMILY ||--o{ FAMILY_INVITATION : issues
  USER ||--o{ USER_SESSION : authenticates
  USER ||--o{ LOGIN_EVENT : records
  USER ||--o{ PERSON : authors
  FAMILY ||--o{ PERSON : contains
  PERSON ||--o{ PERSON_ACCESS_GRANT : protects
  USER ||--o{ PERSON_ACCESS_GRANT : receives
  FAMILY ||--o{ PROPOSED_CHANGE : reviews
  USER ||--o{ PROPOSED_CHANGE : submits
  PERSON ||--o{ PARENT_CHILD_RELATION : parent
  PERSON ||--o{ PARENT_CHILD_RELATION : child
  FAMILY ||--o{ FAMILY_UNION : contains
  FAMILY_UNION ||--o{ UNION_PARTICIPANT : includes
  PERSON ||--o{ UNION_PARTICIPANT : participates
  FAMILY ||--o{ FAMILY_EVENT : contains
  FAMILY_EVENT ||--o{ FAMILY_EVENT_PERSON : includes
  PERSON ||--o{ FAMILY_EVENT_PERSON : participates
  FAMILY ||--o{ MEDIA_ASSET : stores
  MEDIA_ASSET ||--o{ PERSON_MEDIA : attached
  PERSON ||--o{ PERSON_MEDIA : has
  MEDIA_ASSET ||--o{ EVENT_MEDIA : attached
  FAMILY_EVENT ||--o{ EVENT_MEDIA : has
  FAMILY ||--o{ COMMENT : contains
  USER ||--o{ COMMENT : writes
  USER ||--o{ NOTIFICATION : receives
  FAMILY ||--o{ NOTIFICATION : scopes
  FAMILY ||--o{ AUDIT_LOG : records
  PERSON ||--o{ PERSON_LINK : source
  PERSON ||--o{ PERSON_LINK : target
```

The diagram is intentionally simplified: `PersonLink` references a person and its family on each side; comments use a typed polymorphic target; account-security records are separate from family content.

## 2. Tables and responsibilities

### Identity and account security
- `users`: canonical account, normalized unique email, password hash, preferred locale.
- `user_sessions`: independently revocable device sessions; only token hashes are stored.
- `password_reset_tokens`: single-use, 30-minute password reset tokens; hashes only.
- `pending_email_changes`: proposed address and one-use verification token; hashes only.
- `email_change_history`: restricted previous-address history, purged 90 days after change.
- `email_reuse_blocks`: keyed HMAC digest of normalized former email, expires 7 days after account deletion. The HMAC key must be held outside the database.
- `login_events`: connection history with IP and normalized device metadata; purge after 90 days.
- `account_deletion_requests`: 30-calendar-day reflection period and automatic completion deadline.

### Family tenancy and membership
- `families`: independent family trees. `created_by_user_id` is nullable so the family survives permanent deletion of its creator; deletion is blocked until another active admin exists.
- `family_memberships`: one membership per family/user while the user exists; role and active/suspended/left status are family-scoped. The nullable user reference permits retaining an anonymized former-member history row. Family admins may remove that row later.
- `family_invitations`: hashed, expiring invitation tokens and proposed role. Invitation acceptance must verify the intended email and run transactionally.

### Genealogy and privacy
- `persons`: local person profile, flexible date precision, unknown living status, default `ADMINS_ONLY` visibility, optimistic version.
- `person_access_grants`: explicit grants for `SELECTED_MEMBERS`; grants never create membership.
- `parent_child_relations`: graph edges; no fixed mother/father columns.
- `unions` and `union_participants`: separate union entity and many-to-many participants.
- `person_links`: cross-family identity assertion only. Both families approve; no merge or access grant.
- `proposed_changes`: strict allow-listed JSON proposal payloads with reviewer and optimistic version fields. The generic entity reference is validated in the service layer.

### Events, media and collaboration
- `family_events` and `family_event_people`: family events and participants.
- `media_assets`, `person_media`, `event_media`: provider metadata and explicit family-scoped associations. File bytes remain in private Cloudinary storage.
- `comments`: plain-text comments with typed polymorphic target (`PERSON`, `FAMILY_EVENT`, or `MEDIA_ASSET`). The target's family and visibility are checked in the service layer and by a SQL check constraint.
- `notifications`: in-app only, idempotency key, structured localization parameters.
- `audit_logs`: append-only security and business audit trail; never store credentials or raw tokens.

### Entitlements
- `plans` and `user_subscriptions` provide a minimal configurable entitlement foundation. Do not add prices, payment provider identifiers, billing webhooks, or final Premium tier definitions until those decisions are made. The Free plan's one-tree limit is an entitlement, not a UI-only check.

## 3. Tenant-safe foreign keys

The Prisma schema declares compound unique keys on `persons(id, family_id)`, `unions(id, family_id)`, `family_events(id, family_id)`, and `media_assets(id, family_id)`.

Association tables carry `family_id` and use composite foreign keys, so a relation cannot accidentally connect records from different families:
- `parent_child_relations`: parent and child must both match the row's family.
- `union_participants`: union and person must match the same family.
- `family_event_people`: event and person must match the same family.
- `person_media` / `event_media`: asset and target must match the same family.
- `person_links`: each person must match its own source/target family.

Keep `family_id` in every family-scoped query and mutation even when a globally unique UUID is available. A client-supplied family ID is never proof of authorization.

## 4. Required PostgreSQL constraints and indexes

Prisma expresses most ordinary keys and indexes. Add the following in reviewed SQL migrations because they are cross-row, conditional, or polymorphic rules:

1. **Comments target check:** exactly one valid target type/id pair; in the initial model target type is one of `PERSON`, `FAMILY_EVENT`, `MEDIA_ASSET`. Ensure the corresponding target exists in the same family in the service transaction. A polymorphic FK cannot be represented by one ordinary foreign key.
2. **No self parent edge:** `parent_person_id <> child_person_id`.
3. **No self cross-tree link:** `source_family_id <> target_family_id`; source and target person IDs must be from their corresponding family.
4. **Date consistency:** when precision is `RANGE`, require an end date and ensure it is not earlier than the start; for non-range precision, reject inappropriate end values. Enforce valid combinations in DTO/domain validation and, where practical, SQL checks.
5. **Positive media size:** `size_bytes > 0`; constrain provider asset identifiers and validate MIME/signature at upload.
6. **One active access grant:** add a partial unique index on `(person_id, user_id)` where `revoked_at IS NULL` if grant history is retained as multiple rows. The Prisma unique constraint is a conservative uniqueness baseline; remove/replace it in migration only if implementing repeated grant cycles with historical rows.
7. **Active admin protection:** every non-archived family must have at least one active `admin` membership. Enforce in a serializable/locked transaction for role changes, suspension, departure, invitation acceptance, and account deletion. A simple CHECK constraint cannot enforce this aggregate invariant.
8. **Unique active pending email:** enforce one current pending change per normalized address and prevent collisions with `users.email`. Prisma's unique `new_email` is stricter and safe for the initial release; clear expired/cancelled rows before a new request.
9. **Invitation/token state:** token hashes unique; expiry and state checked atomically at acceptance. A token can be consumed only once.
10. **Account deletion job:** select due pending requests, lock the account/request, re-check deadline/status and active-admin prerequisites, then anonymize/delete in one idempotent workflow.
11. **Retention jobs:** delete `login_events` and `email_change_history` when `purge_at` is due; delete expired `email_reuse_blocks`; expire sessions and tokens. Run in bounded batches and monitor failures.
12. **Indexes:** preserve the family-first indexes declared in Prisma. Add query-plan-driven indexes for person name search (consider PostgreSQL trigram/full-text only after language-specific testing), notification unread lists, proposal queues, event dates, and audit timelines.

## 5. Authorization invariants (must be implemented in the API)

### Family membership
- Resolve an active membership and role before every family-scoped read or write.
- `admin`, `editor`, and `member` permissions are scoped to one family.
- Do not infer membership from invitation, person grant, notification, or person link.
- Keep at least one active admin. The creator is initially an admin, not a permanent irremovable owner.

### Person privacy
- Default every new person to `ADMINS_ONLY`, living or deceased.
- `ADMINS_ONLY`: active admins only.
- `SELECTED_MEMBERS`: active admins plus explicitly granted active members.
- `ALL_MEMBERS`: all active members.
- Unknown living status is treated conservatively as living.
- Revoke effective access immediately when membership is suspended or ended.
- Filter inaccessible people before pagination, counts, graph construction, search, exports, notification rendering, and media URL generation.
- A related event, relationship, comment, or media item must not reveal the identity or existence of an inaccessible person.

### Proposal workflow
- A proposal never mutates official data on submission.
- Only another active admin of the same family may approve, reject, or request changes.
- The submitter cannot approve their own proposal even if their role later changes.
- Re-check membership, role, visibility, target family, allowed fields, and base version inside the approval transaction.
- Reject unknown and privileged JSON fields. Never trust client-provided actor, family, author, ownership, review, or audit fields.

### Cross-tree links
- Requester is an active admin of source family.
- A different active admin of the target family approves the other side.
- Status becomes approved only after both approvals.
- Links expose only the minimum review information and never grant access or propagate through other links.

### Media
- Staged member uploads remain private and unpublished until approved.
- Validate file signature, MIME, size, malware scan where available, and provider asset identity.
- A media item attached to multiple targets must satisfy the strictest effective privacy of all associations; a less restrictive association must not bypass a protected person's policy.
- Use short-lived signed URLs or an authenticated proxy; never expose provider credentials or trust arbitrary client URLs.

## 6. Account deletion and anonymization

At the end of the 30-day reflection period:
1. Lock and re-check the pending deletion request and its deadline.
2. Block completion if the user is still the only active admin of any family they created.
3. Revoke/delete sessions and authentication tokens; remove login history and previous email history.
4. For created families, set `created_by_user_id = NULL`; preserve the family and its records. The remaining admins continue operating it.
5. For invited-family memberships, revoke access immediately. Preserve the membership row with `user_id = NULL`, `status = LEFT`, and an anonymization timestamp until the family admin chooses to remove it or keep the `Ancien membre` history entry.
6. Set user author/reviewer/actor foreign keys to null through `ON DELETE SET NULL`; the UI renders the neutral attribution `Ancien membre` for retained contributions. Do not retain former email or identity in JSON payloads, notes, or audit metadata.
7. Create an `email_reuse_blocks` entry using HMAC(normalized email) with a secret key outside PostgreSQL, expiring after 7 calendar days. Do not store the former email address in this table.
8. Delete the user row and cascade only account-private data. Shared family records and retained contributions remain.

The account deletion workflow is a domain service, not a blind `DELETE FROM users`. Audit/anonymize first, and verify the foreign-key delete behavior in integration tests.

## 7. Important implementation notes and deliberate limits

- Prisma schema is the source of truth for the first database client. Generate migrations locally and inspect SQL before applying them.
- Use UUIDs for IDs; use PostgreSQL `DATE` for genealogical calendar dates and `TIMESTAMPTZ` for instants.
- Use transactions for account + first family + admin membership, invitation acceptance, tree quota enforcement, admin role changes, proposal approval, two-sided person-link approval, and deletion.
- For ancestry cycle detection, use a recursive CTE inside a transaction (or a rigorously tested graph service with equivalent concurrency protection). A normal FK or unique index cannot prevent cycles.
- Generic `ProposedChange.entity_id` and `Notification.target_id` are intentionally polymorphic and require typed service validation.
- Do not enable PostgreSQL RLS until connection/session context and transaction scoping are designed and tested; API authorization remains mandatory.
- Billing catalog, payment provider, export delivery, media quotas/format limits, and production retention/backup objectives remain open. The schema does not pretend those choices are finalized.
