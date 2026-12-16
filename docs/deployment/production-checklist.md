# Production Checklist

## Web (Render static site)

- Build with `npm run build` from `breeze.web/`; `breeze.web/next.config.ts` sets `output: 'export'`, so publish the generated `breeze.web/out/` directory.
- Render settings are dashboard-managed; no `render.yaml` is checked in.
- `breeze.web/Dockerfile.web` is for local development (`npm run dev`), not production hosting.

## Auth (Clerk)

- Dev instance (`pk_test_*`/`sk_test_*`) is in use. Create a production instance, then set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (web) and `CLERK_SECRET_KEY` (api) to the prod values. Configure the prod allowed origins (web + api URLs) in Clerk.

## Plaid

- `PLAID_ENV` is `sandbox`; production requires Plaid approval → set `production` + production credentials. Link flow, account sync, and the hourly transaction river worker all use the same client.
- Set `ENCRYPTION_KEY` (base64-encoded 32-byte key, generate with `openssl rand -base64 32`) on both the API and River services. Plaid access tokens are encrypted at rest with AES-256-GCM (`enc:v1:` format). Existing plaintext rows are rejected at sync time until `go run ./cmd/encrypt-plaid-tokens` runs (included in the pre-deploy command, idempotent). Rotating the key requires re-encrypting existing rows first — there is no automatic key-rotation tool yet.

## Logging

- The API sets the global `slog` default to a JSON handler in production and text otherwise (`cmd/api/main.go`). Access-log and panic-recovery middleware are already mounted; `LoggerMiddleware` (request-scoped logger context) is not currently mounted.

## Database

- Render Pre-Deploy Command: `make migrate-deploy && go run ./cmd/seed && go run ./cmd/encrypt-plaid-tokens` (Atlas migrations, idempotent reference data, idempotent Plaid token encryption backfill). Set `DATABASE_URL` to the service database URL. Backups: enable Render PITR.

## Security

Credential-exposure audit (2026-09-28, full git-history forensics — repo is **public**):

| Credential                                                            | In public history?                                                           | Action                                                                                                                                    |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Plaid `PLAID_SECRET` / `PLAID_CLIENT_ID` (current)                    | **No** — never committed                                                     | None required                                                                                                                             |
| Render DB password                                                    | No (chat-only exposure)                                                      | Rotate: Render dashboard → database → reset password → update `DATABASE_URL` env var on the api service → redeploy                        |
| Clerk **test** secret key (`sk_test_*`)                               | **Yes** — .NET-era `Breeze.Web/.env` (removed mid-2026, retained in history) | Rotate in the Clerk **dev instance**: dashboard → API keys → roll secret. The `pk_test_*` publishable key is public by design — no action |
| Azure SQL admin password (`breezeadmin`, .NET-era `appsettings.json`) | **Yes**                                                                      | Old stack — delete the `breeze-sql` / `breeze-sql-server` Azure resources if they still exist, otherwise rotate                           |
| Localhost `DATABASE_URL` (commit 048ed82)                             | Yes                                                                          | Harmless — local dev only                                                                                                                 |

Before real users: create the Clerk production instance and get Plaid production approval (sections above). Test/dev credentials grant no access to production.

Optional hardening: squash public history to drop the pre-Go (.NET) era entirely — viable pre-production with a single developer, but rotation alone already closes every live exposure.

- `ALLOWED_ORIGIN` on the API must exactly match the web URL.

## Go version (Render)

`breeze.api/go.mod` currently declares `go 1.26.1` and `toolchain go1.27.2`.
A recent Render build log selected Go 1.27.4; the builder version can change
with Render's image/configuration, so verify the version in each service's build
log rather than assuming it follows the `go` directive or `toolchain` line.
After changing Go versions, run the API checks and `govulncheck ./...`, and
confirm the deployed build uses the intended patched standard library.
