import { useQuery } from '@tanstack/react-query'
import type { Result } from '@/utils/result'

/**
 * Reads a resource. A failure is thrown: the last value read stays available with its date,
 * and the failure is visible. A failure must never look like an empty list.
 */
export function useResource<T>(key: readonly string[], load: () => Promise<Result<T>>, refetchInterval?: number) {
  return useQuery({
    queryKey: key,
    queryFn: async () => {
      const result = await load()
      if (!result.ok) throw result.error
      return result.data
    },
    refetchInterval: refetchInterval ?? false,
  })
}

export type Resource<T> = Pick<
  ReturnType<typeof useResource<T>>,
  'data' | 'error' | 'dataUpdatedAt' | 'isFetching' | 'refetch'
>
