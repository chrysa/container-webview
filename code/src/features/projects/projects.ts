import type { Alert, ProjectModel } from '@/types/api'
import { rankOf } from '@/features/alerts/alerts'

export interface ProjectState {
  readonly project: ProjectModel
  /** `null`: the alerts could not be read, the state is unknown. */
  readonly alerts: Alert[] | null
}

/** Most severe first, then by name. */
export function projectStates(projects: readonly ProjectModel[], alerts: readonly Alert[] | undefined): ProjectState[] {
  return projects
    .map((project) => ({ project, alerts: alerts ? alerts.filter((alert) => alert.project === project.id) : null }))
    .sort(
      (a, b) => rankOf(b.alerts ?? []) - rankOf(a.alerts ?? []) || a.project.name.localeCompare(b.project.name, 'fr'),
    )
}

/** Alerts of Docker projects outside the configured directory: still worth showing. */
export function otherAlerts(projects: readonly ProjectModel[], alerts: readonly Alert[]): Alert[] {
  const known = new Set(projects.map((project) => project.id))
  return alerts.filter((alert) => !known.has(alert.project))
}

export function matches(state: ProjectState, search: string, onlyAlerts: boolean): boolean {
  const text = search.trim().toLowerCase()
  const names = [state.project.name, state.project.id, ...state.project.services.map((service) => service.name)]
  return (
    (text === '' || names.some((name) => name.toLowerCase().includes(text))) &&
    (!onlyAlerts || state.alerts === null || state.alerts.length > 0)
  )
}
