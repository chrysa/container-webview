import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/api/http/ApiError'
import { DashboardPage } from '@/pages/DashboardPage'
import { ProjectDetailPage } from '@/pages/ProjectDetailPage'
import type { Alert, ProjectModel, ServiceMetrics } from '@/types/api'

const service = (name: string) => ({
  name,
  image: null,
  ports: [],
  volumes: [],
  environment: {},
  networks: [],
  depends_on: [],
})
const project = (id: string): ProjectModel => ({
  id,
  name: id,
  path: `/projects/${id}`,
  compose_file: 'compose.yml',
  services: [service('web')],
  networks: [],
})
const METRICS: ServiceMetrics = {
  service: 'web',
  container_id: 'abc',
  status: 'running',
  cpu_percent: 0,
  mem_usage_mb: 0,
  mem_limit_mb: 512,
  mem_percent: 0,
  net_rx_mb: 0,
  net_tx_mb: 0,
  block_read_mb: 0,
  block_write_mb: 0,
}
const alertOf = (projectId: string, level: Alert['level']): Alert => ({
  id: `${projectId}-exited`,
  project: projectId,
  service: 'web',
  level,
  message: 'Container stopped (exit code 137)',
  timestamp: '2026-01-01T00:00:00Z',
})
const DOWN = new ApiError('Docker is unavailable', 503)

type State = Record<string, unknown>

/** Keys are query keys joined with `/`; an `Error` value is a failed read. */
async function render(path: string, state: State): Promise<string> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryOnMount: false, staleTime: Infinity } } })
  await Promise.all(
    Object.entries(state).map(([key, value]) =>
      client.prefetchQuery({
        queryKey: key.split('/'),
        queryFn: () => (value instanceof Error ? Promise.reject(value) : Promise.resolve(value)),
      }),
    ),
  )
  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ProjectDetailPage', () => {
  const base = { 'projects/demo': project('demo') }

  it('reports Docker as unavailable instead of "no alert"', async () => {
    const html = await render('/projects/demo', { ...base, 'metrics/demo': DOWN, 'alerts/demo': DOWN })
    expect(html).toContain('Alertes indisponibles')
    expect(html).toContain('Mesures indisponibles')
    expect(html).toContain('État inconnu')
    expect(html).not.toContain('Aucune alerte active')
  })

  it('does not claim "no alert" before the first response', async () => {
    const html = await render('/projects/demo', base)
    expect(html).not.toContain('Aucune alerte active')
    expect(html).not.toContain('indisponibles')
  })

  it('separates an unknown measure from a measured zero', async () => {
    const unknown = { ...METRICS, cpu_percent: null }
    const state = { ...base, 'alerts/demo': [] }
    expect(await render('/projects/demo', { ...state, 'metrics/demo': [unknown] })).not.toContain('0,0 %</td>')
    const html = await render('/projects/demo', { ...state, 'metrics/demo': [METRICS] })
    expect(html).toContain('0,0 %</td>')
    expect(html).toContain('Aucune alerte active')
  })
})

describe('DashboardPage', () => {
  it('shows a failed project read, never an empty directory', async () => {
    const html = await render('/', { projects: DOWN, alerts: [] })
    expect(html).toContain('Projets indisponibles')
    expect(html).not.toContain('Aucun projet')
  })

  it('marks every project as unknown when the alerts cannot be read', async () => {
    const html = await render('/', { projects: [project('demo')], alerts: DOWN })
    expect(html).toContain('Alertes indisponibles')
    expect(html).toContain('État inconnu')
    expect(html).not.toContain('Aucune alerte')
  })

  it('puts the most urgent project first and keeps alerts of unknown projects', async () => {
    const html = await render('/', {
      projects: [project('alpha'), project('zulu')],
      alerts: [alertOf('zulu', 'critical'), alertOf('elsewhere', 'warning')],
    })
    expect(html.indexOf('>zulu<')).toBeLessThan(html.indexOf('>alpha<'))
    expect(html).toContain('Arrêté avec une erreur (code 137)')
    expect(html).toContain('elsewhere / web')
  })

  it('filters from the address', async () => {
    const html = await render('/?q=zul', { projects: [project('alpha'), project('zulu')], alerts: [] })
    expect(html).toContain('>zulu<')
    expect(html).not.toContain('>alpha<')
  })
})
