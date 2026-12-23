from __future__ import annotations

from enum import StrEnum
import typing


if typing.TYPE_CHECKING:
    from typing import Any
    from typing import Final


class DockerComposeLabel(StrEnum):
    """Docker Compose metadata labels attached to every container."""

    PROJECT = "com.docker.compose.project"
    SERVICE = "com.docker.compose.service"


class ContainerState(StrEnum):
    """Container lifecycle states as returned by the Docker SDK."""

    EXITED = "exited"
    RESTARTING = "restarting"
    RUNNING = "running"
    UNKNOWN = "unknown"


class HealthState(StrEnum):
    """Docker healthcheck states."""

    UNHEALTHY = "unhealthy"
    STARTING = "starting"


class AlertLevel(StrEnum):
    """Alert severity levels."""

    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class TokenType(StrEnum):
    """OAuth2 token types."""

    BEARER = "bearer"


# ── Error message templates ────────────────────────────────────────────────
# Use str.format() for interpolation where a {} placeholder is present.
ERR_PROJECT_NOT_FOUND: Final[str] = "Project not found"
ERR_SERVICE_NOT_FOUND: Final[str] = "Service '{}' not found"
ERR_CONTAINER_NOT_FOUND: Final[str] = "No running container for '{}' (start via compose first)"
ERR_UNKNOWN_ACTION: Final[str] = "Unknown action: {}"
ERR_DOCKER_UNAVAILABLE: Final[str] = "Docker is unavailable"
ERR_INVALID_TOKEN: Final[str] = "Invalid or expired token"  # noqa: S105  # user-facing error message, not a secret
ERR_INVALID_CREDENTIALS: Final[str] = "Invalid credentials"

# ── JWT / OAuth2 ───────────────────────────────────────────────────────────
JWT_CLAIM_SUB: Final[str] = "sub"

# ── OpenAPI responses ──────────────────────────────────────────────────────
# Shared "404 not found" responses map for routers; FastAPI expects int|str keys.
RESPONSES_NOT_FOUND: Final[dict[int | str, dict[str, Any]]] = {
    404: {"description": ERR_PROJECT_NOT_FOUND},
}

# Endpoints answer 503 rather than an empty or zeroed body when Docker cannot be reached.
RESPONSES_DOCKER_UNAVAILABLE: Final[dict[int | str, dict[str, Any]]] = {
    503: {"description": ERR_DOCKER_UNAVAILABLE},
}

# ── API versioning ────────────────────────────────────────────────────────
API_V1_PREFIX: Final[str] = "/api/v1"
OAUTH2_TOKEN_URL: Final[str] = "/api/v1/auth/login"  # noqa: S105  # public route path, not a secret
