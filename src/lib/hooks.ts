import { useEffect, useState } from 'react'
import { fetchSeason, fetchTrack, type SeasonData, type SeasonYear, type TrackData } from './data'

type State<T> = { data: T | null; error: Error | null }

function useFetch<T>(key: string, fn: () => Promise<T>): State<T> {
  const [state, setState] = useState<State<T>>({ data: null, error: null })
  useEffect(() => {
    let alive = true
    setState({ data: null, error: null })
    fn().then(
      (data) => {
        if (alive) setState({ data, error: null })
      },
      (error: Error) => {
        if (alive) setState({ data: null, error })
      },
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}

export function useSeason(year: SeasonYear): State<SeasonData> {
  return useFetch<SeasonData>('season:' + year, () => fetchSeason(year))
}

export function useTrack(id: string): State<TrackData> {
  return useFetch<TrackData>('track:' + id, () => fetchTrack(id))
}
