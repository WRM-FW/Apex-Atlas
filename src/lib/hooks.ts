import { useEffect, useRef, useState } from 'react'
import { fetchSeason, fetchTrack, type SeasonData, type SeasonYear, type TrackData } from './data'

type State<T> = { data: T | null; error: Error | null; pending: boolean }

/**
 * Fetch with stale-while-revalidate semantics: when the key changes (e.g.
 * the season), the previous data stays on screen until the new data
 * arrives — the page never blanks back to a full-screen spinner, and the
 * page component (with its local UI state) is never unmounted mid-switch.
 * The full-screen Loading state only appears when there is no data yet.
 */
function useFetch<T>(key: string, fn: () => Promise<T>): State<T> {
  const [state, setState] = useState<State<T>>({ data: null, error: null, pending: true })
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => {
    let alive = true
    setState((s) => ({ data: s.data, error: null, pending: true }))
    fnRef.current().then(
      (data) => {
        if (alive) setState({ data, error: null, pending: false })
      },
      (error: Error) => {
        // With previous data on screen, a failed refresh keeps the old
        // content instead of replacing the page with an error.
        if (alive) setState((s) => (s.data ? { data: s.data, error: null, pending: false } : { data: null, error, pending: false }))
      },
    )
    return () => {
      alive = false
    }
  }, [key])
  return state
}

export function useSeason(year: SeasonYear): State<SeasonData> {
  return useFetch<SeasonData>('season:' + year, () => fetchSeason(year))
}

export function useTrack(id: string): State<TrackData> {
  return useFetch<TrackData>('track:' + id, () => fetchTrack(id))
}
