/** `status` is 0 when no response arrived: server unreachable or too slow. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly timedOut = false,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** Tells the user what happened, without wrongly blaming their credentials or Docker. */
export function explainError(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Erreur inattendue.'
  if (error.timedOut) return 'Le serveur met trop de temps à répondre.'
  if (error.status === 0) return 'Le serveur est injoignable.'
  if (error.status === 401) return 'Ta session a expiré.'
  if (error.status === 404) return 'Introuvable sur le serveur.'
  if (error.status === 503) return 'Docker ne répond pas au serveur.'
  return `Le serveur a répondu par une erreur (${error.status}).`
}
