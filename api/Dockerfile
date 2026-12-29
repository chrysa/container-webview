# syntax=docker/dockerfile:1.7

# ─────────────────────────────────────────────────────────────────────────────
# Stage 1 — base : shared OS layer, runtime libs, non-root user
# ─────────────────────────────────────────────────────────────────────────────

FROM python:3.14-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# curl for HEALTHCHECK; libldap2 + libsasl2-2 are the runtime shared libs
# python-ldap links against (dev headers live in the builder stage only).

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl libldap2 libsasl2-2 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd -r -g 10001 appuser \
    && useradd -r -u 10001 -g appuser appuser

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2 — builder : installs runtime dependencies only
# ─────────────────────────────────────────────────────────────────────────────

FROM base AS builder

# uv native: dependencies come from the committed uv.lock (UV-STANDARD). They go
# into the system interpreter (UV_PROJECT_ENVIRONMENT) so the production stage
# keeps copying site-packages; uv itself lives in /bin and is not copied there.

COPY --from=ghcr.io/astral-sh/uv:0.13.15-python3.14-trixie-slim /usr/local/bin/uv /bin/uv

ENV UV_PROJECT_ENVIRONMENT=/usr/local \
    UV_LINK_MODE=copy \
    UV_NO_CACHE=1

# Build-time deps for python-ldap (compiled from source)

RUN apt-get update \
    && apt-get install -y --no-install-recommends libldap2-dev libsasl2-dev gcc \
    && rm -rf /var/lib/apt/lists/*

COPY pyproject.toml uv.lock ./

# Dependencies only: the app/ package is copied by each stage that needs it.
# --inexact keeps what the base interpreter already ships.

RUN uv lock --check \
    && uv sync --locked --inexact --no-install-project

# ─────────────────────────────────────────────────────────────────────────────
# Stage 3 — production : minimal image (no build tools, non-root)
# ─────────────────────────────────────────────────────────────────────────────

FROM base AS production

# Enforce the secure-config guards (app/config.py) in the production image.

ENV ENVIRONMENT=production

COPY --from=builder /usr/local/lib/python3.14/site-packages /usr/local/lib/python3.14/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin
COPY app/ app/

RUN chown -R appuser:appuser /app

USER 10001:10001

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["curl", "-f", "http://localhost:8000/health"]

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]

# ─────────────────────────────────────────────────────────────────────────────
# Stage 4 — dev : extends builder, hot-reload server
# ─────────────────────────────────────────────────────────────────────────────

FROM builder AS dev

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# ─────────────────────────────────────────────────────────────────────────────
# Stage 5 — test : extends builder, runs pytest with coverage
# ─────────────────────────────────────────────────────────────────────────────

FROM builder AS test

RUN uv sync --locked --inexact --no-install-project --extra dev

COPY . .

CMD ["uv", "run", "--locked", "--no-sync", "python", "-m", "pytest", "--cov=app", "--cov-report=term-missing", "--cov-report=xml"]
