# ADR-0002: Move the database to Supabase-hosted PostgreSQL

- Status: Accepted for the database connection path; Supabase project setup remains pending
- Date: 2026-12-15

## Context
The application currently consists of a Next.js web app, a NestJS API, Prisma, PostgreSQL, and an optional Redis/BullMQ outbox worker. The requested development direction is Vercel plus Supabase, without Docker as a required local database runtime. No Supabase project credentials are configured in this repository or the linked Vercel project yet.

## Decision
Use Supabase-hosted PostgreSQL for the current Prisma schema and migrations. Keep the NestJS API, app-managed login/session, and existing role enforcement for this transition so the current product flows are preserved. Docker Compose remains an optional legacy local environment; it is not the normal database setup. Redis is optional and only starts the current outbox worker when `REDIS_URL` is set.

This decision does **not** claim that the app has migrated to Supabase Auth, Supabase's browser Data API, or RLS. The browser must not connect to PostgreSQL directly. The existing web UI calls the NestJS API, which keeps database credentials server-side. A future direct-to-Supabase Data API move requires its own reviewed migration of identity mapping, tenant membership, RLS policies, atomic inventory functions, and trusted user administration.

## Security requirements
- Keep `DATABASE_URL` and `DIRECT_URL` server-side and out of the browser bundle and source control.
- Continue enforcing tenant and role authorization in the API.
- Keep marketplace operations and external chat sends mock-only until the PRD gates and owner approval pass.
- Seed demo records only in a dedicated development/demo project; never seed production.
- Use a dedicated Supabase development project, separate from production.

## Consequences and blockers
The runtime and direct migration connection strings are required before the database can be initialized. The current Next.js deployment on Vercel does not host the NestJS API automatically; a reachable API deployment is also required for login and data pages. Therefore, changing the database URL alone does not make the deployed app login-ready. No existing database is copied or overwritten by this configuration change.
