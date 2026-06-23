.PHONY: help setup infra up down logs ps clean test

help:
	@echo "AI Employee OS — Make Commands"
	@echo "────────────────────────────────────────"
	@echo "  make setup      Copy .env.example → .env"
	@echo "  make infra      Start infra only (postgres, redis, qdrant, rabbitmq)"
	@echo "  make up         Start all services"
	@echo "  make down       Stop all services"
	@echo "  make logs       Follow all logs"
	@echo "  make ps         Show running containers"
	@echo "  make clean      Remove containers + volumes"
	@echo "  make test       Run e2e tests"

setup:
	@if [ ! -f .env ]; then cp .env.example .env; echo "✅ .env created — fill in your credentials"; else echo "⚠️  .env already exists"; fi

infra:
	docker compose up -d postgres redis qdrant rabbitmq
	@echo "⏳ Waiting for infra to be healthy..."
	@sleep 5
	@docker compose ps postgres redis qdrant rabbitmq

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

logs-%:
	docker compose logs -f $*

ps:
	docker compose ps

clean:
	docker compose down -v --remove-orphans
	@echo "🧹 Cleaned all containers and volumes"

test:
	cd tests/e2e && python -m pytest -v

tunnel:
	chmod +x scripts/cloudflare-tunnel.sh scripts/sync-tunnel-urls.sh && ./scripts/cloudflare-tunnel.sh

rebuild-%:
	docker compose up -d --build $*

shell-%:
	docker compose exec $* /bin/sh
