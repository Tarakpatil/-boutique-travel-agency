# Wayfarer Trails — Frontend

React 18 + TypeScript + Vite single-page application for the Wayfarer Trails boutique group-tour platform.

This README covers the frontend only. The backend is a Spring Boot API in the repository root.

## Stack

- **React 18** + **TypeScript** (strict)
- **Vite** (dev/build)
- **MUI** (UI components/theming)
- **React Router** (client routing)
- **TanStack Query** (server state)
- **Axios** (HTTP client)
- **React Hook Form + Zod** (forms/validation where used)
- **Vitest + Testing Library** (unit/component tests)
- **Playwright + @axe-core/playwright** (E2E + accessibility smoke checks)

## Prerequisites

- Node.js 20+
- npm 10+ (or compatible)
- Running backend API (default: `http://localhost:8080`)
- PostgreSQL with seeded data for end-to-end flows

## Setup

```bash
cd frontend
npm install
cp .env.example .env
```

`.env.example` contains only the API base URL:

```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

Adjust it if your backend runs elsewhere. The value is used by the frontend API client and is also baked into the Docker image at build time (Vite `VITE_*` behavior).

## Run (development)

```bash
npm run dev
```

Default Vite dev server: `http://localhost:5173` (see `vite.config.ts`).

## Build / preview

```bash
npm run typecheck
npm run build
npm run preview
```

Build output is generated in `frontend/dist/`.

## Test commands

```bash
# Unit/component tests
npm run test
npm run test:watch

# Lint / types
npm run lint
npm run typecheck

# Playwright E2E (starts dev server on 127.0.0.1:4173 unless already running)
npm run test:e2e

# Playwright UI mode
npm run test:e2e:ui
```

### E2E prerequisites

Playwright tests expect a **running backend** with seed data. The global setup (`e2e/global-setup.ts`) checks:

- backend health (`/actuator/health`)
- catalog reachability (`/api/v1/tours`)
- admin login with seeded credentials

Default seeded admin (from backend config):

- Email: `admin@wayfarertrails.test`
- Password: `Admin@12345`

Environment overrides for E2E:

```bash
# PowerShell examples
$env:E2E_BASE_URL="http://127.0.0.1:4173"
$env:E2E_API_BASE_URL="http://localhost:8080"
$env:E2E_ADMIN_EMAIL="admin@wayfarertrails.test"
$env:E2E_ADMIN_PASSWORD="Admin@12345"
npm run test:e2e
```

If you want an explicit setup script name, add this npm script (not required by Playwright itself):

```json
"test:e2e:setup": "playwright install --with-deps chromium"
```

Then run:

```bash
npm run test:e2e:setup
npm run test:e2e
```

## Architecture / folder overview

```
frontend/
  Dockerfile                 # Multi-stage build (Node) + non-root Nginx runtime
  nginx.conf                 # SPA fallback, gzip, security headers, asset caching
  .env.example               # VITE_API_BASE_URL only
  playwright.config.ts       # Desktop+mobile Chromium projects, webServer, reporters
  index.html                 # SPA shell + theme bootstrap + CSP meta (dev-friendly)
  vite.config.ts             # Vite + Vitest base config
  src/
    main.tsx                 # App bootstrap
    App.tsx / routes         # Route composition
    api/                     # Axios client, interceptors, API helpers
    auth/                    # Auth/session state (access token in memory)
    components/              # Shared UI components
    features/                # Feature pages/modules (catalog, cart/checkout, account, admin, support)
    theme/                   # Theme tokens, MUI theme, mode persistence
    styles/                  # Global styles
    test/                    # Vitest setup/helpers
  e2e/
    global-setup.ts          # Backend health/seed checks
    fixtures/test.ts         # Playwright fixtures (page objects, a11y helper)
    pages/                   # Role/label-based page objects
    specs/                   # User journeys + negative/a11y/mobile specs
```

> Note: the exact feature folder names may evolve; keep new code colocated by feature and reuse shared API/auth/theme primitives.

## Theming / token mapping

- Theme mode is persisted in local storage (key used by the app: `wt.themeMode`, values like `SYSTEM`/`DARK`/`LIGHT`).
- `index.html` applies an early theme bootstrap (before React mounts) to avoid flash-of-incorrect-theme.
- MUI theme tokens map design tokens (colors, typography, spacing, radii, elevation) into the component theme.
- Prefer using theme tokens/CSS variables over hard-coded colors in components.
- Dark mode should preserve contrast and focus visibility; E2E includes a persistence check and axe checks on key pages.

## Session / security design

### Auth model

- **Access token**: stored in memory (not localStorage) and attached to API requests by the client.
- **Refresh token**: HttpOnly cookie set by backend on `/api/v1/auth/*` responses.
  - Cookie path: `/api/v1/auth`
  - SameSite: `Strict`
  - Secure: environment-controlled (off for local HTTP by default)
- **Login/register**: backend returns access token payload and sets refresh cookie.
- **Refresh**: frontend calls `POST /api/v1/auth/refresh` with credentials/cookies; backend rotates refresh cookie and returns a new access token.
- **Logout**: frontend calls logout endpoint; backend revokes/clears refresh cookie.
- **Session expiry handling**: on a protected `401`, the client should attempt a single refresh+retry; if refresh fails, clear in-memory auth state and route to login.

### CORS / cookies

Backend CORS must allow the frontend origin and credentials for cookie refresh to work. Local stage-2 compose sets:

- `CORS_ALLOWED_ORIGINS=http://localhost:4173,http://127.0.0.1:4173,http://localhost:8081`

The frontend Axios client must send credentials for auth refresh endpoints (`withCredentials` / equivalent).

## CSP notes

There are two CSP layers:

1. **`index.html` meta CSP** (development-friendly): allows local API connections to `localhost:8080` / `127.0.0.1:8080`.
2. **Nginx `Content-Security-Policy` header** (`nginx.conf`, Docker/runtime): strict static SPA policy.

Current Nginx CSP (runtime):

- `default-src 'self'`
- `script-src 'self'`
- `style-src 'self' 'unsafe-inline'` (required for common MUI/emotion style injection patterns)
- `img-src 'self' data: https:`
- `font-src 'self' data:`
- `connect-src 'self' http://localhost:8080 http://127.0.0.1:8080 https:` (adjust for deployed API origin)
- `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`

For production deployments, tighten `connect-src` to the exact API origin(s) and serve over HTTPS.

## Backend changes made (context for this frontend)

The frontend/E2E setup assumes these backend capabilities (present in this repo's backend):

- **Auth**: `/api/v1/auth/register`, `/login`, `/refresh`, `/logout`, `/me` (also legacy `/api/auth/*`).
- **Refresh token cookie**: HttpOnly, SameSite Strict, path `/api/v1/auth`, rotated on refresh.
- **Catalog**: `/api/v1/tours` list/detail with public access.
- **Cart / checkout / orders**:
  - cart endpoints under `/api/v1/cart`
  - `POST /api/v1/checkout` (requires `Idempotency-Key`)
  - `GET /api/v1/orders`, `GET /api/v1/orders/{id}`
- **Mock payments**: `POST /api/v1/payments/mock` (requires `Idempotency-Key`).
- **Invoices**: invoice issuance for paid orders and downloadable invoice/credit note endpoints.
- **Refunds**: customer refund request + admin refund approval endpoints.
- **Support tickets**: customer create/list/detail/reply/close and admin list/reply/status endpoints under `/api/v1/support/tickets` and `/api/v1/admin/support/tickets`.
- **Problem+JSON error responses** / consistent API error handling for validation/conflict/auth failures.
- **CORS credentials** configured for local frontend origins.

## Docker (local full-stack)

A dedicated compose file is provided: `docker-compose.stage2.yml` (repo root). It does **not** modify the existing `docker-compose.yml`.

### Start

From the repository root:

```bash
docker compose -f docker-compose.stage2.yml up --build
```

Services:

- Frontend (Nginx): http://localhost:4173
- Backend API: http://localhost:8080
- Postgres: localhost:5433 (container 5432)

### Reset / reseed (destructive)

This removes the DB volume and re-runs Flyway migrations + seed data on next startup:

```bash
docker compose -f docker-compose.stage2.yml down -v
docker compose -f docker-compose.stage2.yml up --build
```

### Notes

- The backend container runs from source using Maven (`mvn spring-boot:run` / wrapper when present).
- The frontend image is built with:
  - `VITE_API_BASE_URL=http://localhost:8080/api/v1` (build arg)
- For a different deployed API origin, rebuild the frontend image with the correct `VITE_API_BASE_URL` and update Nginx `connect-src` accordingly.

## Playwright E2E coverage (this repo)

Specs included under `frontend/e2e/specs`:

- `main-user-journey.spec.ts` — register/login, browse tours, add seats, checkout, mock payment, order confirmation, invoice download (filename + `%PDF-` header), refund request, credit note visibility after approval (best-effort), support ticket creation.
- `auth.spec.ts` — invalid login, protected-route redirect, session-expiry 401 handling (refresh or clean logout).
- `catalog.spec.ts` — empty state, server error + retry recovery, sold-out/conflict error.
- `dark-mode.spec.ts` — dark mode persistence across reload.
- `mobile.spec.ts` — mobile viewport journey smoke.
- `admin-refunds.spec.ts` — admin refund approval flow (UI) with best-effort API seeding.

Design choices for stability:

- Role/label-based selectors (`getByRole`, `getByLabel`) only in page objects/specs.
- No brittle CSS selectors.
- Assertions tolerate reasonable UI copy variations while checking real outcomes.
- Accessibility checks via `@axe-core/playwright` fail on **serious/critical** violations on key pages.

## Troubleshooting

- **Login/refresh fails in browser**: confirm backend CORS allows the frontend origin and credentials; confirm cookies are set for `/api/v1/auth`.
- **E2E fails at global setup**: backend is not running or not healthy on `E2E_API_BASE_URL`.
- **No tours/orders in E2E**: ensure DB was migrated/seeded (use stage2 compose reset commands).
- **CSP blocks API calls in Docker**: update `frontend/nginx.conf` `connect-src` to match the deployed backend origin and rebuild the frontend image.
