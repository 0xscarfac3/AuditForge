import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '@/utils/errors'

interface AsyncDataState<T> {
  data: T | null
  loading: boolean
  error: string | null
  reload: () => void
}

export function useAsyncData<T>(
  loader: () => Promise<T>,
  dependencies: readonly unknown[] = [],
): AsyncDataState<T> {
  const loaderRef = useRef(loader)
  loaderRef.current = loader
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [requestVersion, setRequestVersion] = useState(0)

  const reload = useCallback(() => {
    setRequestVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    loaderRef
      .current()
      .then((result) => {
        if (cancelled) return
        setData(result)
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        setData(null)
        setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
    // Dependencies are intentionally supplied by the caller because each page
    // passes a different data-loading query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, requestVersion])

  return { data, loading, error, reload }
}
