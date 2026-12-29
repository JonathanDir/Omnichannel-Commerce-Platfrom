# IPTEKNESIA Omnichannel

## Local development with Supabase

The default database path is a hosted Supabase PostgreSQL project. Docker is not required for the database. Follow [Supabase setup](docs/setup/supabase.md), copy `.env.example` to `.env`, and enter the project connection strings locally. Do not commit `.env` or share database passwords in chat.

Start the web app and NestJS API with:

```powershell
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

`pnpm dev` serves the web app at `http://localhost:3000` and the API at `http://localhost:4000`. The seed creates a local owner login; demo data is opt-in and must only be used in a development/demo Supabase project. Redis is optional unless you explicitly enable the legacy outbox worker.

## Deployment

Vercel hosts the Next.js web app. The NestJS API must also run at a reachable HTTPS origin and be set as `NEXT_PUBLIC_API_URL` and `API_URL`; Supabase hosts the PostgreSQL database. See [Supabase setup](docs/setup/supabase.md) for required environment variables and security limits. Marketplace connections and live chat sending remain disabled until provider access is approved and verified.

`docker-compose.yml` is retained only as an optional legacy local environment.
