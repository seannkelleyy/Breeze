// Command encrypt-plaid-tokens encrypts any plaintext Plaid access tokens
// already stored in plaid_connections. It is idempotent: rows that already
// carry the enc:v1: ciphertext prefix are skipped.
//
// Usage:
//
//	make encrypt-plaid-tokens
package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"

	"breeze.api/internal/config"
	"breeze.api/internal/db"
	"breeze.api/internal/db/sqlc"
	"breeze.api/internal/encryption"
	"github.com/joho/godotenv"
)

func main() {
	if err := run(); err != nil {
		slog.Error("encrypt plaid tokens failed", "error", err)
		os.Exit(1)
	}
}

func run() error {
	_ = godotenv.Load()
	cfg := config.Load()

	cipher, err := encryption.New(cfg.EncryptionKey)
	if err != nil {
		return err
	}

	ctx := context.Background()
	pool, err := db.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		return fmt.Errorf("connect database: %w", err)
	}
	defer pool.Close()

	queries := sqlc.New(pool)
	rows, err := queries.ListPlaidConnectionsForTokenBackfill(ctx)
	if err != nil {
		return fmt.Errorf("list plaid connections: %w", err)
	}

	encryptedCount := 0
	skippedCount := 0
	for _, row := range rows {
		if encryption.IsEncrypted(row.AccessToken) {
			skippedCount++
			continue
		}
		if row.AccessToken == "" {
			return fmt.Errorf("connection %s has an empty access token", row.ID)
		}

		sealed, err := cipher.Encrypt(row.AccessToken)
		if err != nil {
			return fmt.Errorf("encrypt access token for connection %s: %w", row.ID, err)
		}
		updated, err := queries.UpdatePlaidConnectionAccessToken(ctx, sqlc.UpdatePlaidConnectionAccessTokenParams{
			ID:          row.ID,
			UserID:      row.UserID,
			AccessToken: sealed,
		})
		if err != nil {
			return fmt.Errorf("update access token for connection %s: %w", row.ID, err)
		}
		if updated != 1 {
			return errors.New("unexpected rows affected updating plaid connection " + row.ID.String())
		}
		encryptedCount++
	}

	slog.Info(
		"plaid access token backfill complete",
		"encrypted", encryptedCount,
		"alreadyEncrypted", skippedCount,
	)
	return nil
}
