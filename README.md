# SmartStock

SmartStock is a multi-tenant inventory and sales application built with a Vue 3 frontend (`frontend/`) and a NestJS + Prisma + PostgreSQL backend (`api/`).

## Prerequisites

- Node.js 24 or newer and npm
- Docker Desktop (for the local PostgreSQL 17 database)

## 1. Start the database

From the repository root:

```bash
docker compose up -d postgres
docker compose ps
```

Stop the database when finished with `docker compose down`.

## 2. Configure and install the API

```bash
cd api
npm install
```

Copy `api/.env.example` to `api/.env`:

```bash
# macOS / Linux / Git Bash
cp .env.example .env
```

```powershell
# PowerShell
Copy-Item .env.example .env
```

## 3. Migrate the database

From `api/`:

```bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
```

## 4. Seed realistic development data

From `api/`:

```bash
npm run db:seed
```

This seeds two development businesses (`Riverside Market` and `Sunrise Bakery`), owners, cashiers, products, sales, sale items, and stock movements. Seed users use the development password `SmartStock123!`.

## 5. Run the API

From `api/`:

```bash
npm run start:dev
```

The API runs at `http://localhost:3000` by default. For a production build, run `npm run build` and `npm run start:prod`.

## Running the frontend

In a second terminal from `frontend/`:

```bash
cd frontend
npm install
npm run dev
```

## Testing

From `api/`:

```bash
npm run test
npm run test:e2e
npm run lint
```

## Documentation

- [API setup guide](api/README.md)
- [Database ERD](docs/erd.md)
- [API contract](docs/api-contract.md)
- [Postman testing guide](docs/postman-testing.md)
