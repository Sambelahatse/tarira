# Tarira

**Tarira** is a private, multilingual family genealogy platform. Each family owns an independent genealogical tree and can appoint multiple administrators.

## Product principles

- One family corresponds to one independent genealogical tree.
- A user can belong to multiple families.
- Access is invitation-based by default.
- Each tree controls its own members, records, permissions, and visibility.
- Person records remain local to their tree. Cross-tree identity matching is an explicit, administrator-approved link; it never merges records or grants automatic access.
- The interface is planned in French and Malagasy.

## Planned architecture

This repository is intended to become a Bun-workspaces monorepo:

- `apps/web`: React, TypeScript, Vite, Tailwind CSS.
- `apps/api`: NestJS, TypeScript, REST API and OpenAPI documentation.
- `packages/database`: Prisma schema and PostgreSQL migrations.
- `docs/`: product, architecture, data model, and security documentation.

PostgreSQL (planned on Neon) is the primary database. Cloudinary is planned for media storage. Deployment is planned on Render.

## Development

The `develop` branch is the integration branch. The `main` branch is reserved for stable releases.

Implementation details, setup instructions, and contribution guidelines will be added as the project is initialized.

## Project status

**Planning / repository initialization.** No production application or deployment is configured yet.
