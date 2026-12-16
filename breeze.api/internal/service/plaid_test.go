package service

import (
	"bytes"
	"context"
	"encoding/base64"
	"testing"
	"time"

	"breeze.api/internal/db/sqlc"
	"breeze.api/internal/encryption"
	"github.com/google/uuid"
	"github.com/govalues/decimal"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func testTokenCipher(t *testing.T) *encryption.Cipher {
	t.Helper()
	key := base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{0x2a}, encryption.KeySize))
	cipher, err := encryption.New(key)
	require.NoError(t, err)
	return cipher
}

type recordingPlaidClient struct {
	fetchAccountsToken     string
	fetchTransactionsToken string
	transactions           []PlaidTransaction
}

func (c *recordingPlaidClient) FetchAccounts(ctx context.Context, accessToken string) ([]PlaidAccount, error) {
	c.fetchAccountsToken = accessToken
	balance := decimal.MustParse("10.00")
	return []PlaidAccount{{ExternalID: "ext-1", Name: "Checking", CurrentBalance: &balance}}, nil
}

func (c *recordingPlaidClient) FetchTransactions(ctx context.Context, accessToken string, startDate, endDate time.Time) ([]PlaidTransaction, error) {
	c.fetchTransactionsToken = accessToken
	return c.transactions, nil
}

func (c *recordingPlaidClient) ExchangePublicToken(ctx context.Context, publicToken string) (accessToken, itemID, institutionID, institutionName, environment string, err error) {
	return "", "", "", "", "", nil
}

func (c *recordingPlaidClient) CreateLinkToken(ctx context.Context, userID string) (string, error) {
	return "", nil
}

type mockPlaidQuerier struct {
	createPlaidConnectionFunc          func(context.Context, sqlc.CreatePlaidConnectionParams) (sqlc.PlaidConnection, error)
	getPlaidConnectionByIDFunc         func(context.Context, uuid.UUID) (sqlc.PlaidConnection, error)
	upsertPlaidAccountFunc             func(context.Context, sqlc.UpsertPlaidAccountParams) (sqlc.PlaidAccount, error)
	updatePlaidConnectionFunc          func(context.Context, sqlc.UpdatePlaidConnectionParams) (sqlc.PlaidConnection, error)
	listPlaidConnectionsByUserIDFunc   func(context.Context, uuid.UUID) ([]sqlc.PlaidConnection, error)
	getPlaidAccountsByConnectionIDFunc func(context.Context, uuid.UUID) ([]sqlc.PlaidAccount, error)
}

func (m *mockPlaidQuerier) CreatePlaidConnection(ctx context.Context, arg sqlc.CreatePlaidConnectionParams) (sqlc.PlaidConnection, error) {
	if m.createPlaidConnectionFunc != nil {
		return m.createPlaidConnectionFunc(ctx, arg)
	}
	return sqlc.PlaidConnection{}, nil
}
func (m *mockPlaidQuerier) GetPlaidConnectionByID(ctx context.Context, id uuid.UUID) (sqlc.PlaidConnection, error) {
	if m.getPlaidConnectionByIDFunc != nil {
		return m.getPlaidConnectionByIDFunc(ctx, id)
	}
	return sqlc.PlaidConnection{}, nil
}
func (m *mockPlaidQuerier) UpsertPlaidAccount(ctx context.Context, arg sqlc.UpsertPlaidAccountParams) (sqlc.PlaidAccount, error) {
	if m.upsertPlaidAccountFunc != nil {
		return m.upsertPlaidAccountFunc(ctx, arg)
	}
	return sqlc.PlaidAccount{}, nil
}
func (m *mockPlaidQuerier) UpdatePlaidConnection(ctx context.Context, arg sqlc.UpdatePlaidConnectionParams) (sqlc.PlaidConnection, error) {
	if m.updatePlaidConnectionFunc != nil {
		return m.updatePlaidConnectionFunc(ctx, arg)
	}
	return sqlc.PlaidConnection{}, nil
}
func (m *mockPlaidQuerier) ListPlaidConnectionsByUserID(ctx context.Context, userID uuid.UUID) ([]sqlc.PlaidConnection, error) {
	if m.listPlaidConnectionsByUserIDFunc != nil {
		return m.listPlaidConnectionsByUserIDFunc(ctx, userID)
	}
	return []sqlc.PlaidConnection{}, nil
}
func (m *mockPlaidQuerier) GetPlaidAccountsByConnectionID(ctx context.Context, connectionID uuid.UUID) ([]sqlc.PlaidAccount, error) {
	if m.getPlaidAccountsByConnectionIDFunc != nil {
		return m.getPlaidAccountsByConnectionIDFunc(ctx, connectionID)
	}
	return []sqlc.PlaidAccount{}, nil
}

func (m *mockPlaidQuerier) ListActivePlaidConnections(ctx context.Context) ([]sqlc.PlaidConnection, error) {
	return []sqlc.PlaidConnection{}, nil
}

func (m *mockPlaidQuerier) UpdateExpenseAmount(ctx context.Context, arg sqlc.UpdateExpenseAmountParams) error {
	return nil
}

func (m *mockPlaidQuerier) UpsertPlaidTransaction(ctx context.Context, arg sqlc.UpsertPlaidTransactionParams) (sqlc.Transaction, error) {
	return sqlc.Transaction{}, nil
}

func (m *mockPlaidQuerier) SoftDeletePlaidConnection(ctx context.Context, arg sqlc.SoftDeletePlaidConnectionParams) (int64, error) {
	return 1, nil
}

func (m *mockPlaidQuerier) LinkAssetToPlaidAccount(ctx context.Context, arg sqlc.LinkAssetToPlaidAccountParams) (int64, error) {
	return 1, nil
}

func (m *mockPlaidQuerier) UnlinkAssetFromPlaidAccount(ctx context.Context, arg sqlc.UnlinkAssetFromPlaidAccountParams) (int64, error) {
	return 1, nil
}

func (m *mockPlaidQuerier) LinkLiabilityToPlaidAccount(ctx context.Context, arg sqlc.LinkLiabilityToPlaidAccountParams) (int64, error) {
	return 1, nil
}

func (m *mockPlaidQuerier) UnlinkLiabilityFromPlaidAccount(ctx context.Context, arg sqlc.UnlinkLiabilityFromPlaidAccountParams) (int64, error) {
	return 1, nil
}

func (m *mockPlaidQuerier) GetAssetsByPlaidAccountID(ctx context.Context, plaidAccountID pgtype.UUID) ([]sqlc.GetAssetsByPlaidAccountIDRow, error) {
	return []sqlc.GetAssetsByPlaidAccountIDRow{}, nil
}

func (m *mockPlaidQuerier) GetLiabilitiesByPlaidAccountID(ctx context.Context, plaidAccountID pgtype.UUID) ([]sqlc.GetLiabilitiesByPlaidAccountIDRow, error) {
	return []sqlc.GetLiabilitiesByPlaidAccountIDRow{}, nil
}

// timeNow helper to avoid importing time repeatedly in the test top-level
func timeNow() (t time.Time) { return time.Now().UTC() }

func TestExchangePublicTokenCreatesConnection(t *testing.T) {
	ctx := context.Background()
	// prepare mock querier to assert CreatePlaidConnection is called
	var received sqlc.CreatePlaidConnectionParams
	mock := &mockPlaidQuerier{
		createPlaidConnectionFunc: func(ctx context.Context, arg sqlc.CreatePlaidConnectionParams) (sqlc.PlaidConnection, error) {
			received = arg
			// return a constructed row
			return sqlc.PlaidConnection{ID: uuid.New(), UserID: arg.UserID, Environment: arg.Environment, AccessToken: arg.AccessToken, ItemID: arg.ItemID, InstitutionID: arg.InstitutionID, InstitutionName: arg.InstitutionName, CreatedAt: pgtype.Timestamptz{Time: timeNow(), Valid: true}, UpdatedAt: pgtype.Timestamptz{Time: timeNow(), Valid: true}}, nil
		},
	}

	// create service with dev client
	cipher := testTokenCipher(t)
	svc := NewPlaidService(mock, nil, NewDevPlaidClient(), cipher)

	// call ExchangePublicToken
	pub := "public-test"
	userID := uuid.New()
	conn, err := svc.ExchangePublicToken(ctx, userID, pub)
	assert.NoError(t, err)
	assert.NotNil(t, conn)
	assert.Equal(t, userID, conn.UserID)
	assert.Equal(t, "sandbox", conn.Environment)
	assert.Contains(t, conn.ItemID, "dev_item_")
	if assert.NotNil(t, conn.InstitutionID) {
		assert.Contains(t, *conn.InstitutionID, "dev_inst_")
	}
	if assert.NotNil(t, conn.InstitutionName) {
		assert.Equal(t, "Dev Bank", *conn.InstitutionName)
	}
	// ensure CreatePlaidConnection received encrypted token and expected values
	assert.Equal(t, userID, received.UserID)
	assert.Equal(t, "sandbox", received.Environment)
	assert.True(t, encryption.IsEncrypted(received.AccessToken))
	assert.NotEqual(t, "dev_access_public-test", received.AccessToken)
	decrypted, decryptErr := cipher.Decrypt(received.AccessToken)
	require.NoError(t, decryptErr)
	assert.Equal(t, "dev_access_public-test", decrypted)
	assert.Equal(t, received.AccessToken, conn.AccessToken, "returned row must not expose the plaintext token")
}

func TestCreateConnectionEncryptsTokenWithoutCipher(t *testing.T) {
	svc := NewPlaidService(&mockPlaidQuerier{}, nil, NewDevPlaidClient(), nil)
	_, err := svc.CreateConnection(context.Background(), uuid.New(), "sandbox", "", "", "access-sandbox-token", "item-1")
	assert.ErrorContains(t, err, "encrypt plaid access token")
}

func TestSyncAccountsUpserts(t *testing.T) {
	ctx := context.Background()
	// conn row for GetPlaidConnectionByID
	cipher := testTokenCipher(t)
	sealedToken, err := cipher.Encrypt("dev_access")
	require.NoError(t, err)

	connectionID := uuid.New()
	connRow := sqlc.PlaidConnection{ID: connectionID, UserID: uuid.New(), Environment: "sandbox", AccessToken: sealedToken, ItemID: "dev_item", CreatedAt: pgtype.Timestamptz{Time: timeNow(), Valid: true}, UpdatedAt: pgtype.Timestamptz{Time: timeNow(), Valid: true}}

	var upserted []sqlc.UpsertPlaidAccountParams
	var updatedToken string
	mock := &mockPlaidQuerier{
		getPlaidConnectionByIDFunc: func(ctx context.Context, id uuid.UUID) (sqlc.PlaidConnection, error) {
			assert.Equal(t, connectionID, id)
			return connRow, nil
		},
		upsertPlaidAccountFunc: func(ctx context.Context, arg sqlc.UpsertPlaidAccountParams) (sqlc.PlaidAccount, error) {
			upserted = append(upserted, arg)
			// return a dummy account
			return sqlc.PlaidAccount{ID: uuid.New(), PlaidConnectionID: arg.PlaidConnectionID, ExternalID: arg.ExternalID, Name: arg.Name, CreatedAt: pgtype.Timestamptz{Time: timeNow(), Valid: true}, UpdatedAt: pgtype.Timestamptz{Time: timeNow(), Valid: true}}, nil
		},
		updatePlaidConnectionFunc: func(ctx context.Context, arg sqlc.UpdatePlaidConnectionParams) (sqlc.PlaidConnection, error) {
			updatedToken = arg.AccessToken
			return connRow, nil
		},
	}

	svc := NewPlaidService(mock, nil, NewDevPlaidClient(), cipher)
	err = svc.SyncAccounts(ctx, connectionID)
	assert.NoError(t, err)
	// dev client returns 2 accounts
	assert.Equal(t, 2, len(upserted))
	assert.Equal(t, sealedToken, updatedToken, "timestamp refresh must preserve the stored ciphertext")
}

func TestSyncAccountsDecryptsTokenForClient(t *testing.T) {
	ctx := context.Background()
	cipher := testTokenCipher(t)
	sealedToken, err := cipher.Encrypt("access-sandbox-secret")
	require.NoError(t, err)

	connectionID := uuid.New()
	connRow := sqlc.PlaidConnection{ID: connectionID, UserID: uuid.New(), Environment: "sandbox", AccessToken: sealedToken, ItemID: "item-1"}
	mock := &mockPlaidQuerier{
		getPlaidConnectionByIDFunc: func(ctx context.Context, id uuid.UUID) (sqlc.PlaidConnection, error) {
			return connRow, nil
		},
		updatePlaidConnectionFunc: func(ctx context.Context, arg sqlc.UpdatePlaidConnectionParams) (sqlc.PlaidConnection, error) {
			return connRow, nil
		},
	}
	client := &recordingPlaidClient{}
	svc := NewPlaidService(mock, nil, client, cipher)

	require.NoError(t, svc.SyncAccounts(ctx, connectionID))
	assert.Equal(t, "access-sandbox-secret", client.fetchAccountsToken)
}

func TestSyncTransactionsDecryptsTokenForClient(t *testing.T) {
	ctx := context.Background()
	cipher := testTokenCipher(t)
	sealedToken, err := cipher.Encrypt("access-sandbox-secret")
	require.NoError(t, err)

	connectionID := uuid.New()
	connRow := sqlc.PlaidConnection{ID: connectionID, UserID: uuid.New(), Environment: "sandbox", AccessToken: sealedToken, ItemID: "item-1"}
	mock := &mockPlaidQuerier{
		getPlaidConnectionByIDFunc: func(ctx context.Context, id uuid.UUID) (sqlc.PlaidConnection, error) {
			return connRow, nil
		},
		getPlaidAccountsByConnectionIDFunc: func(ctx context.Context, id uuid.UUID) ([]sqlc.PlaidAccount, error) {
			return []sqlc.PlaidAccount{{ID: uuid.New(), PlaidConnectionID: id, ExternalID: "ext-1"}}, nil
		},
	}
	client := &recordingPlaidClient{}
	svc := NewPlaidService(mock, nil, client, cipher)

	require.NoError(t, svc.SyncTransactions(ctx, connectionID))
	assert.Equal(t, "access-sandbox-secret", client.fetchTransactionsToken)
}

func TestSyncRejectsPlaintextStoredToken(t *testing.T) {
	ctx := context.Background()
	connectionID := uuid.New()
	connRow := sqlc.PlaidConnection{ID: connectionID, UserID: uuid.New(), Environment: "sandbox", AccessToken: "access-sandbox-plaintext", ItemID: "item-1"}
	mock := &mockPlaidQuerier{
		getPlaidConnectionByIDFunc: func(ctx context.Context, id uuid.UUID) (sqlc.PlaidConnection, error) {
			return connRow, nil
		},
	}
	client := &recordingPlaidClient{}
	svc := NewPlaidService(mock, nil, client, testTokenCipher(t))

	err := svc.SyncAccounts(ctx, connectionID)
	assert.ErrorContains(t, err, "decrypt plaid access token")
	assert.Empty(t, client.fetchAccountsToken)

	err = svc.SyncTransactions(ctx, connectionID)
	assert.ErrorContains(t, err, "decrypt plaid access token")
	assert.Empty(t, client.fetchTransactionsToken)
}

func TestSyncAccountsReturnsNotFoundForMissingConnection(t *testing.T) {
	ctx := context.Background()
	mock := &mockPlaidQuerier{
		getPlaidConnectionByIDFunc: func(ctx context.Context, id uuid.UUID) (sqlc.PlaidConnection, error) {
			return sqlc.PlaidConnection{}, pgx.ErrNoRows
		},
	}

	svc := NewPlaidService(mock, nil, NewDevPlaidClient(), testTokenCipher(t))
	err := svc.SyncAccounts(ctx, uuid.New())
	assert.ErrorIs(t, err, ErrNotFound)
}
