import { useEffect, useState } from 'react'
import type { BibleSource } from '../bible/lookupVerse'
import { loadVersion } from '../bible/versions'

/**
 * Loads a Bible version and calls `onLoad` when it is ready. `onLoad` must be stable.
 * `source` is null while loading, and also after a failure.
 */
export function useVersion(
  initial: string,
  onLoad: (version: string, source: BibleSource) => void
) {
  // A new object each time, so picking the same version again retries it.
  const [request, setRequest] = useState({ version: initial })
  const [result, setResult] = useState<{ request: object; source: BibleSource | null } | null>(null)

  useEffect(() => {
    let stale = false
    loadVersion(request.version).then(
      (source) => {
        if (stale) return
        setResult({ request, source })
        onLoad(request.version, source)
      },
      () => {
        if (!stale) setResult({ request, source: null })
      }
    )
    return () => {
      stale = true
    }
  }, [request, onLoad])

  const done = result?.request === request
  return {
    version: request.version,
    source: done ? result.source : null,
    failed: done && !result.source,
    pick: (version: string) => setRequest({ version }),
  }
}
