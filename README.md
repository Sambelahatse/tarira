# Tarira

**Tarira** is a private, multilingual family genealogy platform. Each family owns an independent genealogical tree and can appoint multiple administrators.

## Product principles

- One family corresponds to one independent genealogical tree.
- A user can belong to multiple families.
- Access to an existing tree is invitation-based.
- Each tree controls its own members, records, permissions, and visibility.
- Person records remain local to their tree. Cross-tree identity matching is an explicit, administrator-approved link; it never merges records or grants automatic access.
- The interface supports French and Malagasy.

## Repository

This is a Bun-workspaces monorepo:

- `apps/web`: React 19, TypeScript, Vite, Tailwind CSS 4 — frontend first.
- `apps/api`: planned NestJS REST API (not implemented yet).
- `packages/database`: Prisma schema baseline (not connected to an application yet).
- `docs/`: product, architecture, data model, and security documentation.

## Frontend development

Requirements: Bun 1.x and a modern browser.

```bash
bun install
bun dev
```

Open `http://localhost:5173`.

Useful commands:

```bash
bun build
bun typecheck
```

### Demo mode

The first frontend iteration uses local fictitious data from `apps/web/src/data/mock.ts`. It does not call an API, connect to a database, authenticate users, or persist changes. Adding a person updates the current in-memory screen only; a refresh resets the demo.

The initial workspace includes:
- Family switcher with two sample families.
- Overview dashboard and family activity.
- Interactive people directory and add-person modal.
- A first-generation tree visualization.
- Events, gallery placeholder, and activity pages.
- French / Malagasy interface toggle.
- Responsive desktop and mobile navigation.

Demo data is illustrative only. Do not enter real family or personal information.

## Architecture and workflow

- `main`: stable releases only.
- `develop`: integration branch for ongoing work.
- Build new work on `develop` or feature branches; do not push unapproved work to `main`.

The frontend is intentionally being developed before API integration. Mock data should later be replaced behind typed data-access services without coupling page components to backend implementation details.

## Project status

**Frontend prototype in progress.** The current UI is a local demo. API, authentication, database migrations, media storage, and production deployment are not implemented.
