# Breeze — Agent Instructions

This is a **personal finance planner** monorepo with a Go API and Next.js web app.

**Docs index:** `docs/README.md`
**Full docs:** `docs/api/`, `docs/db/`, `docs/ui/`, `docs/product/`, `docs/deployment/`
**Scoped rules:** `docs/api/*.instructions.md` | `docs/ui/*.instructions.md`

---

## API Stack

| Concern           | Tool                                                                         |
| ----------------- | ---------------------------------------------------------------------------- |
| Language          | Go 1.26+                                                                     |
| GraphQL           | gqlgen                                                                       |
| DB queries        | sqlc + pgx/v5                                                                |
| Schema/migrations | Atlas (`schema.hcl` → `db/migrations/`)                                      |
| Decimal math      | govalues/decimal — never float64 for money                                   |
| Auth              | Clerk (isolated to `internal/middleware/auth.go` only)                       |
| Background jobs   | riverqueue/river                                                             |
| Logging           | slog; API uses the configured global default, with an unwired context helper |

## Web Stack

| Concern         | Tool                            |
| --------------- | ------------------------------- |
| Framework       | Next.js 16 + React 19           |
| UI components   | shadcn/ui + Radix + Tailwind v4 |
| Data fetching   | TanStack React Query            |
| HTTP client     | Axios                           |
| Auth            | Clerk (`@clerk/react`)          |
| Forms           | React Hook Form + Zod           |
| Charts          | Recharts                        |
| Package manager | npm                             |

---

## Hard Rules — Apply Everywhere

- **Full stack, always** — every feature or edit touches DB + API + UI. No partial implementations.
- **No backward compatibility code** — pre-production. Break things, change enums, reshape schemas. No shims, no adapters, no v2 endpoints.
- **API: Three layers only** — resolver → service → db. Never skip or reverse.
- **API: No business logic in resolvers.** No SQL in resolvers or services.
- **API: Every mutation touching multiple tables** uses an explicit pgx transaction.
- **Every query filters `WHERE deleted_at IS NULL`** — no exceptions.
- **Never use float64 for money** — always `govalues/decimal` (API) or string (web).
- **Never generate UUIDs in Go** — let Postgres `gen_random_uuid()` handle it.
- **Never call `os.Getenv` in business logic** — use `internal/config/config.go`.
- **Encrypt sensitive credentials at rest** — use `internal/encryption` (AES-256-GCM, `ENCRYPTION_KEY`); never store or log Plaid access tokens in plaintext.
- **Never import Clerk SDK outside `internal/middleware/auth.go`.**
- **Avoid GraphQL N+1 queries.** Prefer batched sqlc queries or aggregates; add a request-scoped DataLoader only when a resolver has a real N+1 use case.
- **Always update `last_value_updated_at`** when changing `Asset.current_value`.
- **Always update `last_balance_updated_at`** when changing `Liability.current_balance`.

---

## Generated Code — Never Edit

| Directory                              | Tool   | Regenerate          |
| -------------------------------------- | ------ | ------------------- |
| `breeze.api/internal/db/sqlc/`         | sqlc   | `make gen`          |
| `breeze.api/graph/generated/`          | gqlgen | `make gen`          |
| `breeze.api/graph/model/models_gen.go` | gqlgen | `make gen`          |
| `breeze.api/db/migrations/`            | Atlas  | `make migrate-diff` |
