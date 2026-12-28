package service

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"breeze.api/internal/db/sqlc"
	"github.com/google/uuid"
	"github.com/govalues/decimal"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

type RecurringExpense struct {
	ID                 uuid.UUID
	UserID             uuid.UUID
	Name               string
	Amount             decimal.Decimal
	RecurrenceInterval sqlc.RecurrenceInterval
	PaydayDayOfMonth   *int32
	StartDate          time.Time
	EndDate            *time.Time
	PersonID           *uuid.UUID
	CreatedAt          time.Time
	UpdatedAt          time.Time
}

type CreateRecurringExpenseInput struct {
	UserID             uuid.UUID
	Name               string
	Amount             decimal.Decimal
	RecurrenceInterval sqlc.RecurrenceInterval
	PaydayDayOfMonth   *int32
	StartDate          time.Time
	EndDate            *time.Time
	PersonID           *uuid.UUID
}

type UpdateRecurringExpenseInput struct {
	ID                 uuid.UUID
	Name               string
	Amount             decimal.Decimal
	RecurrenceInterval sqlc.RecurrenceInterval
	PaydayDayOfMonth   *int32
	StartDate          time.Time
	EndDate            *time.Time
	PersonID           *uuid.UUID
}

type recurringExpenseQuerier interface {
	CreateRecurringExpense(ctx context.Context, arg sqlc.CreateRecurringExpenseParams) (sqlc.RecurringExpense, error)
	GetRecurringExpenseByID(ctx context.Context, id uuid.UUID) (sqlc.RecurringExpense, error)
	ListRecurringExpensesByUserID(ctx context.Context, userID uuid.UUID) ([]sqlc.RecurringExpense, error)
	UpdateRecurringExpense(ctx context.Context, arg sqlc.UpdateRecurringExpenseParams) (sqlc.RecurringExpense, error)
	SoftDeleteRecurringExpense(ctx context.Context, arg sqlc.SoftDeleteRecurringExpenseParams) (int64, error)
}

type RecurringExpenseService struct {
	queries recurringExpenseQuerier
}

func NewRecurringExpenseService(queries recurringExpenseQuerier) *RecurringExpenseService {
	return &RecurringExpenseService{queries: queries}
}

func validateRecurringExpense(name string, amount decimal.Decimal, paydayDayOfMonth *int32, startDate time.Time, endDate *time.Time) error {
	if strings.TrimSpace(name) == "" {
		return fmt.Errorf("%w: name is required", ErrInvalidRecurringExpense)
	}
	if !amount.IsPos() {
		return fmt.Errorf("%w: amount must be greater than 0", ErrInvalidRecurringExpense)
	}
	if startDate.IsZero() {
		return fmt.Errorf("%w: start date is required", ErrInvalidRecurringExpense)
	}
	if paydayDayOfMonth != nil && (*paydayDayOfMonth < 1 || *paydayDayOfMonth > 31) {
		return fmt.Errorf("%w: payday day must be between 1 and 31", ErrInvalidRecurringExpense)
	}
	if endDate != nil && endDate.Before(startDate) {
		return fmt.Errorf("%w: end date must be on or after start date", ErrInvalidRecurringExpense)
	}
	return nil
}

func (s *RecurringExpenseService) Create(ctx context.Context, input *CreateRecurringExpenseInput) (*RecurringExpense, error) {
	if err := validateRecurringExpense(input.Name, input.Amount, input.PaydayDayOfMonth, input.StartDate, input.EndDate); err != nil {
		return nil, err
	}

	row, err := s.queries.CreateRecurringExpense(ctx, sqlc.CreateRecurringExpenseParams{
		UserID:             input.UserID,
		Name:               input.Name,
		Amount:             input.Amount,
		RecurrenceInterval: input.RecurrenceInterval,
		PaydayDayOfMonth:   input.PaydayDayOfMonth,
		StartDate:          pgtype.Date{Time: input.StartDate, Valid: true},
		EndDate:            dateToPGDate(input.EndDate),
		PersonID:           uuidToPG(input.PersonID),
	})
	if err != nil {
		return nil, fmt.Errorf("create recurring expense: %w", err)
	}

	expense := mapCreateRecurringExpenseRow(&row)
	return &expense, nil
}

func (s *RecurringExpenseService) GetByID(ctx context.Context, id uuid.UUID) (*RecurringExpense, error) {
	row, err := s.queries.GetRecurringExpenseByID(ctx, id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("get recurring expense by id: %w", err)
	}

	expense := mapGetRecurringExpenseByIDRow(&row)
	return &expense, nil
}

func (s *RecurringExpenseService) ListByUserID(ctx context.Context, userID uuid.UUID) ([]RecurringExpense, error) {
	rows, err := s.queries.ListRecurringExpensesByUserID(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("list recurring expenses by user id: %w", err)
	}

	expenses := make([]RecurringExpense, 0, len(rows))
	for i := range rows {
		expenses = append(expenses, mapListRecurringExpensesByUserIDRow(&rows[i]))
	}

	return expenses, nil
}

func (s *RecurringExpenseService) Update(ctx context.Context, userID uuid.UUID, input *UpdateRecurringExpenseInput) (*RecurringExpense, error) {
	if err := validateRecurringExpense(input.Name, input.Amount, input.PaydayDayOfMonth, input.StartDate, input.EndDate); err != nil {
		return nil, err
	}

	row, err := s.queries.UpdateRecurringExpense(ctx, sqlc.UpdateRecurringExpenseParams{
		ID:                 input.ID,
		UserID:             userID,
		Name:               input.Name,
		Amount:             input.Amount,
		RecurrenceInterval: input.RecurrenceInterval,
		PaydayDayOfMonth:   input.PaydayDayOfMonth,
		StartDate:          pgtype.Date{Time: input.StartDate, Valid: true},
		EndDate:            dateToPGDate(input.EndDate),
		PersonID:           uuidToPG(input.PersonID),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("update recurring expense: %w", err)
	}

	expense := mapUpdateRecurringExpenseRow(&row)
	return &expense, nil
}

func (s *RecurringExpenseService) Delete(ctx context.Context, userID, id uuid.UUID) error {
	rows, err := s.queries.SoftDeleteRecurringExpense(ctx, sqlc.SoftDeleteRecurringExpenseParams{
		ID:     id,
		UserID: userID,
	})
	if err != nil {
		return fmt.Errorf("delete recurring expense: %w", err)
	}
	if rows == 0 {
		return ErrNotFound
	}
	return nil
}

// MonthlyAmount normalizes the template's per-occurrence amount to an average
// month (weekly = ×52/12, biweekly = ×26/12, quarterly = ×4/12), rounded
// half-up to cents. MONTHLY and YEARLY amounts map directly.
func (e *RecurringExpense) MonthlyAmount() decimal.Decimal {
	whole, frac, ok := e.Amount.Int64(2)
	if !ok {
		return e.Amount
	}
	amountCents := whole*100 + frac

	var occurrencesPerYear int64
	switch e.RecurrenceInterval {
	case sqlc.RecurrenceIntervalWEEKLY:
		occurrencesPerYear = 52
	case sqlc.RecurrenceIntervalBIWEEKLY:
		occurrencesPerYear = 26
	case sqlc.RecurrenceIntervalQUARTERLY:
		occurrencesPerYear = 4
	default:
		return e.Amount
	}

	yearlyCents := amountCents * occurrencesPerYear
	monthlyCents := yearlyCents / 12
	if rem := yearlyCents % 12; rem*2 >= 12 {
		monthlyCents++
	}

	monthly, err := decimal.New(monthlyCents, 2)
	if err != nil {
		return e.Amount
	}
	return monthly
}

func mapCreateRecurringExpenseRow(row *sqlc.RecurringExpense) RecurringExpense {
	return RecurringExpense{
		ID:                 row.ID,
		UserID:             row.UserID,
		Name:               row.Name,
		Amount:             row.Amount,
		RecurrenceInterval: row.RecurrenceInterval,
		PaydayDayOfMonth:   row.PaydayDayOfMonth,
		StartDate:          row.StartDate.Time,
		EndDate:            dateFromPGDate(row.EndDate),
		PersonID:           uuidFromPG(row.PersonID),
		CreatedAt:          timestamptzToTime(row.CreatedAt),
		UpdatedAt:          timestamptzToTime(row.UpdatedAt),
	}
}

func mapGetRecurringExpenseByIDRow(row *sqlc.RecurringExpense) RecurringExpense {
	return RecurringExpense{
		ID:                 row.ID,
		UserID:             row.UserID,
		Name:               row.Name,
		Amount:             row.Amount,
		RecurrenceInterval: row.RecurrenceInterval,
		PaydayDayOfMonth:   row.PaydayDayOfMonth,
		StartDate:          row.StartDate.Time,
		EndDate:            dateFromPGDate(row.EndDate),
		PersonID:           uuidFromPG(row.PersonID),
		CreatedAt:          timestamptzToTime(row.CreatedAt),
		UpdatedAt:          timestamptzToTime(row.UpdatedAt),
	}
}

func mapListRecurringExpensesByUserIDRow(row *sqlc.RecurringExpense) RecurringExpense {
	return RecurringExpense{
		ID:                 row.ID,
		UserID:             row.UserID,
		Name:               row.Name,
		Amount:             row.Amount,
		RecurrenceInterval: row.RecurrenceInterval,
		PaydayDayOfMonth:   row.PaydayDayOfMonth,
		StartDate:          row.StartDate.Time,
		EndDate:            dateFromPGDate(row.EndDate),
		PersonID:           uuidFromPG(row.PersonID),
		CreatedAt:          timestamptzToTime(row.CreatedAt),
		UpdatedAt:          timestamptzToTime(row.UpdatedAt),
	}
}

func mapUpdateRecurringExpenseRow(row *sqlc.RecurringExpense) RecurringExpense {
	return RecurringExpense{
		ID:                 row.ID,
		UserID:             row.UserID,
		Name:               row.Name,
		Amount:             row.Amount,
		RecurrenceInterval: row.RecurrenceInterval,
		PaydayDayOfMonth:   row.PaydayDayOfMonth,
		StartDate:          row.StartDate.Time,
		EndDate:            dateFromPGDate(row.EndDate),
		PersonID:           uuidFromPG(row.PersonID),
		CreatedAt:          timestamptzToTime(row.CreatedAt),
		UpdatedAt:          timestamptzToTime(row.UpdatedAt),
	}
}
