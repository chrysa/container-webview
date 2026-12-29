import type { ProjectModel, ServiceMetrics, ServiceModel } from '@/types/api'

export type ServiceAction = 'start' | 'stop' | 'restart' | 'unpause'

export interface ServiceRow {
  readonly key: string
  readonly name: string
  readonly service: ServiceModel | null
  /** `null`: no container; `undefined`: the metrics were not read. */
  readonly metrics: ServiceMetrics | null | undefined
  /** An action would hit only one of the containers without saying which: it is not offered. */
  readonly replicated: boolean
}

/** One row per container, one for a service without any, then containers missing from the file. */
export function serviceRows(project: ProjectModel, metrics: readonly ServiceMetrics[] | undefined): ServiceRow[] {
  const declared = project.services.flatMap((service): ServiceRow[] => {
    const own = metrics?.filter((entry) => entry.service === service.name)
    if (own === undefined || own.length === 0) {
      const none = own === undefined ? undefined : null
      return [{ key: service.name, name: service.name, service, metrics: none, replicated: false }]
    }
    return own.map((entry) => ({
      key: entry.container_id,
      name: service.name,
      service,
      metrics: entry,
      replicated: own.length > 1,
    }))
  })
  const names = new Set(project.services.map((service) => service.name))
  const orphans = (metrics ?? [])
    .filter((entry) => !names.has(entry.service))
    .map((entry) => ({ key: entry.container_id, name: entry.service, service: null, metrics: entry, replicated: false }))
  return [...declared, ...orphans]
}

const STATUS: Record<string, { label: string; tone: string }> = {
  running: { label: 'En marche', tone: 'ok' },
  exited: { label: 'Arrêté', tone: 'unknown' },
  dead: { label: 'Mort', tone: 'critical' },
  paused: { label: 'En pause', tone: 'warning' },
  restarting: { label: 'Redémarre', tone: 'warning' },
  created: { label: 'Créé, jamais démarré', tone: 'info' },
}

export function describeStatus(row: ServiceRow): { label: string; tone: string } {
  if (row.metrics === undefined) return { label: 'État inconnu', tone: 'unknown' }
  if (row.metrics === null) return { label: 'Aucun conteneur', tone: 'unknown' }
  return STATUS[row.metrics.status] ?? { label: row.metrics.status, tone: 'unknown' }
}

export const ACTION_LABEL: Record<ServiceAction, string> = {
  start: 'Démarrer',
  stop: 'Arrêter',
  restart: 'Redémarrer',
  unpause: 'Reprendre',
}

export function actionsFor(row: ServiceRow): ServiceAction[] {
  if (!row.metrics || !row.service || row.replicated) return []
  switch (row.metrics.status) {
    case 'running':
      return ['restart', 'stop']
    case 'paused':
      return ['unpause']
    case 'exited':
    case 'created':
      return ['start']
    default:
      return []
  }
}

/** These actions interrupt the service: they need a confirmation. */
export function interrupts(action: ServiceAction): boolean {
  return action === 'stop' || action === 'restart'
}

export function formatMeasure(value: number | null | undefined, digits: number, unit: string): string {
  return value === null || value === undefined
    ? '—'
    : `${value.toLocaleString('fr', { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${unit}`
}
