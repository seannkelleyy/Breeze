# Run tests
test:
	go test ./...

test-verbose:
	go test -v ./...

test-coverage:
	go test -coverprofile=coverage.out ./...
	go tool cover -html=coverage.out
	
# Breeze API Makefile

ATLAS=atlas
SQLC=go run github.com/sqlc-dev/sqlc/cmd/sqlc@latest
GQLGEN=go run github.com/99designs/gqlgen@v0.17.98
MIGRATION_NAME?=init

.PHONY: test test-verbose test-coverage gen migrate-clean migrate-diff migrate migrate-deploy migrate-lint run db-up river encrypt-plaid-tokens build tidy setup fmt lint check dev seed

# Generate all code (sqlc then gqlgen — order matters)
gen:
	$(SQLC) generate
	$(GQLGEN) generate

migrate-clean:
	export $(shell cat .env | xargs) && $(ATLAS) schema clean --env local

# Plan a new migration from schema changes
migrate-diff:
	export $(shell cat .env | xargs) && $(ATLAS) migrate diff $(MIGRATION_NAME) --env local

# Apply pending migrations to the database
migrate:
	export $(shell cat .env | xargs) && $(ATLAS) migrate apply --env local

# Apply pending migrations in deploy environments (Render/CI) — uses DATABASE_URL from the environment
# Downloads the atlas binary directly: the install script needs sudo, and `go run` resolves
# to an ancient cmd/atlas module version that doesn't compile on modern Go
seed-deploy:
	go run ./cmd/seed

migrate-deploy:
	mkdir -p bin
	curl -sSfL https://atlasbinaries.com/atlas/atlas-linux-amd64-latest -o bin/atlas
	chmod +x bin/atlas
	bin/atlas migrate apply --env local

# Apply seed data (tax brackets, etc.)
seed:
	export $(shell cat .env | xargs) && psql $$DATABASE_URL -f db/seed/seed.sql

migrate-lint:
	export $(shell cat .env | xargs) && $(ATLAS) migrate lint --env local --latest 1


# Run the API (loads .env so it works without direnv)
run:
	set -a && . ./.env && set +a && go run ./cmd/api/...

# Start Postgres from the shared compose file
db-up:
	docker compose -f ../compose.yaml up -d postgres

# Run River job runner (loads .env so it works without direnv)
river:
	set -a && . ./.env && set +a && go run ./cmd/river/...

# Encrypt any legacy plaintext Plaid access tokens in place (idempotent; loads .env)
encrypt-plaid-tokens:
	set -a && . ./.env && set +a && go run ./cmd/encrypt-plaid-tokens/...

# Build the binary
build:
	go build -o bin/api ./cmd/api/...

# Tidy Go modules
tidy:
	go mod tidy

# Install tool dependencies + run generators
setup:
	./scripts/setup.sh

# Run all generators then tidy
gen-tidy: gen tidy

# ─── Code Quality ────────────────────────────────────────────────

# Format Go code (in-place)
fmt:
	go fmt ./...

# Lint Go code
lint:
	golangci-lint run ./... 

# Full API clean+check: format → tidy → gen → vet → lint → test → build
# This is what CI runs and what you run before committing.
check: fmt tidy gen
	@echo "==> [api] Vet"
	go vet ./...
	@echo "==> [api] Lint"
	golangci-lint run ./...
	@echo "==> [api] Test"
	go test ./... -count=1
	@echo "==> [api] Build"
	go build -o bin/api ./cmd/api/...

# Dev: start db, migrate, gen, and run the API
dev:
	@echo "🚀 Starting dev environment..."
	@if ! docker ps --format '{{.Names}}' | grep -q 'breeze-postgres'; then \
		echo "📦 Starting PostgreSQL..."; \
		docker compose -f ../compose.yaml up -d postgres; \
		sleep 2; \
	fi
	@echo "🗄️  Applying migrations..."
	export $(shell cat .env | xargs) && $(ATLAS) migrate apply --env local
	@echo "⚙️  Generating code..."
	$(SQLC) generate
	$(GQLGEN) generate
	@echo "🏃 Running API..."
	set -a && . ./.env && set +a && go run ./cmd/api/...
