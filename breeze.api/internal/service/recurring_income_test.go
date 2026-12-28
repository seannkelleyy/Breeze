package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"breeze.api/internal/db/sqlc"
	"github.com/google/uuid"
	"github.com/govalues/decimal"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/stretchr/testify/assert"
)

type mockRecurringIncomeQuerier struct {
	listRecurringIncomeFunc func(context.Context, uuid.UUID) ([]sqlc.RecurringIncome, error)
}

func (m *mockRecurringIncomeQuerier) ListRecurringIncomeByUserID(ctx context.Context, userID uuid.UUID) ([]sqlc.RecurringIncome, error) {
	if m.listRecurringIncomeFunc != nil {
		return m.listRecurringIncomeFunc(ctx, userID)
	}
	return []sqlc.RecurringIncome{}, nil
}

func testRecurringIncomeRow() sqlc.RecurringIncome {
	amount, _ := decimal.Parse("2500.00")
	startDate := pgtype.Date{Time: time.Now().UTC(), Valid: true}
	endDate := pgtype.Date{Time: time.Now().AddDate(0, 6, 0).UTC(), Valid: true}
	payday := int32(15)
	timestamp := pgtype.Timestamptz{Time: time.Now().UTC(), Valid: true}

	return sqlc.RecurringIncome{
		ID:                 uuid.New(),
		UserID:             uuid.New(),
		Name:               "Salary",
		Amount:             amount,
		RecurrenceInterval: sqlc.RecurrenceIntervalMONTHLY,
		PaydayDayOfMonth:   &payday,
		StartDate:          startDate,
		EndDate:            endDate,
		CreatedAt:          timestamp,
		UpdatedAt:          timestamp,
		DeletedAt:          pgtype.Timestamptz{},
	}
}

func TestRecurringIncomeService_ListByUserID(t *testing.T) {
	ctx := context.Background()
	row1 := testRecurringIncomeRow()
	row2 := testRecurringIncomeRow()
	row2.ID = uuid.New()

	mock := &mockRecurringIncomeQuerier{
		listRecurringIncomeFunc: func(ctx context.Context, userID uuid.UUID) ([]sqlc.RecurringIncome, error) {
			assert.Equal(t, row1.UserID, userID)
			return []sqlc.RecurringIncome{row1, row2}, nil
		},
	}

	svc := NewRecurringIncomeService(mock)
	result, err := svc.ListByUserID(ctx, row1.UserID)

	assert.NoError(t, err)
	assert.Len(t, result, 2)
	assert.Equal(t, row1.ID, result[0].ID)
	assert.Equal(t, row2.ID, result[1].ID)
}

func TestRecurringIncomeService_ListByUserID_Error(t *testing.T) {
	ctx := context.Background()
	dbErr := errors.New("query failed")

	mock := &mockRecurringIncomeQuerier{
		listRecurringIncomeFunc: func(ctx context.Context, userID uuid.UUID) ([]sqlc.RecurringIncome, error) {
			return nil, dbErr
		},
	}

	svc := NewRecurringIncomeService(mock)
	result, err := svc.ListByUserID(ctx, uuid.New())

	assert.Error(t, err)
	assert.Nil(t, result)
	assert.ErrorIs(t, err, dbErr)
}
