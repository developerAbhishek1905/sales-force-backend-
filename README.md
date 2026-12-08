# Field Force CRM - Backend

Node.js + Express 5 + PostgreSQL + Prisma 7 (TypeScript).

## First-time setup
```bash
cd backend
npm install
# Database: Neon (set DATABASE_URL + DATABASE_URL_UNPOOLED in .env), or locally: docker compose up -d
npm run db:migrate -- --name init   # creates tables + generates the Prisma client
npm run db:seed               # optional sample address data
npm run dev                   # http://localhost:5001/api/health
```
`.env` is already created from `.env.example` (git-ignored).

## Scripts
| Script | What it does |
|---|---|
| `npm run dev` | start with auto-reload |
| `npm run build` / `npm start` | compile to `dist/` and run |
| `npm run db:generate` | regenerate Prisma client (after pulling schema changes) |
| `npm run db:migrate` | create/apply a migration in development |
| `npm run db:deploy` | apply migrations in production |
| `npm run db:studio` | browse data in the browser |
| `npm run typecheck` | TypeScript check |

## Structure (one job per layer)
```
prisma/schema.prisma        database models
prisma.config.ts            Prisma 7 config (DB url, seed)
src/config/                 env + shared Prisma client
src/core/                   reusable base classes (repository -> service -> controller), errors
src/modules/<module>/       one folder per sidebar module (same names as the frontend)
src/routes/index.ts         mounts every module under /api/<module-slug>/<sub-module>
```

## Adding a CRUD sub-module
1. Add the model in `prisma/schema.prisma`, run `npm run db:migrate`.
2. In the module's routes file call `createCrudModule({ delegate: prisma.x, entityName, searchFields, schema })`.
3. Mount it in `src/routes/index.ts`.

## Address Management endpoints
`/api/address-management/{countries|states|districts|cities|pincodes}`
- `GET /` -> `?page=1&pageSize=10&search=&status=ACTIVE` plus `countryId` / `stateId` / `districtId` / `cityId` filters
- `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`
- List response: `{ data: [...], meta: { page, pageSize, total, totalPages } }`
