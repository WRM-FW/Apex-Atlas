import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchSeason, fetchTrack, type SeasonData, type SeasonYear, type TrackData } from './data'

type State<T> = {
  data: T | null
  error: Error | null
  pending: boolean
  /** FT-09: true when a refresh failed and the page is showing the
      previous (cached-in-memory) data — pages surface a stale banner. */
  stale: boolean
  /** FT-08: re-run the fetch (used by error/stale retry buttons). */
  reload: () => void
}

/**
 * Fetch with stale-while-revalidate semantics: when the key changes (e.g.
 * the season), the previous data stays on screen until the new data
 * arrives — the page never blanks back to a full-screen spinner, and the
 * page component (with its local UI state) is never unmounted mid-switch.
 * The full-screen Loading state only appears when there is no data yet.
 * If a refresh fails while old data is on screen, the old data stays and
 * `stale` is set so the page can say so (FT-09) instead of failing silently.
 */
function useFetch<T>(key: string, fn: () => Promise<T>): State<T> {
  const [state, setState] = useState<Omit<State<T>, 'reload'>>({
    data: null,
    error: null,
    pending: true,
    stale: false,
  })
  const [nonce, setNonce] = useState(0)
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => {
    let alive = true
    setState((s) => ({ data: s.data, error: null, pending: true, stale: s.stale }))
    fnRef.current().then(
      (data) => {
        if (alive) setState({ data, error: null, pending: false, stale: false })
      },
      (error: Error) => {
        if (alive) {
          setState((s) =>
            s.data
              ? { data: s.data, error: null, pending: false, stale: true }
              : { data: null, error, pending: false, stale: false },
          )
        }
      },
    )
    return () => {
      alive = false
    }
  }, [key, nonce])
  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { ...state, reload }
}

export function useSeason(year: SeasonYear): State<SeasonData> {
  return useFetch<SeasonData>('season:' + year, () => fetchSeason(year))
}

export function useTrack(id: string): State<TrackData> {
  return useFetch<TrackData>('track:' + id, () => fetchTrack(id))
}
