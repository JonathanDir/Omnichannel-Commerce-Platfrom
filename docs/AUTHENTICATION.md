# Authentication setup and behavior

The application keeps its existing NestJS/Prisma server session. Supabase is the PostgreSQL host; Supabase Auth is not used by this login flow.

## Routes

| Route | Purpose | Service |
|---|---|---|
| `/login` | Workspace code, email, password, Google sign-in | `POST /api/v1/auth/login`, Google OAuth start |
| `/register` | Request access to an existing workspace | `POST /api/v1/auth/register` |
| `/forgot-password` | Request a neutral-response reset email | `POST /api/v1/auth/forgot-password` |
| `/reset-password` | Set a new password using a one-time token | `POST /api/v1/auth/reset-password` |

The API also exposes `GET /api/v1/auth/providers` for the UI to determine whether Google and reset-email delivery are configured, `GET /api/v1/auth/me` to validate the server session, `POST /api/v1/auth/logout` to revoke it, and `GET /api/v1/auth/google/start` plus `/callback` for Google OAuth. A Google login requires a workspace code so the callback can bind the identity to the correct tenant.

Public registration does not create a workspace. A valid workspace request creates a `VIEWER` with `approvalStatus=PENDING` and `active=false`. Login and session validation reject pending/rejected users. Owner/admin can review pending requests in Manajemen User; approval activates the account as Viewer, after which an admin may change its role. Existing accounts default to APPROVED in the migration.

Google OAuth uses authorization code flow with PKCE, state and nonce cookies. The server validates the ID-token signature against Google JWKs and checks issuer, audience, expiry, nonce and verified email. An existing same-workspace email can be linked only when it has no different Google subject. A new Google email gets a pending Viewer record only when a workspace code was supplied; otherwise the user is sent to workspace access request. The provider is unavailable until server credentials are configured.

Password reset stores only a SHA-256 token digest, expires after 30 minutes, allows a single successful use, and revokes existing sessions. The raw token is delivered in the URL fragment so the browser removes it from the address bar without sending it to the web server. Requests return a neutral message for unknown accounts. Limits are backed by the `AuthRateLimit` table: 10 login attempts/email and 30/IP per 15 minutes; 3 reset requests/email and 10/IP per hour; 5 registration requests/email and 20/IP per hour.

## Environment configuration

Add values to the API server environment (never commit them). For real delivery, use Resend:

```env
APP_URL=https://your-web-origin.example
API_URL=https://your-api-origin.example
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
RESEND_API_KEY=
AUTH_EMAIL_FROM=IPTEKNESIA <auth@your-verified-domain.example>
```

For local reset-flow testing **without buying/verifying a domain**, use Mailtrap Email Sandbox SMTP instead. In Mailtrap, open **Sandboxes → your sandbox → Integration → SMTP**, copy that sandbox's host, port, username and password, then set these values in the root `.env`:

```env
NODE_ENV=development
AUTH_EMAIL_PROVIDER=mailtrap-sandbox
AUTH_EMAIL_FROM=IPTEKNESIA <test@example.com>
MAILTRAP_SANDBOX_HOST=sandbox.smtp.mailtrap.io
MAILTRAP_SANDBOX_PORT=2525
MAILTRAP_SANDBOX_USER=your-sandbox-username
MAILTRAP_SANDBOX_PASSWORD=your-sandbox-password
APP_URL=http://localhost:3000
```

Use the exact SMTP host, port and credentials shown for your sandbox; do not share or commit its password. Sandbox messages are captured in Mailtrap and **never delivered to real recipients**. To test the reset end-to-end, open the captured message in the sandbox, copy its reset link, and open it in the same local browser. The API refuses `mailtrap-sandbox` when `NODE_ENV=production`. To deliver reset emails to real inboxes, switch to `AUTH_EMAIL_PROVIDER=resend`, configure the Resend key, and use a verified sending domain.

For local development use `APP_URL=http://localhost:3000` and `API_URL=http://localhost:4000`. In Google Cloud OAuth credentials, register this exact authorized redirect URI (substitute the public API origin, with no trailing slash):

```text
${API_URL}/api/v1/auth/google/callback
```

Resend must have the sending domain verified for real delivery. Without Google variables, the UI disables the Google button. Password reset is available when the selected provider has valid configuration; otherwise requests return service unavailable rather than pretending an email was sent.

## Database rollout

The schema change is in `packages/database/prisma/migrations/20261229090000_workspace_auth/migration.sql`. It adds approval status, Google subject, reset-token storage and shared rate-limit storage. Verify that this migration is applied in the target database before enabling these API routes in a shared environment; deployment state is not inferred from local source files. Review and apply it through the project's approved migration workflow. Do not run a production push as part of local UI verification.

## Known operational follow-up

- Configure Google OAuth credentials and either Resend (real delivery) or Mailtrap Email Sandbox (development-only capture) in the API environment. The local `.env` must explicitly select the provider; sandbox mode is intentionally rejected in production.
- Apply and verify the migration before running the auth endpoints against the target database. Local source/schema presence does not confirm remote migration state.
- Set HTTPS origins and the exact Google callback in hosted environments; secure cookies are enabled in production.
- The database-backed throttles work across API instances; schedule cleanup of expired `AuthRateLimit` rows for long-running deployments.
- Email deliverability, OAuth consent configuration, MFA, and production security review remain deployment tasks.
