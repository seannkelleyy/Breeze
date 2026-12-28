---
applyTo: "breeze.api/internal/service/**"
---

# Service Layer Instructions

## Service Structure

One service per domain. Each service takes a DB queries instance (sqlc generated) and a connection pool:

```go
type ExpenseService struct {
    queries *sqlc.Queries
    pool    *pgxpool.Pool
}

func NewExpenseService(queries *sqlc.Queries, pool *pgxpool.Pool) *ExpenseService {
    return &ExpenseService{queries: queries, pool: pool}
}
```

Wire all services together in `cmd/api/main.go`. Never construct a service inside another service.

## Validation Belongs Here — Not in Resolvers

All domain validation lives in the service layer:

```go
func (s *ExpenseService) Create(ctx context.Context, input *CreateExpenseInput) (*Expense, error) {
    if len(input.Splits) == 0 {
        return nil, ErrNoSplits
    }
    var splitTotal decimal.Decimal
    for _, split := range input.Splits {
        if split.Amount.IsZero() || split.Amount.IsNegative() {
            return nil, ErrSplitAmountNonPositive
        }
        splitTotal = splitTotal.Add(split.Amount)
    }
    if !splitTotal.Equal(input.Amount) {
        return nil, ErrSplitMismatch
    }
    // proceed to insert
}
```

## Transaction Pattern — Always Explicit

Any mutation touching more than one table must use a transaction. Always defer rollback:

```go
func (s *ExpenseService) Create(ctx context.Context, input *CreateExpenseInput) (*Expense, error) {
    tx, err := s.pool.Begin(ctx)
    if err != nil {
        return nil, fmt.Errorf("begin transaction: %w", err)
    }
    defer tx.Rollback(ctx) // no-op if already committed

    qtx := s.queries.WithTx(tx)

    expense, err := qtx.CreateExpense(ctx, sqlc.CreateExpenseParams{
        UserID:      input.UserID,
        BudgetID:    input.BudgetID,
        Amount:      input.Amount,
        Description: input.Description,
        Date:        pgtype.Date{Time: input.Date, Valid: true},
    })
    if err != nil {
        return nil, fmt.Errorf("create expense: %w", err)
    }

    for _, split := range input.Splits {
        _, err = qtx.CreateExpenseSplit(ctx, sqlc.CreateExpenseSplitParams{
            ExpenseID:   expense.ID,
            CategoryID:  split.CategoryID,
            Amount:      split.Amount,
            Description: split.Description,
        })
        if err != nil {
            return nil, fmt.Errorf("create split: %w", err)
        }
    }

    if err = tx.Commit(ctx); err != nil {
        return nil, fmt.Errorf("commit: %w", err)
    }
    return &expense, nil
}
```

Mutations that always require transactions:
- `CreateExpense` — expense + splits
- `createBudget` (`BudgetMonthService.CreateOrUpdate`) — budget row + regenerated recurring income/expense categories (+ optional payroll incomes)
- `PlaidSync` — multiple transaction upserts
- `CreateNetWorthSnapshot` — reads many tables, writes one

## Authorization — Always Check Ownership

Verify the requested resource belongs to the requesting user. Return `ErrUnauthorized` without revealing existence:

```go
func (s *BudgetService) GetBudget(ctx context.Context, userID, budgetID uuid.UUID) (*db.Budget, error) {
    budget, err := s.db.GetBudget(ctx, budgetID)
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return nil, ErrNotFound
        }
        return nil, fmt.Errorf("get budget: %w", err)
    }
    if budget.UserID != userID {
        return nil, ErrUnauthorized // do not reveal existence to unauthorized caller
    }
    return &budget, nil
}
```

## Sentinel Errors — Define in errors.go

All domain errors defined in `internal/service/errors.go`:

```go
var (
    ErrNotFound               = errors.New("not found")
    ErrUnauthorized           = errors.New("unauthorized")
    ErrSplitMismatch          = errors.New("split amounts must equal total expense amount")
    ErrNoSplits               = errors.New("expense must have at least one split")
    ErrSplitAmountNonPositive = errors.New("split amount must be positive")
    ErrDuplicateBudgetMonth   = errors.New("a budget already exists for this month")
)
```

Always wrap with context using `%w` when propagating:

```go
// Map DB errors to domain errors
if errors.Is(err, pgx.ErrNoRows) {
    return nil, ErrNotFound
}
return nil, fmt.Errorf("get budget: %w", err)
```

Use `errors.Is` for checking — never string comparison on error messages.

## Money — Always govalues/decimal

```go
// Never use float64 for money
var splitTotal decimal.Decimal
for _, split := range input.Splits {
    splitTotal = splitTotal.Add(split.Amount)
}
if !splitTotal.Equal(input.Amount) {
    return nil, ErrSplitMismatch
}

// Rollover is floored at zero — never negative
rollover := previousRemaining
if rollover.IsNegative() {
    rollover = decimal.Zero
}
```

## Derived Value Computation

Computed values that require DB access live in the service layer. Simple math on known fields lives in the resolver.

```go
// Service — requires DB
func (s *ExpenseCategoryService) GetTotalSpent(ctx context.Context, categoryID uuid.UUID) (decimal.Decimal, error) {
    result, err := s.db.SumSplitsForCategory(ctx, categoryID)
    if err != nil {
        return decimal.Zero, fmt.Errorf("sum splits: %w", err)
    }
    return result, nil
}

// FI Number — no DB needed, just math
func FINumber(annualSpend, safeWithdrawalRate decimal.Decimal) decimal.Decimal {
    return annualSpend.Quo(safeWithdrawalRate).Round(2)
}
```

## Return Profile Projection

Asset value projection lives in `internal/service/projection/asset.go`:

```go
func ProjectAssetValue(
    currentValue decimal.Decimal,
    lastUpdated  time.Time,
    profile      db.ReturnProfile,
    schedule     []db.ReturnProfileSchedule,
) decimal.Decimal {
    yearsElapsed := yearsBetween(lastUpdated, time.Now())
    switch profile.ProfileType {
    case db.ProfileTypeFlat:
        return currentValue
    case db.ProfileTypeLinear:
        rate := profile.AnnualRate
        return currentValue.Add(currentValue.Mul(rate).Mul(decimal.NewFromFloat(yearsElapsed)))
    case db.ProfileTypeExponential:
        // compound growth with decay factor
    case db.ProfileTypeScheduled:
        // walk schedule year by year, use FallbackRate after last year
    }
    return currentValue
}
```

## Logger — Always From Context

```go
logger := middleware.LoggerFromCtx(ctx)
logger.Info("budget created", "budgetId", budget.ID, "userId", userID)
logger.Error("transaction failed", "err", err, "budgetId", budget.ID)
```

Never use `slog.Default()` or `fmt.Println` in service code.

## Recurring Budget Generation

The `createBudget` mutation maps to `BudgetMonthService.CreateOrUpdate`. It upserts the budget month and materializes generated rows in one transaction:

- `replaceGeneratedIncomes` soft-deletes prior `RECURRING_TEMPLATE` income rows for the budget, loads the user's `recurring_income` templates with `ListRecurringIncomeByUserID`, and expands each template into dated `income` rows for the month.
- `replaceGeneratedExpenseCategories` soft-deletes prior generated categories/expenses, loads `recurring_expenses`, and creates one category per active template using its monthly-normalized allocation.
- When provided, `PayrollIncomes` replaces the month's `PEOPLE_PAYROLL` income rows.
- `recalculateBudgetTotals` rewrites `monthly_income` and `monthly_expenses` from the rows that now exist.

Rebuilding generated rows makes the operation idempotent. The transaction is owned by `BudgetMonthService.inTx`:

```go
func (s *BudgetMonthService) CreateOrUpdate(ctx context.Context, input *BudgetMonthInput) (*Budget, error) {
    var budget *Budget
    err := s.inTx(ctx, func(q *sqlc.Queries) error {
        var err error
        budget, err = materializeBudgetMonth(ctx, budgetMonthDeps{
            budgets:           NewBudgetService(q),
            incomes:           NewIncomeService(q),
            categories:        NewExpenseCategoryService(q),
            recurringIncomes:  NewRecurringIncomeService(q),
            recurringExpenses: NewRecurringExpenseService(q),
            cleanup:           q,
        }, input)
        return err
    })
    if err != nil {
        return nil, err
    }
    return budget, nil
}
```

`recurring_income` templates are read-only through `RecurringIncomeService.ListByUserID` (no GraphQL CRUD); recurring expenses are managed from `/expenses`.

## Plaid Access Token Encryption

Plaid access tokens are encrypted at rest with AES-256-GCM via
`internal/encryption` (`Cipher`):

- `NewPlaidService` receives a `*encryption.Cipher` built from `ENCRYPTION_KEY`
  (base64-encoded 32-byte key) in both `cmd/api` and `cmd/river`.
- `CreateConnection` encrypts before `CreatePlaidConnection`; stored values use
  the versioned format `enc:v1:<base64(nonce||ciphertext)>`.
- `SyncAccounts`/`SyncTransactions` decrypt before calling the Plaid client.
  Rows updated during sync keep their stored ciphertext unchanged.
- Decryption rejects plaintext or tampered values. Existing plaintext rows must
  be migrated once with `make encrypt-plaid-tokens` (idempotent).

Never log a Plaid access token and never return it via any API response.
The GraphQL schema does not expose `access_token` on `PlaidConnection`.
