import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { alertsService } from '@/api/docker/alertsService'
import { lifecycleService } from '@/api/docker/lifecycleService'
import { metricsService } from '@/api/docker/metricsService'
import { projectService } from '@/api/docker/projectService'
import { explainError } from '@/api/http/ApiError'
import { ReadState } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { AlertList } from '@/features/alerts/AlertList'
import { ConfirmDialog } from '@/features/services/ConfirmDialog'
import { ServiceTable } from '@/features/services/ServiceTable'
import { ACTION_LABEL, interrupts, serviceRows, type ServiceAction } from '@/features/services/services'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useResource } from '@/hooks/useResource'

interface Request {
  readonly service: string
  readonly action: ServiceAction
}

export function ProjectDetailPage() {
  const { id = '' } = useParams<{ id: string }>()
  const client = useQueryClient()
  const project = useResource(['projects', id], () => projectService.getById(id))
  const metrics = useResource(['metrics', id], () => metricsService.getProjectMetrics(id), 10_000)
  const alerts = useResource(['alerts', id], () => alertsService.getForProject(id), 30_000)
  const [asked, setAsked] = useState<Request | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<{ text: string; failed: boolean } | null>(null)
  const report = useRef<HTMLDivElement>(null)
  usePageTitle(project.data?.name ?? 'Projet')

  const perform = async ({ service, action }: Request): Promise<void> => {
    setAsked(null)
    setBusy(service)
    setOutcome(null)
    const result = await lifecycleService.perform(id, service, action)
    setBusy(null)
    const what = `${ACTION_LABEL[action]} ${service}`
    setOutcome(
      result.ok
        ? { text: `${what} : fait.`, failed: false }
        : { text: `${what} : échec. ${explainError(result.error)}`, failed: true },
    )
    // The button that was used may be gone: keep the keyboard next to the result.
    report.current?.focus()
    await Promise.all(['metrics', 'alerts'].map((key) => client.invalidateQueries({ queryKey: [key] })))
  }

  const request = (service: string, action: ServiceAction): void => {
    if (interrupts(action)) setAsked({ service, action })
    else void perform({ service, action })
  }

  return (
    <>
      <p>
        <Link to={ROUTES.HOME}>← Tous les projets</Link>
      </p>
      <h1>{project.data?.name ?? 'Projet'}</h1>
      {(project.error || !project.data) && <ReadState name="Informations du projet" resource={project} />}

      {project.data && (
        <>
          <p className="muted small">
            <code>{project.data.compose_file}</code>
            {project.data.networks.length > 0 && ` · réseaux : ${project.data.networks.join(', ')}`}
          </p>

          <section>
            <h2>Alertes</h2>
            {alerts.data && alerts.data.length > 0 && <AlertList alerts={alerts.data} />}
            {alerts.data?.length === 0 && !alerts.error && <p>Aucune alerte active.</p>}
            <ReadState name="Alertes" resource={alerts} />
          </section>

          <section>
            <h2>Services</h2>
            <div role="status" ref={report} tabIndex={-1}>
              {busy !== null && <p>Action en cours sur {busy}…</p>}
              {outcome && <p className={outcome.failed ? 'failed' : ''}>{outcome.text}</p>}
            </div>
            <ServiceTable rows={serviceRows(project.data, metrics.data)} busy={busy} onAction={request} />
            <ReadState name="Mesures" resource={metrics} />
          </section>
        </>
      )}

      {asked && (
        <ConfirmDialog
          title={`${ACTION_LABEL[asked.action]} ${asked.service} ?`}
          detail={
            asked.action === 'stop'
              ? 'Le service sera coupé jusqu’à ce que tu le redémarres.'
              : 'Le service sera coupé pendant le redémarrage.'
          }
          confirmLabel={ACTION_LABEL[asked.action]}
          onConfirm={() => void perform(asked)}
          onCancel={() => setAsked(null)}
        />
      )}
    </>
  )
}
