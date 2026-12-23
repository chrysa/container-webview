import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { DashboardPage } from '@/pages/DashboardPage'
import { ProjectDetailPage } from '@/pages/ProjectDetailPage'
import type { Alert, ProjectModel, ServiceMetrics } from '@/types/api'
import { err, ok } from '@/utils/result'
import type { Result } from '@/utils/result'

const PROJECT: ProjectModel = {
  id: 'demo',
  name: 'demo',
  path: '/projects/demo',
  compose_file: 'docker-compose.yml',
  services: [],
  networks: [],
}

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

const DOCKER_DOWN = err<never>(new Error('Docker is unavailable'))

function renderAt(path: string, metrics?: Result<ServiceMetrics[]>, alerts?: Result<Alert[]>): string {
  const client = new QueryClient()
  client.setQueryData(['projects'], ok([PROJECT]))
  client.setQueryData(['projects', 'demo'], ok(PROJECT))
  client.setQueryData(['metrics', 'demo'], metrics)
  client.setQueryData(['alerts', 'demo'], alerts)
  client.setQueryData(['alerts'], alerts)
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
  it('annonce une indisponibilité quand Docker est injoignable', () => {
    const html = renderAt('/projects/demo', DOCKER_DOWN, DOCKER_DOWN)
    expect(html).toContain('Alertes indisponibles')
    expect(html).toContain('Métriques indisponibles')
    expect(html).not.toContain('Aucune alerte active')
    expect(html).not.toContain('Aucune métrique disponible')
  })

  it("n'annonce pas « aucune alerte » avant la première réponse", () => {
    const html = renderAt('/projects/demo')
    expect(html).not.toContain('Aucune alerte active')
    expect(html).not.toContain('indisponibles')
  })

  it('affiche « — » pour une mesure inconnue et 0 pour un zéro mesuré', () => {
    const unknown: ServiceMetrics = { ...METRICS, cpu_percent: null, mem_usage_mb: null, mem_percent: null, net_rx_mb: null, net_tx_mb: null }
    const unknownHtml = renderAt('/projects/demo', ok([unknown]), ok([]))
    expect(unknownHtml.match(/<td>—<\/td>/g)).toHaveLength(5)
    expect(unknownHtml).not.toContain('0.0 %')
    expect(unknownHtml).toContain('Aucune alerte active')
    expect(renderAt('/projects/demo', ok([METRICS]), ok([]))).toContain('<td>0.0 %</td>')
  })
})

describe('DashboardPage', () => {
  it('signale les alertes indisponibles et reste muet sans alerte', () => {
    expect(renderAt('/', undefined, DOCKER_DOWN)).toContain('Alertes indisponibles')
    expect(renderAt('/', undefined, ok([]))).not.toContain('Alertes')
  })
})
