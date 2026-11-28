# Docker stack commands. They run through varlock so the values compose itself
# needs are resolved from backend/.env.schema + Infisical instead of being
# hardcoded or read from a plaintext .env. Only these values reach compose:
#   POSTGRES_PASSWORD           -> the postgres container
#   INFISICAL_CLIENT_ID/SECRET  -> the backend container (whose own varlock
#                                  entrypoint then fetches everything else)
#   APP_ENV                     -> picks the Infisical environment (dev/prod)
# Requires: varlock CLI, and INFISICAL_CLIENT_ID/SECRET in backend/.env.local.

VARLOCK = varlock run --path backend/ --include-internal \
          --filter 'POSTGRES_PASSWORD,INFISICAL_CLIENT_ID,INFISICAL_CLIENT_SECRET,APP_ENV' --
COMPOSE = $(VARLOCK) docker compose -f docker-compose.yml

.PHONY: up down build logs env

up:
	$(COMPOSE) up -d --build

down:
	$(COMPOSE) down

build:
	$(COMPOSE) build

logs:
	$(COMPOSE) logs -f backend

# Validate the env schema and show resolved values (secrets masked).
env:
	varlock load --path backend/
