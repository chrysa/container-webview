import { useEffect, useState } from 'react'
import { explainError } from '@/api/http/ApiError'
import type { Resource } from '@/hooks/useResource'

export function Loading({ what }: { readonly what: string }) {
  return (
    <p className="muted" role="status">
      Lecture {what}…
    </p>
  )
}

function age(milliseconds: number): string {
  const seconds = Math.max(0, Math.round(milliseconds / 1000))
  return seconds < 90 ? `${seconds} s` : `${Math.round(seconds / 60)} min`
}

/** Age of the last successful read. */
function Age({ since }: { readonly since: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5_000)
    return () => clearInterval(timer)
  }, [])
  return <>il y a {age(now - since)}</>
}

/**
 * Read state of a resource: the failure with a retry button, or the age of the values.
 * `name` starts a sentence and is a plural noun: « Alertes », « Mesures ».
 */
export function ReadState<T>({ name, resource }: { readonly name: string; readonly resource: Resource<T> }) {
  const known = resource.data !== undefined
  if (resource.error) {
    return (
      <div className="notice notice-warning" role="alert">
        <p>
          <strong>{name} indisponibles.</strong> {explainError(resource.error)}
          {known && (
            <>
              {' '}
              Les valeurs affichées datent d’<Age since={resource.dataUpdatedAt} />.
            </>
          )}
        </p>
        <button type="button" className="button" disabled={resource.isFetching} onClick={() => void resource.refetch()}>
          Réessayer
        </button>
      </div>
    )
  }
  if (!known) return <Loading what={`en cours : ${name.toLowerCase()}`} />
  return (
    <p className="muted small">
      {name} : lecture <Age since={resource.dataUpdatedAt} />
    </p>
  )
}
