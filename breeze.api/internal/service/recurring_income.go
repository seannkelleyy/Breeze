package service

import (
	"context"
	"fmt"
	"time"

	"breeze.api/internal/db/sqlc"
	"github.com/google/uuid"
	"github.com/govalues/decimal"
)

type RecurringIncome struct {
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

type recurringIncomeQuerier interface {
	ListRecurringIncomeByUserID(ctx context.Context, userID uuid.UUID) ([]sqlc.RecurringIncome, error)
}

type RecurringIncomeService struct {
	queries recurringIncomeQuerier
}

func NewRecurringIncomeService(queries recurringIncomeQuerier) *RecurringIncomeService {
	return &RecurringIncomeService{queries: queries}
}

func (s *RecurringIncomeService) ListByUserID(ctx context.Context, userID uuid.UUID) ([]RecurringIncome, error) {
	rows, err := s.queries.ListRecurringIncomeByUserID(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("list recurring income by user id: %w", err)
	}

	incomes := make([]RecurringIncome, 0, len(rows))
	for _, row := range rows {
		incomes = append(incomes, mapListRecurringIncomeByUserIDRow(row))
	}

	return incomes, nil
}

func mapListRecurringIncomeByUserIDRow(row sqlc.RecurringIncome) RecurringIncome {
	return RecurringIncome{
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
