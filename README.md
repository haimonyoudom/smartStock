# Vendra

Vendra is a small business inventory and sales management system built with a Vue 3 frontend (`frontend/`) and a NestJS + Prisma + PostgreSQL backend (`api/`). Manage your products, track sales, and monitor your stock in one place.

The frontend supports English and Khmer using the EN/KH language switch; your choice is saved in this browser.

## Prerequisites

- Node.js 24 or newer and npm
- Docker Desktop with Docker Compose

## Run all services with Docker

From the repository root, build and start PostgreSQL, the API, and the frontend:

```bash
docker compose up --build -d
docker compose ps
```

Open the frontend at `http://localhost:8080`. The API is available at
`http://localhost:3000`; PostgreSQL is available on `localhost:5433`. Database
migrations run automatically when the API starts.

To load the development seed data:

```bash
docker compose exec api npm run db:seed
```

Stop the services with `docker compose down`. This keeps the database volume;
`docker compose down -v` also deletes all database data. The default credentials
and JWT secret are for local development only. This Compose setup is not
production-ready as-is; a production deployment also needs HTTPS, secure
cookies, publicly reachable frontend/API URLs, and managed secrets.

## Run services locally

### Start the database

From the repository root:

```bash
docker compose up -d postgres
docker compose ps
```

### Configure and install the API

```bash
cd api
npm install
```

Copy `api/.env.example` to `api/.env`.

```bash
# macOS / Linux / Git Bash
cp .env.example .env
```

```powershell
# PowerShell
Copy-Item .env.example .env
```

### Migrate the database

From `api/`:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
```

### Seed realistic development data

From `api/`:

```bash
npm run db:seed
```

This seeds two development businesses (`Riverside Market` and `Sunrise Bakery`), owners, cashiers, products, sales, sale items, and stock movements. Seed users use the development password `SmartStock123!`.

### Run the API

From `api/`:

```bash
npm run start:dev
```

The API runs at `http://localhost:3000` by default. For a production build, run `npm run build` and `npm run start:prod`.

### Run the frontend

In a second terminal from `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

## Testing

The backend unit and E2E suites use isolated environments. Unit tests mock Prisma and do not access the database.

### API E2E test database

`npm run test:e2e` uses a dedicated PostgreSQL database, `smartstock_test`.
Complete the API setup above first, then create the database once, from the
repository root:

```bash
docker compose up -d postgres
docker compose exec postgres createdb -U smartstock smartstock_test
```

Create `api/.env.test`:

```env
DATABASE_URL=postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock_test
TEST_DATABASE_URL=postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock_test
JWT_SECRET=test-only-secret-at-least-32-characters-long
```

Apply the migrations to the test database, from `api/`:

```powershell
# PowerShell
$env:DATABASE_URL="postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock_test"
npx prisma migrate deploy
Remove-Item Env:DATABASE_URL
```

```bash
# macOS / Linux / Git Bash
DATABASE_URL=postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock_test npx prisma migrate deploy
```

The E2E setup only accepts a localhost database named `smartstock_test` on port
`5433`, which protects your development and production data.

### Run the API tests

From `api/`:

```bash
npm test
npm run test:e2e
```

Backend unit tests cover auth/session failures, role and tenant authorization, product validation and stock adjustments, sale rounding/stock checks/voiding, and cashier account rules. Backend E2E tests cover auth, product/sale/user routes, stock adjustments, cashier history, concurrent sales, and cross-business isolation. Frontend tests cover locale switching and the New Sale page's initial/cart totals, stock limits, successful checkout, and API error handling.

### Playwright E2E tests

The Playwright suite uses its own `smartstock_e2e` database and ports 3100 (API)
and 5273 (web). Install the API and frontend dependencies once, and start only
the PostgreSQL service:

Create `api/.env` first (see "Configure and install the API").

```bash
cd api
npm install
npx prisma generate
cd ../frontend
npm install
cd ..
docker compose up -d postgres
docker compose exec postgres createdb -U smartstock smartstock_e2e
```

The `createdb` command is needed once. From the repository root, install the
E2E dependencies, install Chromium, and run the suite:

```bash
cd e2e
npm install
npx playwright install chromium
npm test
```

Playwright starts the API and web app itself; they do not need to be running
separately. Each run resets and seeds only `smartstock_e2e`. The default seeded
Riverside Market accounts are `owner@riverside.test` and
`cashier@riverside.test`, both with password `SmartStock123!`.

For frontend component tests:

```bash
cd frontend
npm install
npm test
npm run type-check
npm run build
```

Frontend tests run in jsdom and mock API calls and Pinia stores.

## Documentation

- [Swagger API documentation](http://localhost:3000/docs) (while the API is running)
- [API setup guide](api/README.md)
- [Database ERD](docs/erd.md)
- [API contract](docs/api-contract.md)
- [Postman testing guide](docs/testing/postman-testing.md)