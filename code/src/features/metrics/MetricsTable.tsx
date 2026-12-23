import type { ServiceMetrics } from '@/types/api'

const STATUS_VARIANT: Record<string, string> = {
  running: 'bg-success',
  exited: 'bg-danger',
  paused: 'bg-warning text-dark',
  restarting: 'bg-warning text-dark',
}

function formatMeasure(value: number | null, digits: number, unit = ''): string {
  return value === null ? '—' : `${value.toFixed(digits)}${unit}`
}

/** `metrics` à `null` : les métriques n'ont pas pu être lues. */
export function MetricsTable({ metrics }: { readonly metrics: ServiceMetrics[] | null }) {
  if (metrics === null) {
    return <div className="alert alert-warning mb-0">Métriques indisponibles.</div>
  }
  if (metrics.length === 0) {
    return <p className="text-muted">Aucune métrique disponible.</p>
  }
  return (
    <div className="table-responsive">
      <table className="table table-sm table-hover align-middle">
        <thead className="table-dark">
          <tr>
            <th>Service</th><th>Statut</th><th>CPU %</th>
            <th>RAM Mo</th><th>RAM %</th><th>↓ Réseau</th><th>↑ Réseau</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => (
            <tr key={m.service}>
              <td><strong>{m.service}</strong></td>
              <td>
                <span className={`badge ${STATUS_VARIANT[m.status] ?? 'bg-secondary'}`}>
                  {m.status}
                </span>
              </td>
              <td>{formatMeasure(m.cpu_percent, 1, ' %')}</td>
              <td>{formatMeasure(m.mem_usage_mb, 0)}</td>
              <td>{formatMeasure(m.mem_percent, 1, ' %')}</td>
              <td>{formatMeasure(m.net_rx_mb, 2, ' Mo')}</td>
              <td>{formatMeasure(m.net_tx_mb, 2, ' Mo')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
