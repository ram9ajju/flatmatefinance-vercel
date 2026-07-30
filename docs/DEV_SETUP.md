# Local development setup

## Requirements

- **Node.js 20+** (24.x recommended — match teammates)
- **Yarn** 1.x

## First-time setup

```bash
yarn install
cp .env.example .env.local
# Edit .env.local

yarn db:push
yarn db:generate
yarn dev
```

## Environment variables

See [`.env.example`](../.env.example).

| Variable | Required locally | Notes |
|----------|------------------|-------|
| `DATABASE_URL` | Yes | `file:./dev.db` |
| `AUTH_SECRET` | Yes | `openssl rand -base64 32` |
| `AUTH_URL` / `NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` |
| Google / Resend | Optional | OAuth + forgot-password |

## Production database (Neon)

Production uses **Postgres** (`prisma/schema.postgresql.prisma`). Vercel sets `VERCEL=1`, and `yarn build` copies that schema before `prisma generate`.

To apply the schema to Neon from your laptop:

```powershell
$env:DATABASE_URL="postgresql://USER:PASS@HOST/neondb?sslmode=require"
$env:USE_POSTGRES_SCHEMA="1"
node scripts/prepare-schema.mjs
npx prisma db push
git checkout prisma/schema.prisma
```

## Troubleshooting

### `better_sqlite3` NODE_MODULE_VERSION mismatch

```bash
npm rebuild better-sqlite3
```

### Prisma / Next cache weirdness

```powershell
Remove-Item -Recurse -Force .next
yarn dev
```
