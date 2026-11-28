# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Stage: fetch the varlock binary (checksum-verified by install.sh; picks the
# glibc build automatically for this Debian base).
# ---------------------------------------------------------------------------
FROM debian:bookworm-slim AS varlock
ARG VARLOCK_VERSION=1.25.0
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates \
    && curl -sSfL https://varlock.dev/install.sh \
       | sh -s -- --version=${VARLOCK_VERSION} --dir=/usr/local/bin

# ---------------------------------------------------------------------------
# Stage: application
# ---------------------------------------------------------------------------
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=varlock /usr/local/bin/varlock /usr/local/bin/varlock

WORKDIR /app

# Install dependencies first so this layer is cached across source changes.
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --frozen --no-dev --no-install-project

# Env schema only — no secret values ever enter the image (.env* is dockerignored).
COPY .env.schema ./

# Copy application source.
COPY app ./app
COPY main.py ./

# Make the uv-managed virtualenv binaries (uvicorn) available on PATH.
ENV PATH="/app/.venv/bin:$PATH"

EXPOSE 10000

# varlock resolves + validates env (pulling secrets from Infisical via
# INFISICAL_CLIENT_ID/SECRET) at container start, then execs the app with it.
ENTRYPOINT ["varlock", "run", "--"]
CMD ["sh", "-c", "exec uvicorn app.app:app --host 0.0.0.0 --port ${PORT:-10000}"]

#CMD ["uvicorn", "app.app:app", "--host", "0.0.0.0", "--port", "8000"]CMD ["sh", "-c", "exec uvicorn app.app:app --host 0.0.0.0 --port ${PORT:-10000}"]
