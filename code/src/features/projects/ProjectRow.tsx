import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { bySeverity, describeAlert, LEVEL_LABEL, worstLevel } from '@/features/alerts/alerts'
import type { ProjectState } from './projects'

function StateTag({ alerts }: Pick<ProjectState, 'alerts'>) {
  if (alerts === null) return <span className="tag tag-unknown">État inconnu</span>
  const level = worstLevel(alerts)
  if (level === null) return <span className="tag tag-ok">Aucune alerte</span>
  return <span className={`tag tag-${level}`}>{LEVEL_LABEL[level]}</span>
}

export function ProjectRow({ project, alerts }: ProjectState) {
  const count = project.services.length
  return (
    <li className="project-row">
      <div className="grow">
        <h2>
          <Link to={ROUTES.projectDetail(project.id)}>{project.name}</Link>
        </h2>
        <p className="muted small">
          {count} service{count > 1 ? 's' : ''}
          {count > 0 && ` : ${project.services.map((service) => service.name).join(', ')}`}
        </p>
        {alerts !== null &&
          bySeverity(alerts).map((alert) => (
            <p key={alert.id}>
              <strong>{alert.service}</strong> : {describeAlert(alert)}
            </p>
          ))}
      </div>
      <StateTag alerts={alerts} />
    </li>
  )
}
