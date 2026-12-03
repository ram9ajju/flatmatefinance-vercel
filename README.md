# FlatMate Finance

Shared household expense tracking for flatmates.

## Stack

- **Next.js 15** (App Router) + NextAuth
- **Local:** SQLite (`file:./dev.db`)
- **Production:** [Neon](https://neon.tech) Postgres + [Vercel](https://vercel.com)

## Local setup

```bash
yarn install
cp .env.example .env.local
# Edit .env.local — at least AUTH_SECRET and DATABASE_URL=file:./dev.db

yarn db:push
yarn db:generate
yarn dev
```

Open [http://localhost:3000](http://localhost:3000).

Use **Node 20+** (Node 24 recommended). Keep the same Node major for `yarn install` and `yarn dev` so `better-sqlite3` matches.

## Production (Neon + Vercel)

1. Create a Neon project and copy the Postgres connection string.
2. Import this repo into Vercel (Hobby / free tier is fine).
3. Set environment variables in Vercel (Production + Preview):

| Variable | Example |
|----------|---------|
| `DATABASE_URL` | Neon `postgresql://...sslmode=require` |
| `AUTH_SECRET` | Random secret |
| `AUTH_URL` | `https://your-app.vercel.app` |
| `NEXTAUTH_URL` | Same as `AUTH_URL` |
| `NEXT_PUBLIC_APP_URL` | Same as `AUTH_URL` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Optional |

4. Push the Postgres schema once (from your machine, with Neon URL):

```bash
# Temporarily in shell (do not commit):
$env:DATABASE_URL="postgresql://..."
$env:USE_POSTGRES_SCHEMA="1"
node scripts/prepare-schema.mjs
npx prisma db push
# Then restore prisma/schema.prisma to SQLite for local (git checkout prisma/schema.prisma)
```

5. Deploy on Vercel — `yarn build` swaps in the Postgres schema automatically when `VERCEL=1`.

6. Add Google OAuth redirect: `https://your-app.vercel.app/api/auth/callback/google`

## Docs

- [Local setup notes](docs/DEV_SETUP.md)
- [Figma home screen notes](docs/FIGMA_HOME_SCREEN.md)

## License

The repository is public and MIT licensed
