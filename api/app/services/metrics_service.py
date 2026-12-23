from __future__ import annotations

import logging
import typing

from pydantic import BaseModel
from pydantic import ConfigDict
from pydantic import Field

from app.constants import DockerComposeLabel
from app.models.hateoas import MetricsLinks
from app.services.docker_client import DOCKER_CONNECTION_ERRORS
from app.services.docker_client import DockerUnavailableError
from app.services.docker_client import docker_client


if typing.TYPE_CHECKING:
    from docker.models.containers import Container

_logger = logging.getLogger(__name__)
_BYTES_PER_MB: int = 1024 * 1024
_BLKIO_OP_READ: str = "Read"
_BLKIO_OP_WRITE: str = "Write"


class ServiceMetrics(BaseModel):
    """Resource usage snapshot for a single Compose service container.

    A null measurement means Docker did not report it; 0.0 is always a measured zero.
    """

    model_config = ConfigDict(populate_by_name=True)

    service: str
    container_id: str
    status: str
    cpu_percent: float | None
    mem_usage_mb: float | None
    mem_limit_mb: float | None
    mem_percent: float | None
    net_rx_mb: float | None
    net_tx_mb: float | None
    block_read_mb: float | None
    block_write_mb: float | None
    links: MetricsLinks | None = Field(default=None, alias="_links")


class MetricsService:
    """Collects real-time resource metrics from Docker containers."""

    @staticmethod
    def _bytes_to_mb(byte_count: int | None) -> float | None:
        """Convert a byte count to megabytes, rounded to 2 decimal places, or None when unknown."""
        return None if byte_count is None else round(byte_count / _BYTES_PER_MB, 2)

    @staticmethod
    def _calc_cpu_percent(stats: dict) -> float | None:
        """Compute CPU usage percentage from raw Docker stats, or None when it cannot be measured."""
        cpu_stats = stats.get("cpu_stats", {})
        precpu_stats = stats.get("precpu_stats", {})
        cpu_delta = cpu_stats.get("cpu_usage", {}).get("total_usage", 0) - precpu_stats.get("cpu_usage", {}).get(
            "total_usage", 0
        )
        system_delta = cpu_stats.get("system_cpu_usage", 0) - precpu_stats.get("system_cpu_usage", 0)
        nb_cpus: int = cpu_stats.get("online_cpus") or len(cpu_stats.get("cpu_usage", {}).get("percpu_usage", [None]))
        if system_delta <= 0 or nb_cpus <= 0:
            return None
        return round((cpu_delta / system_delta) * nb_cpus * 100.0, 2)

    @staticmethod
    def _sum_network_bytes(stats: dict[str, typing.Any], key: str) -> int | None:
        """Sum a byte counter over all network interfaces, or None when Docker reports none."""
        networks: dict = stats.get("networks") or {}
        return sum(interface.get(key, 0) for interface in networks.values()) if networks else None

    @staticmethod
    def _sum_block_bytes(stats: dict[str, typing.Any], operation: str) -> int | None:
        """Sum block I/O bytes for one operation, or None when Docker does not report block I/O."""
        block_stats: list[dict] | None = (stats.get("blkio_stats") or {}).get("io_service_bytes_recursive")
        if block_stats is None:
            return None
        return sum(block_stat.get("value", 0) for block_stat in block_stats if block_stat.get("op") == operation)

    def _parse_stats(self, container: Container, stats: dict[str, typing.Any]) -> ServiceMetrics:
        """Build a ServiceMetrics instance from raw Docker stats; an empty dict gives null measurements."""
        mem: dict = stats.get("memory_stats") or {}
        mem_usage: int | None = mem.get("usage")
        mem_limit: int | None = mem.get("limit")

        return ServiceMetrics(
            service=container.labels.get(DockerComposeLabel.SERVICE, container.name),
            container_id=container.short_id,
            status=container.status,
            cpu_percent=self._calc_cpu_percent(stats),
            mem_usage_mb=self._bytes_to_mb(mem_usage),
            mem_limit_mb=self._bytes_to_mb(mem_limit),
            mem_percent=round(mem_usage / mem_limit * 100, 2) if mem_usage is not None and mem_limit else None,
            net_rx_mb=self._bytes_to_mb(self._sum_network_bytes(stats, "rx_bytes")),
            net_tx_mb=self._bytes_to_mb(self._sum_network_bytes(stats, "tx_bytes")),
            block_read_mb=self._bytes_to_mb(self._sum_block_bytes(stats, _BLKIO_OP_READ)),
            block_write_mb=self._bytes_to_mb(self._sum_block_bytes(stats, _BLKIO_OP_WRITE)),
        )

    def get_project_metrics(self, project_id: str) -> list[ServiceMetrics]:
        """Return resource metrics for all containers in a Compose project.

        A container whose stats cannot be read is listed with null measurements.
        Raises DockerUnavailableError when Docker itself cannot be queried.
        """
        try:
            containers = docker_client.get_all_containers_for_project(project_id)
        except DOCKER_CONNECTION_ERRORS as docker_exc:
            _logger.warning("Docker unavailable — cannot fetch metrics: %s", docker_exc)
            raise DockerUnavailableError from docker_exc
        result: list[ServiceMetrics] = []
        for container in containers:
            try:
                raw_stats = container.stats(stream=False)
            except DOCKER_CONNECTION_ERRORS as stats_exc:
                _logger.warning(
                    "Could not get stats for container %s: %s",
                    container.short_id,
                    stats_exc,
                )
                raw_stats = {}
            result.append(self._parse_stats(container, raw_stats))
        return result


metrics_service = MetricsService()
