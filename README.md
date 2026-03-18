# Service Dashboard

A white-label, multi-tenant service catalog. Each organization gets a public URL (`/:orgSlug`) where anyone can browse published services without logging in. Org admins manage the full catalog — creating services, publishing versions, and managing team members. An Account Manager role sits above orgs to provision new organizations and their admin users.

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, TailwindCSS |
| Backend | NestJS v9, TypeORM v0.3, Node.js v20 |
| Database | PostgreSQL 15 |
| Auth | JWT in httpOnly cookies |

## Preview

### Service Dashboard (Guest)
![Service Dashboard (Guest View)](docs/service-page.png)

### Service Dashboard (Admin)
![Service Dashboard (Admin View)](docs/service-admin-page.png)

### Version Page
![Version Page](docs/version-page.png)

### Account Manager Page
![Account Manager Page](docs/account-manager-page.png)

## Project Structure

```
service-dashboard/
├── backend/       # NestJS API (port 3001)
├── frontend/      # Next.js app (port 3000)
├── docs/          # screenshots
└── Makefile
```

## Getting Started

### Prerequisites

- Node.js v20+
- PostgreSQL 15

### 1. Configure environment

Copy the example and fill in your values:

```bash
cp backend/.env.example backend/.env
```

### 2. First-time setup (install deps + create DB + migrate + seed)

```bash
make setup
```

### 3. Start both servers

```bash
make dev
```

That's it — frontend on http://localhost:3000, backend on http://localhost:3001.

### Other commands

```bash
make install    # install dependencies only
make db         # create DB, run migrations, seed
make stop       # kill both servers
make test       # run all unit tests
make test-e2e   # run backend E2E tests
```

## URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:3001 |
| Swagger docs | http://localhost:3001/api/docs |

## Default Credentials (seed)

| Role | Email | Password | Notes |
|---|---|---|---|
| Account Manager | am@test.com | 123456 | System-wide — manages orgs and admins |
| Org Admin | admin@test.com | 123456 | Scoped to `acme-corp` org |

Anyone can browse published services at `/:orgSlug` — no login needed.

### Seeded data (acme-corp)
- **17 services** — 15 published, 2 unpublished (Security, Data Pipeline)
- Version counts: 1 version (Onboarding, Webhooks, Search) up to 12 versions (Payment Gateway)
- Each version has a realistic OpenAPI 3.0 schema rendered as an interactive endpoint list

## API Overview

Full interactive docs at `http://localhost:3001/api/docs`.

### Auth
| Method | Path | Access | Description |
|---|---|---|---|
| POST | /auth/login | Public | Login for ADMIN and ACCOUNT_MANAGER — sets httpOnly auth cookie |
| POST | /auth/logout | Any | Clear auth cookie |
| GET | /auth/me | Any | Current JWT payload |
| GET | /auth/profile | ADMIN | Full profile (email, role, org, createdAt) |
| PATCH | /auth/me/password | ADMIN | Change own password |

### Organizations
| Method | Path | Access | Description |
|---|---|---|---|
| GET | /organizations/by-slug/:slug | Public | Org name lookup (used for nav branding) |
| GET | /organizations | ACCOUNT_MANAGER | List all orgs |
| POST | /organizations | ACCOUNT_MANAGER | Create org |
| GET | /organizations/:id/users | ACCOUNT_MANAGER, ADMIN | List org users |
| POST | /organizations/:id/users | ACCOUNT_MANAGER, ADMIN | Create admin user (ADMIN: own org only) |
| PUT | /organizations/:id/users/:uid | ACCOUNT_MANAGER, ADMIN | Update user — password reset (ADMIN: own org only) |
| DELETE | /organizations/:id/users/:uid | ACCOUNT_MANAGER, ADMIN | Remove user from org (ADMIN: own org only) |

### Services
| Method | Path | Access | Description |
|---|---|---|---|
| GET | /services | Public, ADMIN | List services; public sees published only; `?published=true\|false` filter for ADMIN |
| GET | /services/stats | ADMIN, ACCOUNT_MANAGER | Counts: `{ total, published, unpublished }` |
| GET | /services/:id | Public, ADMIN | Get service; public sees published only |
| POST | /services | ADMIN | Create service (starts unpublished) |
| PUT | /services/:id | ADMIN | Rename service |
| DELETE | /services/:id | ADMIN | Delete service |
| PATCH | /services/:id/publish | ADMIN | Toggle published status |

### Versions
| Method | Path | Access | Description |
|---|---|---|---|
| GET | /services/:id/versions | Public, ADMIN | List versions (releasedAt DESC) |
| GET | /services/:id/versions/:vid | Public, ADMIN | Get version |
| POST | /services/:id/versions | ADMIN | Add version |
| PUT | /services/:id/versions/:vid | ADMIN | Update version |
| DELETE | /services/:id/versions/:vid | ADMIN | Delete version |

## Permissions

Access rules live in `backend/src/config/permissions.json`. To change permissions:

1. Edit `permissions.json` — add or remove `"METHOD /path"` entries for a role
2. Restart the backend (`npm run start:dev`)

No code change or redeploy needed. The JSON is automatically copied to `dist/config/` on each build.

## Running Tests

```bash
# Backend — 81 unit tests
cd backend && npm test

# Backend — 48 E2E tests (requires a running database)
cd backend && npm run test:e2e

# Frontend — 20 component tests
cd frontend && npm test
```

## Roles

| Role | Access |
|---|---|
| Public | No login needed. Read-only, published services only. |
| ADMIN | Full CRUD on org's services and versions. Publish/delete require confirmation. |
| ACCOUNT_MANAGER | System-wide. Creates orgs and admin users. Can browse any org's public services. |

## Design Considerations & Trade-offs

### Authentication and Authorization

**Token storage — httpOnly cookies, not localStorage.** JWTs are stored in httpOnly cookies so JavaScript can never read the token. If an XSS vulnerability exists, an attacker can't steal the session — the browser attaches the cookie automatically but never exposes the value to scripts. The cost is that every fetch needs `credentials: 'include'` and CORS must explicitly allowlist the frontend origin (a wildcard `*` doesn't work with credentialed requests), but for an admin tool handling org data that's the right trade-off.

**Token validation — global guard + Passport strategy.** A `JwtAuthGuard` is registered globally so every route is protected by default. It delegates to a `JwtStrategy` (passport-jwt) which extracts the token from the cookie, verifies the signature against `JWT_SECRET`, and checks expiry — all before the request reaches the controller. Endpoints that need to be public (e.g. `POST /auth/login`) are opted out with a `@Public()` decorator. If the token is missing the guard sets `user = null` rather than throwing, which is what allows guest access to work.

**Role-based access — a `RolesGuard` reading from `permissions.json`.** After JWT validation, a second guard checks whether the user's role is allowed to call that method and path. Allowed routes per role are defined in a JSON file loaded once at startup — zero I/O per request. Unauthenticated requests are treated as a virtual `GUEST` role, so public endpoints don't need special-casing in the controllers.

**Mutation security — `organizationId` from the JWT, never the request.** For any write operation, the backend always scopes the database query to the `organizationId` in the JWT, ignoring anything the client sends. If an admin targets a resource in another org, the query returns nothing and the response is a 404 — not 403. A 403 would confirm the resource exists, which lets attackers probe IDs to map out other orgs' data. A 404 reveals nothing.

For mutations, the `organizationId` is always taken from the JWT, never the request. So even if an admin targets a service in another org, the query finds nothing and returns 404 — not 403. Returning 403 would confirm the resource exists, which leaks information. A 404 reveals nothing, preventing attackers from probing IDs to map out what exists in other orgs.

### Permissions in a JSON file, not a database table
I keep access rules in `permissions.json` rather than a database table. The file is read once at startup and held in memory as a constant, so there's zero I/O cost per request. It's also easy to diff in a pull request and the full permission matrix is visible in one place. The downside is that changes need a server restart — the file isn't re-read during runtime. For an internal tool where permission changes are infrequent and should go through review anyway, I think that's acceptable.

I also structured it as `Record<Role, string[]>` deliberately — that's the same shape a NoSQL store like Redis or DynamoDB would use. Migrating to live-editable permissions would be a one-line change to `loadPermissions()`, and could later support per-org permission overrides without touching the global defaults.

### Denormalized `versionCount` and `latestDescription` on the service row
The service list is read far more often than versions are created or updated. Rather than joining back to the versions table on every read, I cache these two fields directly on the `services` table and update them whenever a version changes. Reads stay cheap at any scale, and the small overhead on writes is a worthwhile trade-off. To keep the cached values consistent, every version write (create, update, delete) runs inside a single database transaction — the version change and the service row update either both commit or both roll back, so the denormalized fields are never stale.

### `pg_trgm` for search, not Elasticsearch
I implemented search combining `ILIKE '%term%'` for substring matching and `similarity(field, term) > 0.3` for fuzzy/typo-tolerant matching — so "pay" finds "Payment Gateway" and "paymet" still matches too. The GIN indexes cover both. The threshold of `0.3` was chosen to catch common typos without returning too much noise. The trade-off versus Elasticsearch is no language-aware stemming or synonyms, but that's not a requirement for a service catalog. The bigger win is simplicity — no extra service to deploy or maintain, it's just a PostgreSQL extension.

To enable it I added a migration that enables the `pg_trgm` extension and creates GIN indexes on `services.name` and `services.latestDescription` — the two fields searched on every query (both are now on the service row thanks to denormalization).

### React Query for client caching, not Redis
I use React Query to cache API responses in the browser, so navigating back to a list after viewing a version doesn't trigger a re-fetch. No Redis instance needed. The trade-off is the cache is per-tab and doesn't help under high server load — Redis would be the natural next step if that became a bottleneck.

---

## Key UI Features

- **White-label** — org name shown in the nav header, pulled from the database; no hardcoded product name
- **Fully responsive** — 4/3/2/1 column grid with items per page scaling to match; version sidebar collapses into a dropdown on mobile; nav avatar becomes a full-width accordion; all interactions work on touch screens
- **Stats strip** — Total / Published / Unpublished cards above the grid (admin only); click any card to filter the grid by that status
- **Version timeline** — git-style sidebar (newest first); trash icon on hover to delete a version (admin only)

---

## A Note on AI-Assisted Development

Much of the base code and implementation details in this project were written with AI assistance (Claude). However, the overall architecture, product direction, and all critical technical decisions — including the auth model, permission system design, db schema design, API endpoints, frontend structure, denormalization strategy, search approach, and trade-offs documented above — were made by me. AI was a coding accelerant, not a decision-maker.
