import { ACTION_LABEL, actionsFor, describeStatus, formatMeasure, type ServiceAction, type ServiceRow } from './services'

interface ServiceTableProps {
  readonly rows: readonly ServiceRow[]
  /** Service an action is running on. */
  readonly busy: string | null
  readonly onAction: (service: string, action: ServiceAction) => void
}

export function ServiceTable({ rows, busy, onAction }: ServiceTableProps) {
  return (
    <div className="table-scroll" role="region" aria-label="Services" tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th scope="col">Service</th>
            <th scope="col">État</th>
            <th scope="col" className="number">Processeur</th>
            <th scope="col" className="number">Mémoire</th>
            <th scope="col" className="number">Réseau reçu / envoyé</th>
            <th scope="col">Ports</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const status = describeStatus(row)
            const measured = row.metrics
            return (
              <tr key={row.key}>
                <th scope="row">
                  {row.name}
                  {row.replicated && <code> {measured?.container_id}</code>}
                  <span className="muted small block">
                    {row.service ? (row.service.image ?? 'image construite ici') : 'absent du fichier Compose'}
                  </span>
                  {row.service && row.service.depends_on.length > 0 && (
                    <span className="muted small block">dépend de {row.service.depends_on.join(', ')}</span>
                  )}
                </th>
                <td>
                  <span className={`tag tag-${status.tone}`}>{status.label}</span>
                </td>
                <td className="number">{formatMeasure(measured?.cpu_percent, 1, '%')}</td>
                <td className="number">
                  {formatMeasure(measured?.mem_usage_mb, 0, 'Mo')}
                  <span className="muted small block">{formatMeasure(measured?.mem_percent, 1, '%')}</span>
                </td>
                <td className="number">
                  {formatMeasure(measured?.net_rx_mb, 1, 'Mo')} / {formatMeasure(measured?.net_tx_mb, 1, 'Mo')}
                </td>
                <td>{row.service?.ports.join(', ') || '—'}</td>
                <td>
                  <div className="actions">
                    {actionsFor(row).map((action) => (
                      <button
                        key={action}
                        type="button"
                        className="button"
                        disabled={busy !== null}
                        aria-label={`${ACTION_LABEL[action]} ${row.name}`}
                        onClick={() => onAction(row.name, action)}
                      >
                        {ACTION_LABEL[action]}
                      </button>
                    ))}
                    {row.replicated && <span className="muted small">Plusieurs conteneurs : agis depuis Docker</span>}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
