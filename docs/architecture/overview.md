# Tarira — Architecture overview

**Status:** proposed baseline, subject to revision as implementation starts.

## 1. Product boundaries

Tarira is a multi-family genealogy platform. A family is an independent tree and a security boundary. Public self-registration creates a user account and its first family tree together; the creator becomes that tree's initial administrator. The Free plan allows one tree created by the account. Premium will offer several formulas with different configurable tree-creation limits; the number of formulas and their exact limits remain to be defined. This creation limit does not restrict invitations: an account on any plan may participate in multiple trees owned by other people through separate memberships. Other people join an existing tree only by invitation. If a subscription actually expires or a downgrade takes effect and lowers the account's tree limit below its current number of created trees, a **7-calendar-day grace period begins immediately at that effective event**. A scheduled cancellation does not start the grace period before the subscription's actual expiration. During those 7 days, all existing trees remain accessible and writable; none is automatically deleted or archived. Before the period ends, the owner must be asked to choose which trees to keep within the new limit. If no choice is made before the 7-day period expires, all trees created by that account become read-only until the owner explicitly selects which trees to keep within the current plan limit; Tarira does not automatically prioritize trees by age or creation date. Once the owner confirms the selection, only the selected trees remain writable and the others stay read-only. The first confirmed selection is final immediately and cannot be changed again, even if the 7-day grace period has not ended. All data is preserved, with no automatic archival or deletion. Creating additional trees is blocked while the account exceeds its plan limit.

The system distinguishes:

1. **Account identity** — the authenticated Tarira user (`users`).
2. **Genealogical record** — a person as represented inside one family tree (`persons`).
3. **Cross-tree match** — an explicitly approved association between two local person records (`person_links`).

There is no globally shared person profile. Cross-tree matching does not merge records, synchronize private fields, or grant membership in another family.

## 2. Proposed monorepo

```text
tarira/
├── apps/
│   ├── web/                 # React + TypeScript + Vite
│   └── api/                 # NestJS + TypeScript
├── packages/
│   ├── database/            # Prisma schema, migrations, seed tooling
│   └── shared/              # Shared contracts and validation (when justified)
├── docs/
│   ├── architecture/
│   └── product/
├── .github/
│   └── workflows/
├── .env.example
├── .gitignore
├── package.json             # Bun workspaces
└── README.md
```

Avoid creating shared packages until there is a real shared use case. Keep domain logic in the API domain modules rather than putting business rules in generic utilities.

## 3. Technology baseline

| Concern | Proposed choice |
|---|---|
| Web | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| API | NestJS, TypeScript, REST |
| API contract | OpenAPI / Swagger |
| Database | PostgreSQL |
| ORM and migrations | Prisma |
| Package manager / workspaces | Bun |
| API runtime | Node.js initially, for predictable NestJS compatibility |
| Media | Cloudinary |
| Hosting | Render |
| Database hosting | Neon PostgreSQL |
| CI | GitHub Actions |

Bun is the package manager and workspace tool. Runtime compatibility will be tested before choosing Bun as the API runtime; the initial deployment target for NestJS is Node.js.

## 4. Authentication baseline

- The initial release uses email and password for account registration and sign-in.
- After multiple failed password attempts, require a CAPTCHA challenge before further sign-in attempts. Trigger it using an adaptive threshold and available risk signals; do not lock or temporarily disable the account solely due to repeated incorrect passwords. Keep this challenge distinct from general infrastructure-level rate limiting and abuse prevention, and do not reveal internal thresholds or risk decisions. Also apply adaptive sign-in rate limiting using source IP, normalized account identifier, request frequency, and service-level abuse signals. Use shared/distributed counters across API instances, progressive throttling or short cooldowns, and stronger challenges when warranted. Avoid permanent account lockouts and IP-only blocking, which can penalize shared networks. Keep responses resistant to account enumeration and do not reveal thresholds or risk scores.
- Do not include two-factor authentication (2FA) in the initial release; keep the authentication design extensible for a later addition. For unusual or unfamiliar sign-ins, the initial release allows the sign-in under the ordinary email/password and CAPTCHA rules, without extra verification or a separate in-app notification. A later release may add an in-app notification for unusual sign-ins.
- Authenticated sessions expire after 7 days from creation. This is a maximum absolute lifetime, not an inactivity-only timeout; users must sign in again after expiry, and sessions must not be silently extended beyond the seven-day limit. Do not automatically log users out because of inactivity; a valid session remains active until its seven-day absolute expiry or explicit revocation.
- Allow simultaneous sign-in on multiple devices without a product-imposed device-count limit. Maintain independent sessions per device so each can be managed or revoked separately; a successful password reset revokes every session across all devices.
- Provide account security settings that list the user's active sessions with device type/operating system, browser, and last activity where available. Clearly identify the current session and allow immediate individual revocation; revoking one device must not sign out other devices. Users may inspect and revoke only their own sessions.
- Keep a separate account connection history for 90 calendar days, recording each sign-in timestamp, detectable device/OS and browser details, and source IP address for security review. Delete entries automatically after 90 days. Restrict this history to the account owner and authorized security operations; minimize and protect IP data. Historical connection entries are distinct from active sessions and cannot be used to restore a revoked or expired session.
- Email verification is optional: users may access and use their account and family tree without verifying their address. Offer verification as a security and account-recovery aid, but do not block ordinary access solely because the address is unverified.
- Changing an account email requires the current password and verification of the proposed new address. Send a single-use confirmation link to the new address, valid for 30 minutes, and keep the existing email active until the new address is verified; then replace it atomically. The pending link must be securely stored as a hash, expire after 30 minutes, and be unusable after successful confirmation; the user must request a fresh link after expiration. Do not disclose whether the proposed address is already registered. After a successful change, show an in-app security notification to the account owner; do not email the previous address in the initial release. Keep the session used to confirm the change active, and immediately revoke every other session across the user's devices. The current device remains signed in; other devices must authenticate again with the new email address.
- Retain the previous email address in a restricted account-security history for 90 calendar days after a successful email change, then permanently remove it from that history. Only authorized security/account-management operations may access this history; never expose previous addresses to family members or in public profile or membership-history views.
- Password recovery uses a single-use reset link sent by email, valid for 30 minutes. The user opens the link, returns to a Tarira password-reset page, enters and confirms a new password, and the link is invalidated immediately after successful use. On success, revoke all existing sessions for that user across devices, create a fresh session on the device used for the reset, and redirect the user automatically to their Tarira family workspace. Expired links cannot be reused; the user must request a new one.
- Protect reset requests with adaptive anti-abuse rate limiting, not a universal fixed quota. Consider normalized email address, source IP, request frequency, device/session signals where available, and suspicious automation patterns. Apply proportionate temporary throttling or cooldowns and stronger challenges when warranted; use shared/distributed counters across API instances and protect email delivery from bursts. Keep responses indistinguishable for registered and unregistered addresses, and never expose internal risk scores or decisions.
- Store passwords only as secure, salted password hashes; never store plaintext passwords.
- Require passwords to contain at least 8 characters, including at least one uppercase letter, one lowercase letter, one digit, and one special character. Apply the rule during registration and password changes, and enforce it on the server. In the initial release, allow reuse of previous passwords, do not keep password history, and do not query external compromised-password databases. A later release is planned to block reuse of the three most recent passwords; store and compare password hashes only. In the initial release, allow password reuse and do not maintain password history. A later release is planned to prevent reuse of the three most recently used passwords; implement this using securely stored password hashes only, never plaintext passwords.
- Google sign-in is explicitly deferred to a later release. Design the account identity model so a Google identity can be linked to an existing account later without creating duplicate accounts or losing family memberships.

## Account deletion policy

- Account deletion requires an explicit confirmation phrase: `sudo delete my account`.
- A confirmed request enters a 30-calendar-day reflection period. The user may cancel during this period by providing their current password and entering the exact phrase `sudo cancel account deletion`; on success, cancel the pending request immediately and preserve the account and its access. If the period expires without successful cancellation, permanently delete the account automatically, without asking for another confirmation, sign-in, or phrase. The scheduled deletion process must verify that the request remains pending and its deadline has passed before execution.
- During the 30-day reflection period, the user may choose either a full export (account data plus genealogical data and contributions they are currently authorized to access across their family memberships) or a personal-data-only export (their own account/profile data and personal contribution history, without exporting other members' genealogical profiles as a complete tree). Both exports must respect current membership and person-level privacy rules and must never contain passwords, session tokens, or other authentication secrets. Exporting does not pause or extend the deletion countdown.
- Export format, delivery method, download-link lifetime, protection, and generation limits remain open implementation decisions.
- Before the request can proceed, check every tree created/owned by the account. If the user is the only active administrator of any tree, require them to promote another existing active member to active `admin` first.
- Do not automatically transfer administration or delete a family tree to make account deletion possible. Every affected tree must retain at least one active administrator.
- When the 30-calendar-day reflection period ends, preserve genealogical records and shared contributions created by the deleted user in family trees where other members remain; do not remove shared people, relationships, events, media associations, comments, or retained contribution history just because the author account is deleted.
- Replace the deleted user's visible authorship/attribution with the neutral label `Ancien membre` in relevant records and history. Remove the account identity and authentication data (credentials, sessions, and account contact details), and do not expose or retain unnecessary information that could identify the former account owner.
- For trees created/owned by other accounts that the deleted user had joined by invitation, revoke the user's access immediately but let each affected family administrator decide whether the anonymized historical membership entry is removed or retained under the label `Ancien membre`. This is a decision about historical membership display only; it never preserves access or delays account deletion, and no former email or other identifying account data may remain in that history.
- Keep affected family trees operational under their remaining active administrators. Account deletion must not silently delete a tree or transfer its administration; the existing prerequisite requires another active admin in every tree created/owned by the account.
- After permanent deletion, reserve the former email address against reuse for 7 additional calendar days. After that cooldown, allow a new account to register with the same address. Enforce the cooldown without retaining the deleted account's identifying data, for example through a keyed, non-reversible address digest with tightly limited retention.

## 5. API domain modules

- Authentication and account lifecycle
- Families and memberships
- Invitations
- People and person profiles
- Parent-child relationships
- Unions and union participants
- Cross-tree person links
- Family events
- Media and attachments
- Audit trail
- Localization and user preferences

Every family-scoped query must be authorized against the authenticated user's active membership and role. Never trust a client-supplied family ID as proof of access.

## 6. Security invariants

- A family is a tenant and a data-isolation boundary.
- Membership is explicit and scoped to a family.
- Invitation tokens are random, single-use, expiring, and stored as hashes.
- Public registration atomically creates the account, its first family tree, and the creator's active admin membership.\n- Enforce the account's plan limit when creating additional trees; invitations to other trees do not consume the tree-creation allowance.\n- A family must always retain at least one active administrator.
- Cross-tree links require approval from administrators on both sides.
- A cross-tree link exposes only the minimum information needed to review the request.
- No access to the target tree is granted by accepting a person link.
- Living-person records should default to restricted visibility.
- Sensitive mutations are recorded in an audit log.
- Authorization is enforced in the API, not only in the UI.

## 7. Repository workflow

- `main`: stable, releasable code.
- `develop`: integration branch for ongoing work.
- Feature branches: `feature/<short-description>`.
- Fix branches: `fix/<short-description>`.

Changes should be proposed through pull requests. CI checks and branch protection will be configured before the first substantial implementation merge.

## 8. Remaining decisions before the relevant feature is implemented

The following are intentionally deferred; they do not block the initial architecture or core genealogy implementation:

- Premium subscription catalog: tier names, prices, exact tree limits, payment provider, billing lifecycle, and entitlement enforcement details.
- Data export implementation: file format, delivery method, download-link lifetime, encryption/password protection, and generation limits. The two export scopes and their privacy constraints are already defined in the data model.
- Media policy: per-plan storage quotas, accepted formats and sizes, retention/cleanup schedule, and any paid storage limits. Core private-media authorization and staged approval rules are already defined.
- Legal and operational readiness: applicable privacy-law assessment, lawful basis/consent wording, retention schedule validation, data-subject request procedures, backup retention, and incident-response process.
- Production operations: final monitoring/alerting provider, recovery objectives (RPO/RTO), and the exact backup schedule.

For the first release, keep the three predefined family roles (`admin`, `editor`, `member`); do not build custom role creation. Google sign-in, 2FA, password-history enforcement, compromised-password lookup, and unusual-login notifications remain future enhancements as documented above.
