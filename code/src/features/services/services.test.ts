import { describe, expect, it } from 'vitest'
import type { ProjectModel, ServiceMetrics } from '@/types/api'
import { actionsFor, describeStatus, interrupts, serviceRows } from './services'

const PROJECT = {
  services: [{ name: 'web' }, { name: 'db' }],
} as ProjectModel
const entry = (service: string, container_id: string, status: string) =>
  ({ service, container_id, status }) as ServiceMetrics

describe('serviceRows', () => {
  it('keeps services without container and containers outside the file', () => {
    const rows = serviceRows(PROJECT, [entry('web', 'a', 'running'), entry('old', 'b', 'exited')])
    expect(rows.map((row) => [row.name, describeStatus(row).label])).toEqual([
      ['web', 'En marche'],
      ['db', 'Aucun conteneur'],
      ['old', 'Arrêté'],
    ])
    expect(rows.map(actionsFor)).toEqual([['restart', 'stop'], [], []])
  })

  it('says the state is unknown when the metrics were not read', () => {
    const rows = serviceRows(PROJECT, undefined)
    expect(rows.map((row) => describeStatus(row).label)).toEqual(['État inconnu', 'État inconnu'])
    expect(rows.flatMap(actionsFor)).toEqual([])
  })

  it('offers no action on a replicated service', () => {
    const rows = serviceRows(PROJECT, [entry('web', 'a', 'running'), entry('web', 'b', 'exited')])
    expect(rows).toHaveLength(3)
    expect(rows.flatMap(actionsFor)).toEqual([])
  })

  it('offers only what the state allows, and confirms interruptions', () => {
    const of = (status: string) => actionsFor(serviceRows(PROJECT, [entry('web', 'a', status)])[0])
    expect(of('exited')).toEqual(['start'])
    expect(of('paused')).toEqual(['unpause'])
    expect(of('restarting')).toEqual([])
    expect((['start', 'stop', 'restart', 'unpause'] as const).filter(interrupts)).toEqual(['stop', 'restart'])
  })
})
