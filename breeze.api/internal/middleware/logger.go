package middleware

import (
	"context"
	"log/slog"
)

// LoggerFromCtx returns the default logger. Callers pass a request context so
// request-scoped logger enrichment can be added later without changing call
// sites.
func LoggerFromCtx(_ context.Context) *slog.Logger {
	return slog.Default()
}
