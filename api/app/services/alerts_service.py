from __future__ import annotations

from datetime import UTC
from datetime import datetime
import logging
import typing

from pydantic import BaseModel
from pydantic import ConfigDict
from pydantic import Field

from app.constants import AlertLevel
from app.constants import ContainerState
from app.constants import DockerComposeLabel
from app.constants import HealthState
from app.models.hateoas import AlertLinks
from app.services.docker_client import DOCKER_CONNECTION_ERRORS
from app.services.docker_client import DockerUnavailableError
from app.services.docker_client import docker_client


if typing.TYPE_CHECKING:
    from docker.models.containers import Container

_logger = logging.getLogger(__name__)


class Alert(BaseModel):
    """A single operational alert for a Docker Compose service."""

    model_config = ConfigDict(populate_by_name=True)

    id: str
    level: str  # AlertLevel value
    project: str
    service: str
    message: str
    timestamp: str
    links: AlertLinks | None = Field(default=None, alias="_links")


class AlertsService:
    """Inspects running containers and produces operational alerts."""

    def _alerts_for_container(self, container: Container) -> list[Alert]:
        """Return all alerts generated for a single container."""
        project: str = container.labels.get(DockerComposeLabel.PROJECT, "")
        if not project:
            return []

        service: str = container.labels.get(DockerComposeLabel.SERVICE, container.name)
        now: str = datetime.now(UTC).isoformat()
        state: dict = container.attrs.get("State", {})
        alerts: list[Alert] = []

        if container.status == ContainerState.EXITED:
            exit_code: int = state.get("ExitCode", 0)
            alerts.append(
                Alert(
                    id=f"{container.short_id}-exited",
                    level=AlertLevel.CRITICAL if exit_code != 0 else AlertLevel.INFO,
                    project=project,
                    service=service,
                    message=f"Container stopped (exit code {exit_code})",
                    timestamp=now,
                )
            )
        elif container.status == ContainerState.RESTARTING:
            alerts.append(
                Alert(
                    id=f"{container.short_id}-restart",
                    level=AlertLevel.WARNING,
                    project=project,
                    service=service,
                    message="Container is restarting",
                    timestamp=now,
                )
            )

        health_status: str = state.get("Health", {}).get("Status", "")
        if health_status == HealthState.UNHEALTHY:
            alerts.append(
                Alert(
                    id=f"{container.short_id}-health",
                    level=AlertLevel.CRITICAL,
                    project=project,
                    service=service,
                    message="Healthcheck failed",
                    timestamp=now,
                )
            )
        elif health_status == HealthState.STARTING:
            alerts.append(
                Alert(
                    id=f"{container.short_id}-starting",
                    level=AlertLevel.INFO,
                    project=project,
                    service=service,
                    message="Healthcheck pending (starting)",
                    timestamp=now,
                )
            )

        return alerts

    def get_all(self) -> list[Alert]:
        """Return all alerts across every running container.

        Raises DockerUnavailableError when Docker cannot be queried: an empty list means "no alert".
        """
        try:
            containers = docker_client.client().containers.list(all=True)
        except DOCKER_CONNECTION_ERRORS as docker_exc:
            _logger.warning("Docker unavailable — cannot fetch alerts: %s", docker_exc)
            raise DockerUnavailableError from docker_exc
        result: list[Alert] = []
        for container in containers:
            result.extend(self._alerts_for_container(container))
        return result

    def get_for_project(self, project_id: str) -> list[Alert]:
        """Return all alerts for a specific Compose project."""
        return [alert for alert in self.get_all() if alert.project == project_id]


alerts_service = AlertsService()
