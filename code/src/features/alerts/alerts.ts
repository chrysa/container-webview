import type { Alert } from '@/types/api'

export type Level = Alert['level']

export const LEVEL_LABEL: Record<Level, string> = { critical: 'Critique', warning: 'À surveiller', info: 'Information' }

const RANK: Record<Level, number> = { critical: 3, warning: 2, info: 1 }

export function rankOf(alerts: readonly Alert[]): number {
  return Math.max(0, ...alerts.map((alert) => RANK[alert.level] ?? 0))
}

export function worstLevel(alerts: readonly Alert[]): Level | null {
  return bySeverity(alerts)[0]?.level ?? null
}

export function bySeverity(alerts: readonly Alert[]): Alert[] {
  return [...alerts].sort((a, b) => RANK[b.level] - RANK[a.level] || a.service.localeCompare(b.service))
}

/** The API writes its messages in English; the end of the id tells which alert it is. */
export function describeAlert(alert: Alert): string {
  if (alert.id.endsWith('-exited')) {
    const code = /exit code (-?\d+)/.exec(alert.message)?.[1]
    return code === '0' ? 'Arrêté normalement' : `Arrêté avec une erreur${code ? ` (code ${code})` : ''}`
  }
  if (alert.id.endsWith('-restart')) return 'Redémarre en boucle ou vient de redémarrer'
  if (alert.id.endsWith('-health')) return 'Contrôle de santé en échec'
  if (alert.id.endsWith('-starting')) return 'Contrôle de santé en attente'
  return alert.message
}
