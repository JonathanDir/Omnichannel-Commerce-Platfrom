# Supabase setup for IPTEKNESIA Omnichannel

This setup replaces the local PostgreSQL container with a hosted Supabase PostgreSQL project. It does **not** add marketplace access: all provider integrations and outbound customer messages remain mock-only until the PRD capability gates are approved.

## What the current application uses

- Next.js is the web UI.
- NestJS remains the application API for login, role checks, products, inventory, orders, and inbox.
- Prisma remains the database client and schema/migration tool.
- Supabase hosts PostgreSQL; Docker is not required for the database.
- Redis is optional for the current local development path. The current outbox worker only starts when `REDIS_URL` is set.

The web app still calls the NestJS API (`NEXT_PUBLIC_API_URL`). Supabase database credentials do not replace or host that API. For a Vercel deployment, the API must also be deployed to a reachable HTTPS runtime and `NEXT_PUBLIC_API_URL` must point to it. The current Vercel project does not yet have a Supabase project connection configured.

## Create and configure Supabase

1. Create a Supabase project for development. Use a separate project for production.
2. In **Project Settings → Database → Connection string**, copy the pooler URL for the runtime connection and the direct database URL for migrations.
3. Copy `.env.example` to `.env` in the repository root. Set `DATABASE_URL` to the pooler URL and `DIRECT_URL` to the direct URL. Replace placeholders and URL-encode special characters in the database password.
4. Keep `.env` local. Never commit it or put a database password, service-role key, or secret in a `NEXT_PUBLIC_*` variable.
5. Apply the existing PostgreSQL migrations: `pnpm db:migrate`.
6. Create the initial owner with `pnpm db:seed` after setting a unique `SEED_OWNER_PASSWORD`. Only set `SEED_DEMO_DATA=true` in a development/demo project; the seeded records are not live marketplace data.
7. Run the web and API: `pnpm dev`. No Docker Desktop or Laragon is needed for the Supabase database. Ensure your machine can reach Supabase and the database credentials are correct.

## Vercel environment

Set the following per Vercel environment (Development/Preview/Production) using values copied directly from the Supabase project and API host:

- `DATABASE_URL`: runtime Supabase pooler connection string. Keep server-side only.
- `DIRECT_URL`: direct connection string, used by migration/build tooling. Keep server-side only.
- `APP_URL`: deployed web origin.
- `API_URL`: deployed NestJS API origin.
- `NEXT_PUBLIC_API_URL`: same reachable API origin; this is public, so it must not contain credentials.
- `NODE_ENV=production`
- `PROVIDER_MODE=mock`
- `ENABLE_LIVE_PROVIDER_WRITES=false`
- `ENABLE_LIVE_CHAT_SEND=false`

Do not put the database password in chat or commit it. Enter it directly in the Supabase/Vercel dashboards. A production deployment must not run seed commands or use demo credentials.

## Important architecture and security limits

This application currently connects to PostgreSQL through the NestJS API and Prisma. It does not yet use Supabase Auth, Supabase's browser Data API, or RLS policies. Do not expose database credentials to the browser or enable direct client access to public tables. The API's current tenant/session authorization remains the active security boundary. A direct-to-Supabase Auth/Data API migration requires a separate reviewed slice: auth-user mapping, RLS policies for every tenant table, atomic inventory RPCs, and a trusted server-side user-management function. Do not claim RLS protection until that work is implemented and verified.

The existing `docker-compose.yml` is retained as an optional legacy local stack, not as the normal setup. It is not needed when using hosted Supabase PostgreSQL.
