# Backend Database and Test Safety

## PostgreSQL

Start the local PostgreSQL service from the repository root:

```powershell
docker compose up -d postgres
```

Check that it is healthy:

```powershell
docker compose ps
```

## Isolated E2E database

E2E tests require a separate database named `smartstock_test` on the local
Compose PostgreSQL instance. The E2E setup refuses any other host, port, or
database, and does not fall back to `DATABASE_URL`.

Check whether the test database already exists:

```powershell
docker exec smartstock-postgres psql -U smartstock -d postgres -c "SELECT datname FROM pg_database WHERE datname = 'smartstock_test'"
```

Create it if the query returns no rows:

```powershell
docker exec smartstock-postgres createdb -U smartstock smartstock_test
```

Set the connection string in the current PowerShell session. Use the local
PostgreSQL credentials configured for your machine:

```powershell
$env:TEST_DATABASE_URL = "postgresql://<user>:<password>@127.0.0.1:5433/smartstock_test"
$env:DATABASE_URL = $env:TEST_DATABASE_URL
```

Apply migrations and run the E2E tests:

```powershell
Set-Location api
npx prisma migrate deploy
npm run test:e2e
```

For Git Bash, run these commands from `api` instead. Set both variables so
Prisma migrations and Vitest use the same test database:

```bash
export TEST_DATABASE_URL='postgresql://smartstock:smartstock@127.0.0.1:5433/smartstock_test'
export DATABASE_URL="$TEST_DATABASE_URL"
npx prisma migrate deploy
npm run test:e2e
```

Replace the example connection credentials if your local Compose
configuration uses different values. Confirm the migration output names
`smartstock_test` before running the tests.

The test suite creates unique test businesses and cleans up only those
business IDs. Never point `TEST_DATABASE_URL` at the regular `smartstock`
development database.

To completely recreate the isolated E2E database, first verify its URL, then
drop and recreate only the explicitly named test database:

```powershell
if (([uri]$env:TEST_DATABASE_URL).AbsolutePath -ne "/smartstock_test") { throw "Refusing to reset a non-test database" }
docker exec smartstock-postgres dropdb --if-exists -U smartstock smartstock_test
docker exec smartstock-postgres createdb -U smartstock smartstock_test
Set-Location api
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npx prisma migrate deploy
```

Unit tests run separately with `npm test` and do not require a database.

## Development seed data

The Prisma seed creates two local-only businesses. All seeded users currently
share the development password `SmartStock123!`; sample emails are:

- `owner@riverside.test`
- `cashier@riverside.test`
- `owner@sunrise.test`
- `cashier@sunrise.test`

These are development/testing accounts only. Never use them in production.
Before running `npm run db:seed`, confirm that `DATABASE_URL` targets a
dedicated local development database and not production or the regular
database containing user data.
