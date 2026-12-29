import type { Alert } from '@/types/api'
import { bySeverity, describeAlert, LEVEL_LABEL } from './alerts'

export function AlertList({ alerts, showProject = false }: { readonly alerts: readonly Alert[]; readonly showProject?: boolean }) {
  return (
    <ul className="plain">
      {bySeverity(alerts).map((alert) => (
        <li key={alert.id} className="alert-row">
          <span className={`tag tag-${alert.level}`}>{LEVEL_LABEL[alert.level] ?? alert.level}</span>
          <span>
            <strong>{showProject ? `${alert.project} / ${alert.service}` : alert.service}</strong> : {describeAlert(alert)}
          </span>
        </li>
      ))}
    </ul>
  )
}
