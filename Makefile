.PHONY: install db setup dev stop test test-e2e help

# ── Config ────────────────────────────────────────────────────────────────────
DB_NAME   ?= service_dashboard
DB_USER   ?= $(shell whoami)
DB_URL    ?= postgresql://$(DB_USER)@localhost:5432/$(DB_NAME)

BACKEND   = backend
FRONTEND  = frontend

# ── Help ──────────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "  make install    Install all dependencies (backend + frontend)"
	@echo "  make db         Create the database, run migrations, seed data"
	@echo "  make setup      install + db (full first-time setup)"
	@echo "  make dev        Start backend and frontend in parallel"
	@echo "  make stop       Kill both servers"
	@echo "  make test       Run all unit tests (backend + frontend)"
	@echo "  make test-e2e   Run backend E2E tests"
	@echo ""

# ── Install ───────────────────────────────────────────────────────────────────
install:
	@echo "→ Installing backend dependencies..."
	cd $(BACKEND) && npm install
	@echo "→ Installing frontend dependencies..."
	cd $(FRONTEND) && npm install

# ── Database ──────────────────────────────────────────────────────────────────
db:
	@echo "→ Creating database '$(DB_NAME)' if it doesn't exist..."
	createdb $(DB_NAME) 2>/dev/null || echo "  (already exists, skipping)"
	@echo "→ Running migrations..."
	cd $(BACKEND) && npm run migration:run
	@echo "→ Seeding data..."
	cd $(BACKEND) && npm run seed
	@echo "✓ Database ready"

# ── Full setup ────────────────────────────────────────────────────────────────
setup: install db

# ── Dev servers ───────────────────────────────────────────────────────────────
dev:
	@echo "→ Starting backend on http://localhost:3001"
	@echo "→ Starting frontend on http://localhost:3000"
	@trap 'kill 0' INT; \
	  cd $(BACKEND) && npm run start:dev & \
	  cd $(FRONTEND) && npm run dev & \
	  wait

# ── Stop ──────────────────────────────────────────────────────────────────────
stop:
	@echo "→ Stopping servers..."
	@lsof -ti :3001 | xargs kill -9 2>/dev/null || true
	@lsof -ti :3000 | xargs kill -9 2>/dev/null || true
	@echo "✓ Done"

# ── Tests ─────────────────────────────────────────────────────────────────────
test:
	@echo "→ Backend unit tests..."
	cd $(BACKEND) && npm test
	@echo "→ Frontend tests..."
	cd $(FRONTEND) && npm test

test-e2e:
	@echo "→ Backend E2E tests (requires running database)..."
	cd $(BACKEND) && npm run test:e2e
