# Convenience commands. Each target is a thin wrapper — read it to see the real command.
API := services/api
WEB := apps/web

.PHONY: setup api-setup api-lock web-setup db-up db-down migrate api web eval check api-check web-check

setup: api-setup web-setup ## Install all dependencies

api-setup: ## Install exact locked versions from uv.lock into services/api/.venv (D-027)
	cd $(API) && uv sync --frozen --extra dev --python 3.12
	@test -f $(API)/.env || cp $(API)/.env.example $(API)/.env

api-lock: ## Re-lock after editing pyproject.toml; commit the new uv.lock (D-027)
	cd $(API) && uv lock --python 3.12

web-setup:
	cd $(WEB) && npm install
	@test -f $(WEB)/.env.local || cp $(WEB)/.env.example $(WEB)/.env.local

db-up: ## Start Docker Postgres (requires Docker)
	docker compose -f infra/docker-compose.yml up -d --wait

db-down:
	docker compose -f infra/docker-compose.yml down

migrate:
	cd $(API) && .venv/bin/alembic upgrade head

api: ## Run FastAPI on :8000 with auto-reload
	cd $(API) && .venv/bin/uvicorn app.main:app --reload --port 8000

web: ## Run Next.js on :3000
	cd $(WEB) && npm run dev

eval: ## Run the scenario dataset through the deterministic demo graph (no model calls)
	cd $(API) && .venv/bin/python -m app.evals.runner

check: api-check web-check ## Run every automated check

api-check:
	cd $(API) && uv lock --check --python 3.12 && .venv/bin/ruff check . && .venv/bin/ruff format --check . && .venv/bin/pytest

web-check:
	cd $(WEB) && npm run lint && npm run typecheck && npm test && npm run build
