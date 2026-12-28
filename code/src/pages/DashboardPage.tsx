import { useSearchParams } from 'react-router-dom'
import { alertsService } from '@/api/docker/alertsService'
import { projectService } from '@/api/docker/projectService'
import { ReadState } from '@/components/ui'
import { AlertList } from '@/features/alerts/AlertList'
import { ProjectRow } from '@/features/projects/ProjectRow'
import { matches, otherAlerts, projectStates } from '@/features/projects/projects'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useResource } from '@/hooks/useResource'

export function DashboardPage() {
  usePageTitle('Projets')
  const [params, setParams] = useSearchParams()
  const projects = useResource(['projects'], () => projectService.listAll())
  const alerts = useResource(['alerts'], () => alertsService.getAll(), 30_000)

  const search = params.get('q') ?? ''
  const onlyAlerts = params.get('alertes') === '1'
  const setFilter = (name: string, value: string): void =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value === '') next.delete(name)
        else next.set(name, value)
        return next
      },
      { replace: true },
    )

  const states = projectStates(projects.data ?? [], alerts.data)
  const visible = states.filter((state) => matches(state, search, onlyAlerts))
  const others = projects.data && alerts.data ? otherAlerts(projects.data, alerts.data) : []

  return (
    <>
      <h1>Projets</h1>
      <ReadState name="Alertes" resource={alerts} />
      {(projects.error || !projects.data) && <ReadState name="Projets" resource={projects} />}

      {projects.data?.length === 0 && !projects.error && (
        <div className="notice">
          <p>Aucun projet Docker Compose dans le dossier configuré (PROJECTS_PATH).</p>
        </div>
      )}

      {states.length > 0 && (
        <>
          <div className="filters">
            <label>
              Rechercher un projet ou un service
              <input type="search" value={search} onChange={(event) => setFilter('q', event.target.value)} />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={onlyAlerts}
                onChange={(event) => setFilter('alertes', event.target.checked ? '1' : '')}
              />
              Seulement avec une alerte
            </label>
          </div>
          <p className="muted small" role="status">
            {visible.length} projet{visible.length > 1 ? 's' : ''} sur {states.length}, le plus urgent en premier
          </p>
          <ul className="plain">
            {visible.map((state) => (
              <ProjectRow key={state.project.id} {...state} />
            ))}
          </ul>
        </>
      )}

      {others.length > 0 && (
        <section>
          <h2>Alertes d’autres projets Docker</h2>
          <p className="muted small">Ces conteneurs tournent sur la machine, mais leur projet n’est pas dans le dossier configuré.</p>
          <AlertList alerts={others} showProject />
        </section>
      )}
    </>
  )
}
