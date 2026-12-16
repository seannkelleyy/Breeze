# 03 — Architecture Patterns

## Request Lifecycle

```
HTTP request
  → IP rate limiter          Outside local environments
  → CORS
  → Access-log middleware
  → Panic-recovery middleware
  → ServeMux
      ├── /health             Public; checks database readiness
      ├── /graphql            GraphQL playground
      └── /query              rate limit outside local; Clerk auth in every environment
                                → gqlgen
                                → Resolver → Service → sqlc → PostgreSQL
```

`ENV`, `CLERK_SECRET_KEY`, and `ENCRYPTION_KEY` are required at startup in every environment, including local development. Requests to `/query` without a valid Clerk authorization token are rejected; `/health` remains public.

---

## The Three-Layer Rule

> **Resolvers call services. Services call the DB layer. Neither direction ever reverses.**
> No SQL in resolvers or services. No business logic in resolvers.

### Layer 1 — Resolver (thin)

The only things a resolver does:

1. Extract authenticated user ID from context
2. Map GraphQL input to a service input type
3. Call the service
4. Map the service result to a GraphQL model type
5. Return

```go
func (r *mutationResolver) AddExpense(
    ctx context.Context,
    input model.AddExpenseInput,
) (*model.Expense, error) {
    userID, err := resolveUserIDFromCtx(ctx, r.UserService)
    if err != nil {
        return nil, r.mapErr(ctx, err)
    }
    svcInput, err := createExpenseInputFromModel(&input)
    if err != nil {
        return nil, r.mapErr(ctx, err)
    }
    svcInput.UserID = userID

    expense, err := r.ExpenseService.Create(ctx, &svcInput)
    if err != nil {
        return nil, r.mapErr(ctx, err)
    }
    return mapExpenseToModel(expense), nil
}
```

### Layer 2 — Service (owns everything else)

- All domain validation
- All business rules
- All transaction management
- All derived value computation requiring DB access
- Authorization — confirm resource belongs to requesting user

```go
func (s *ExpenseService) CreateExpense(
    ctx context.Context,
    input CreateExpenseInput,
) (*db.Expense, error) {
    // Validate in service, not resolver
    if len(input.Splits) == 0 {
        return nil, ErrNoSplits
    }
    var splitTotal decimal.Decimal
    for _, split := range input.Splits {
        splitTotal = splitTotal.Add(split.Amount)
    }
    if !splitTotal.Equal(input.Amount) {
        return nil, ErrSplitMismatch
    }
    // ... transaction + inserts
}
```

### Layer 3 — DB (sqlc generated)

- Generated from `db/queries/*.sql` files
- Never written by hand
- Never called directly from resolvers

---

## Transactions — Always Explicit

Any mutation touching more than one table must use a transaction:

```go
tx, err := s.pool.Begin(ctx)
if err != nil {
    return nil, fmt.Errorf("begin transaction: %w", err)
}
defer tx.Rollback(ctx) // no-op if already committed

qtx := s.queries.WithTx(tx)

expense, err := qtx.CreateExpense(ctx, ...)
if err != nil { return nil, fmt.Errorf("create expense: %w", err) }

for _, split := range input.Splits {
    _, err = qtx.CreateExpenseSplit(ctx, ...)
    if err != nil { return nil, fmt.Errorf("create split: %w", err) }
}

return &expense, tx.Commit(ctx)
```

Mutations that require transactions:

- CreateExpense — expense + splits
- CreateBudget — budget + recurring income/expense generation
- PlaidSync — multiple transaction upserts
- CreateNetWorthSnapshot — reads many tables, writes one

---

## DataLoaders and N+1 Queries

A DataLoader batches keyed lookups made while GraphQL resolves fields for multiple parent objects, and caches those results for the lifetime of a request. That can turn one query per parent into one batched query, avoiding an N+1 database pattern.

The current GraphQL schema has no nested field resolver that performs a database lookup per parent. `Expense.splits` is loaded with one batched `ListExpenseSplitsByExpenseIDs` query when listing expenses. A DataLoader is not currently needed.

When a real N+1 use case appears, first consider whether an aggregate or batched sqlc query is simpler. If a DataLoader is the better fit, wire its batch function, request-scoped middleware, and resolver integration together. Do not issue SQL directly from the resolver.

---

## Money — Always govalues/decimal

```go
// WRONG — never use float64 for money
var amount float64 = 19.99

// RIGHT
amount, err := decimal.Parse(input.Amount)
effective := allocation.Add(rollover)
remaining := effective.Sub(spent)
result := remaining.Round(2) // always round before returning

// On the GraphQL wire — always String, never Float
return result.String(), nil  // "175.00"
```

---

## Logging

The API configures the global slog default as JSON in production and text otherwise. `LoggerMiddleware` and `LoggerFromCtx` helpers exist, but `cmd/api/main.go` does not currently mount `LoggerMiddleware`; `LoggerFromCtx` falls back to `slog.Default()`. Access-log middleware emits request method, path, status, and duration. There is no request-ID or user-ID logger enrichment in the current request chain.

```go
logger := middleware.LoggerFromCtx(ctx) // currently falls back to slog.Default() in API requests
logger.Info("expense created", "expenseId", expense.ID, "amount", amount.String())
```

---

## Error Handling

Wrap errors with context using `%w`. Define all domain errors as sentinels in `internal/service/errors.go`.

```go
// errors.go
var (
    ErrNotFound               = errors.New("not found")
    ErrUnauthorized           = errors.New("unauthorized")
    ErrSplitMismatch          = errors.New("split amounts must equal total expense amount")
    ErrNoSplits               = errors.New("expense must have at least one split")
    ErrSplitAmountNonPositive = errors.New("split amount must be positive")
    ErrDuplicateBudgetMonth   = errors.New("a budget already exists for this month")
)

// Usage — always wrap with context
if errors.Is(err, pgx.ErrNoRows) {
    return nil, ErrNotFound
}
return nil, fmt.Errorf("get budget: %w", err)
```

Map service errors to GraphQL errors in a central `mapServiceError` function in the resolver layer. Never expose raw DB errors to the client.

---

## Authorization Pattern

Every per-user query — reads and writes alike — is scoped by `user_id` so a foreign row is indistinguishable from a missing one. Two layers, used together:

1. **DB layer (primary, for writes).** Every by-id `UPDATE`/`DELETE` on a user-owned table filters `WHERE id = $N AND user_id = $M AND deleted_at IS NULL`. Use `:execrows` and map 0 rows to `ErrNotFound` in the service. Service methods take `userID` explicitly: `Update(ctx, userID, input)`, `Delete(ctx, userID, id)`. (For rows reachable only through a parent, scoping by the already-verified parent id — e.g. `SoftDeleteExpenseSplitsByExpenseID` — is sufficient.)

2. **Resolver layer (guard for reads and connection-scoped entities).** By-id getters fetch, then verify via the `ensureOwned` helper in `graph/resolver.go`, which compares the row's `UserID` to the authenticated user and returns `ErrNotFound` on mismatch. Used for entity getters and for Plaid connections (whose sync path is also driven by a background job with no user context, so their queries stay unscoped).

```go
func (r *queryResolver) Asset(ctx context.Context, id string) (*model.Asset, error) {
	asset, err := r.AssetService.GetByID(ctx, parsedID)
	// ...
	if err := r.ensureOwned(ctx, asset.UserID); err != nil {
		return nil, r.mapErr(ctx, err)
	}
	return mapAssetToModel(asset), nil
}
```

Do not trust client-supplied `userId`/`id` fields. Resolve the caller with `resolveUserIDFromCtx` and overwrite the input (`svcInput.UserID = userID` / `svcInput.ID = userID`); if resolution fails, return `r.mapErr(ctx, err)` — never keep the client value as a fallback.

---

## Graceful Shutdown

Required when the host or orchestrator sends `SIGTERM` before stopping a process:

```go
ctx, stop := signal.NotifyContext(context.Background(),
    syscall.SIGTERM, syscall.SIGINT)
defer stop()

// start server in goroutine

<-ctx.Done()
logger.Info("shutdown signal received")

shutdownCtx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
defer cancel()
server.Shutdown(shutdownCtx)
pool.Close()
```

---

## Config — Typed Struct, Fail Fast

```go
type Config struct {
    DatabaseURL       string
    ClerkSecretKey    string
    EncryptionKey     string // required, base64-encoded 32-byte AES-256 key
    Port              string // optional, defaults to 8080 in main.go
    Env               string // required: local, development, dev, staging, or production
    SentryDSN         string // optional
    PlaidClientID     string
    PlaidSecret       string
    PlaidEnv          string
    AllowedOrigin     string // optional, defaults to http://localhost:3000
    TrustedProxyCIDRs []netip.Prefix
    RateLimitRPS      float64 // optional, defaults to 30
    RateLimitBurst    int     // optional, defaults to 60
}
```

Never call `os.Getenv` directly in business logic. Parse config once at startup and pass `*Config` down.

---

## Background Jobs — riverqueue/river

River is configured in a separate process started by `cmd/river` (`make river`). The runner registers Plaid sync workers and schedules an hourly all-connections sync that also runs on startup. It uses the existing PostgreSQL database via `riverpgxv5`; no Redis is required.

The API process does not start this worker runner. Any deployed environment that needs background processing must run the River process separately. The current runner does not register recurring-budget generation or net-worth snapshot workers.
