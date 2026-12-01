.PHONY: up down logs migrate seed backend-test backend-vet backend-run backend-run-memory frontend-lint frontend-build frontend-dev test-all prod-deploy prod-up prod-down prod-logs prod-migrate prod-seed prod-backup

# Local development (Docker)
up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

migrate:
	cd backend && go run ./cmd/migrate up

migrate-down:
	cd backend && go run ./cmd/migrate down

seed:
	cd backend && go run ./cmd/seed

# Local development (without Docker)
backend-run:
	cd backend && go run ./cmd/api

backend-run-memory:
	cd backend && DB_DRIVER=memory go run ./cmd/api

backend-vet:
	cd backend && go vet ./...

backend-test:
	cd backend && go test -race -v ./...

frontend-dev:
	cd frontend && npm run dev

frontend-lint:
	cd frontend && npm run lint

frontend-build:
	cd frontend && npm run build

test-all: backend-vet backend-test frontend-lint frontend-build

# Production VPS (Docker Compose + Caddy auto-SSL)
prod-deploy:
	./deploy/deploy.sh

prod-up:
	docker compose -f docker-compose.prod.yml up -d --build

prod-down:
	docker compose -f docker-compose.prod.yml down

prod-logs:
	docker compose -f docker-compose.prod.yml logs -f

prod-migrate:
	docker compose -f docker-compose.prod.yml exec backend /app/migrate up

prod-seed:
	docker compose -f docker-compose.prod.yml exec backend /app/seed

prod-backup:
	./deploy/backup.sh
