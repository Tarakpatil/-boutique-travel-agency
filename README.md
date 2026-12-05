# Wayfarer Trails — Travel Boutique API

Stage 1 backend for a boutique group-tour agency: authentication, tour catalog and a
GST-aware cart. Orders, payments and invoicing are **schema-frozen but not yet
implemented** — they are Stage 2.

Spring Boot 3.4 (Java 21), PostgreSQL + Flyway, Spring Security JWT, OpenAPI.

---

## 1. Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| JDK | 21+ | The build targets `--release 21`; JDK 23 works |
| PostgreSQL | 14+ | Tested against PostgreSQL 18 on port 5432 |
| Maven | — | Use the bundled wrapper `mvnw.cmd` / `./mvnw`, no install needed |

Docker is **not** required. `docker-compose.yml` exists only as an optional
alternative (it maps Postgres to 5433/5434).

## 2. Create the databases (one time)

Run the provisioning script as a PostgreSQL superuser:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -f db\provision.sql
```

It creates the `travel_app` role (password `change-me`) and two databases owned by it:

- `travel_boutique` — local development
- `travel_boutique_test` — integration tests (Flyway cleans this schema on every run)

If you use a different password, set `DB_PASSWORD` / `TEST_DB_PASSWORD` accordingly.

## 3. Configure

All configuration has working defaults for local development. Copy `.env.example` to
`.env` (it is loaded automatically) or export the variables in your shell; exported
variables take precedence over `.env`.

| Variable | Default |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/travel_boutique` |
| `DB_USER` | `travel_app` |
| `DB_PASSWORD` | `change-me` |
| `TEST_DB_URL` | `jdbc:postgresql://localhost:5432/travel_boutique_test` |
| `TEST_DB_USER` | `travel_app` |
| `TEST_DB_PASSWORD` | `change-me` |
| `JWT_SECRET` | dev-only value — **replace in production** (32+ chars) |
| `JWT_TTL` | `PT30M` |
| `CART_MAX_SEATS` | `9` |

The database password in `db/provision.sql`, `DB_PASSWORD` and `TEST_DB_PASSWORD` must
all match. `db/provision.sql` is idempotent and resets the `travel_app` password on
every run, so after editing it re-run:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -f db\provision.sql
```

to apply the new password.

Profiles:

- `local` — Flyway migrations **plus** demo seed; creates the demo admin; debug logging
- `dev` — migrations plus seed, normal logging
- `test` — used by integration tests
- `prod` — migrations only, no seed, no schema generation, credentials required

## 4. Run

```powershell
# Development server with seed data on http://localhost:8080
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

- Swagger UI: <http://localhost:8080/swagger-ui.html>
- OpenAPI JSON: <http://localhost:8080/v3/api-docs>
- Health: <http://localhost:8080/actuator/health>

Demo admin (local/dev only): `admin@wayfarertrails.test` / `Admin@12345`.
Override with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## 5. Verify

```powershell
# Unit tests only (no database needed)
.\mvnw.cmd test

# Unit + integration tests (requires travel_boutique_test)
$env:TEST_DB_URL="jdbc:postgresql://localhost:5432/travel_boutique_test"
$env:TEST_DB_USER="travel_app"
$env:TEST_DB_PASSWORD="change-me"
.\mvnw.cmd verify
```

Surefire runs `*Test`; failsafe runs `*IT`. Integration tests call `flyway clean` then
`migrate`, so **never point `TEST_DB_URL` at a database you care about**.

### Troubleshooting: `password authentication failed for user "travel_app"`

This is a credential mismatch, not a test failure. The `travel_app` password in the
database must equal `DB_PASSWORD` and `TEST_DB_PASSWORD`. Re-run the provisioning
script (it resets the role password to the value in the file), then use the same value:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -f db\provision.sql
```

If you prefer a different password, edit it in `db/provision.sql`, re-run the script,
and set `DB_PASSWORD` / `TEST_DB_PASSWORD` to match. Check which value the shell is
using with `Get-ChildItem Env:DB_*,Env:TEST_DB_*`.

## 6. API summary

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | public | Create customer + profile, return JWT |
| `POST` | `/api/auth/login` | public | Exchange credentials for JWT |
| `GET` | `/api/auth/me` | authenticated | Current user |
| `GET` | `/api/tours` | public | Paged published tours |
| `GET` | `/api/tours/{code}` | public | Tour + upcoming bookable departures |
| `GET` | `/api/admin/tours` | ADMIN | All tours incl. drafts |
| `POST` | `/api/admin/tours` | ADMIN | Create draft tour |
| `PATCH` | `/api/admin/tours/{id}` | ADMIN | Edit marketing content |
| `POST` | `/api/admin/tours/{id}/publish` | ADMIN | Publish (requires an upcoming departure) |
| `POST` | `/api/admin/tours/{id}/archive` | ADMIN | Archive |
| `POST` | `/api/admin/tours/{id}/departures` | ADMIN | Add dated departure |
| `PATCH` | `/api/admin/departures/{id}` | ADMIN | Change capacity / price / tax / status |
| `GET` | `/api/cart` | CUSTOMER | Open cart with live GST breakup |
| `POST` | `/api/cart/items` | CUSTOMER | Add seats (merges same departure) |
| `PATCH` | `/api/cart/items/{id}` | CUSTOMER | Change seats |
| `DELETE` | `/api/cart/items/{id}` | CUSTOMER | Remove line |
| `GET` / `PUT` | `/api/theme` | authenticated | Theme preference |

### Smoke test

```powershell
# Register (returns accessToken; money fields are JSON strings)
curl.exe -s -X POST http://localhost:8080/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"meera@example.com\",\"password\":\"Str0ng!Passw0rd\",\"fullName\":\"Meera Nair\",\"phone\":\"+91 90000 00000\",\"gstin\":\"\",\"addressLine1\":\"12 Marine Drive\",\"city\":\"Kochi\",\"stateCode\":\"32\",\"postalCode\":\"682031\"}'

# Public catalog (seeded tours)
curl.exe -s http://localhost:8080/api/tours
```

Seed data (local/dev): seller *Wayfarer Trails* (Kerala, GSTIN `32ABCDE1234F1Z5`), tax
rates `TOUR_OP_5` (5%, without ITC) and `TOUR_OP_18` (18%, with ITC), three published
tours with two departures each, and one draft tour.

## 7. Money & GST rules

- `BigDecimal` only (scale 2, `HALF_UP`), stored as `NUMERIC(12,2)`; an ArchUnit test
  fails the build if `double`/`float` appear in money-bearing classes.
- Prices are **tax-exclusive per seat**; GST is added at pricing time.
- Intra-state supply (customer state = seller state) → **CGST + SGST**, each rounded
  half-rate per line. Inter-state → **IGST**. The cart returns all three components.
- Seeded rates: 5% (`TOUR_OP_5`, no ITC) and 18% (`TOUR_OP_18`, with ITC), SAC `998552`.
- Invoice/credit-note numbering is financial-year scoped (`INV/2026-27/000042`) using a
  locked `invoice_sequence` row; the logic lands in Stage 2.

## 8. Project layout

```
src/main/java/com/boutiquetravel/
  auth/      registration, login, JWT issuance
  cart/      cart + cart items, pricing response
  catalog/   tours, departures, tax rates, seller profile
  common/    errors, paging, money, GST, financial year
  config/    security, OpenAPI, Jackson, properties, dev seeder
  invoice/   Stage 2 entities (schema only)
  order/     Stage 2 entities (schema only)
  payment/   Stage 2 entities (schema only)
  security/  JWT service, CurrentUser
  theme/     theme preference
  user/      accounts and customer profiles
src/main/resources/db/migration/   V1..V5 Flyway migrations
src/main/resources/db/seed/        R__dev_seed.sql (local/dev only)
src/test/java/                      unit tests + *IT integration tests
db/provision.sql                    local role/database setup
```

## 9. Deliberate Stage 1 boundaries

- The cart **never reserves seats**. Stage 2 will decrement atomically with a
  conditional `UPDATE ... WHERE seats_available >= :seats` when an order is created.
- Price changes between add-to-cart and checkout are reported as `priceChanged` /
  `warnings`, not silently applied.
- `ddl-auto` is `validate` everywhere: migrations own the schema.
- Orders, payments, refunds, invoices and credit notes have tables and entities, but no
  services or endpoints yet.
