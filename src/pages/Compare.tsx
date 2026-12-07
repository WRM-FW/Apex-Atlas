import { useEffect, useMemo, useState } from 'react'
import { ArchChip, LoadError, Loading, StaleBanner } from '@/components/common'
import { GlassCard, GlassSelect } from '@/components/ui/glass'
import {
  assetUrl,
  fetchTrack,
  resolveTrack,
  type ResolvedTrack,
  type SeasonData,
  type SeasonYear,
} from '@/lib/data'
import { useSeason } from '@/lib/hooks'

const FALLBACKS = ['monza', 'monaco', 'suzuka', 'baku', 'silverstone']

export function ComparePage({
  year,
  routeFor,
}: {
  year: SeasonYear
  routeFor: (p: string) => string
}) {
  const { data: S, error, stale, reload } = useSeason(year)
  useEffect(() => {
    document.title = '赛道对比 · ApexAtlas'
  }, [])
  if (error) return <LoadError error={error} onRetry={reload} />
  if (!S) return <Loading />
  return (
    <>
      {stale && <StaleBanner onRetry={reload} />}
      <CompareBody S={S} routeFor={routeFor} />
    </>
  )
}

function CompareBody({
  S,
  routeFor,
}: {
  S: SeasonData
  routeFor: (p: string) => string
}) {
  const initial = useMemo(() => {
    const chosen = ['monza', 'monaco', 'suzuka'].filter((id) => S.tracks.some((t) => t.id === id))
    while (chosen.length < 3) {
      const spare =
        FALLBACKS.find((x) => !chosen.includes(x)) ?? S.tracks.find((t) => !chosen.includes(t.id))?.id
      if (!spare) break
      chosen.push(spare)
    }
    return chosen
  }, [S])

  const [chosen, setChosen] = useState<string[]>(initial)
  const [cols, setCols] = useState<ResolvedTrack[] | null>(null)
  // FT-03: a failed column fetch must surface inline with a retry, not
  // leave the compare area silently empty (unhandled rejection before).
  const [colsError, setColsError] = useState<Error | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setColsError(null)
    Promise.all(chosen.map((id) => fetchTrack(id))).then(
      (list) => {
        if (!alive) return
        // A-001: compare reads the same season-resolved objects as the detail page
        setCols(list.map((raw) => resolveTrack(raw, S.tracks.find((x) => x.id === raw.id))))
      },
      (e: Error) => {
        if (alive) setColsError(e)
      },
    )
    return () => {
      alive = false
    }
  }, [chosen, S, attempt])

  // FT-04: guard the maxima — Math.max of an empty list is -Infinity and
  // would poison every bar width with NaN.
  const safeMax = (vals: number[], fallback: number) => {
    const m = Math.max(...vals)
    return Number.isFinite(m) && m > 0 ? m : fallback
  }
  const maxLen = safeMax(S.tracks.map((t) => t.length_km), 1)
  const maxCorners = safeMax(S.tracks.map((t) => t.corners_total), 1)
  const maxLaps = safeMax(S.tracks.map((t) => t.laps), 1)

  function choose(i: number, v: string | null) {
    if (!v) return
    setChosen((cur) => {
      const next = [...cur]
      const j = next.indexOf(v)
      if (j >= 0 && j !== i) next[j] = next[i] // swap instead of duplicating
      next[i] = v
      return next
    })
  }

  const options = S.tracks.map((t) => ({ value: t.id, label: t.flag + ' ' + t.circuit_zh }))

  return (
    <>
      <div className="hero fade" style={{ paddingBottom: 0 }}>
        <span className="eyebrow">Compare</span>
        <h1>把三站放在一起看</h1>
        <p className="lede" style={{ marginTop: 12 }}>
          同一条赛道在不同规则下的取舍完全不同。选 3 站，直接比较长度、弯角数量与三项负荷，理解“为什么每站的设定不一样”。
        </p>
      </div>
      <section style={{ marginTop: 22 }}>
        <div className="picker">
          {chosen.map((sel, i) => (
            <GlassSelect
              key={i}
              label={'第 ' + (i + 1) + ' 条赛道'}
              options={options}
              value={sel}
              onValueChange={(v) => choose(i, v)}
              className="cmp-select"
            />
          ))}
        </div>
        {colsError ? (
          <div className="err fade" style={{ marginTop: 18 }}>
            <h2>对比数据加载失败</h2>
            <p>{colsError.message}</p>
            <p>
              <button
                type="button"
                className="chip solid"
                style={{ background: 'var(--s2)', cursor: 'pointer' }}
                onClick={() => setAttempt((a) => a + 1)}
              >
                重试
              </button>
            </p>
          </div>
        ) : (
          <div className="cmp">
            {cols?.map((t) => (
              <CompareCol key={t.id} t={t} maxLen={maxLen} maxCorners={maxCorners} maxLaps={maxLaps} routeFor={routeFor} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}

function CompareCol({
  t,
  maxLen,
  maxCorners,
  maxLaps,
  routeFor,
}: {
  t: ResolvedTrack
  maxLen: number
  maxCorners: number
  maxLaps: number
  routeFor: (p: string) => string
}) {
  const mt = t.metrics
  return (
    <GlassCard material="tinted" className="cmp-col rounded-[22px] bg-[#181824]">
      <div className="top">
        <a href={routeFor('/track/' + t.id)}>
          <img src={assetUrl(t.map.thumb)} alt={t.circuit_zh} loading="lazy" decoding="async" />
        </a>
      </div>
      <div className="nm">
        <h3>
          {t.flag} {t.circuit_zh}
        </h3>
        <div className="tcard-sub">
          {t.round} · {t.kindDisplay}
        </div>
      </div>
      <dl>
        <Row label="单圈长度" val={t.length_km.toFixed(3) + ' km'} w={(t.length_km / maxLen) * 100} color="var(--s3)" />
        <Row label="弯角数" val={t.corners.total + ' 个'} w={(t.corners.total / maxCorners) * 100} color="var(--s1)" />
        <Row label="比赛圈数" val={String(t.laps)} w={(t.laps / maxLaps) * 100} color="var(--s2)" />
        {mt && (
          <>
            <Row label="全油门" val={mt.throttle_pct + '%'} w={mt.throttle_pct} color="var(--s3)" />
            <Row label="下压力" val={mt.downforce[0]} w={mt.downforce[1] * 20} color="var(--s1)" />
            <Row label="制动负荷" val={mt.braking[0]} w={mt.braking[1] * 20} color="var(--straight)" />
            <Row label="轮胎磨损" val={mt.tyre_wear[0]} w={mt.tyre_wear[1] * 20} color="var(--s2)" />
          </>
        )}
        <div className="row">
          <dt>流派</dt>
          <dd style={{ textAlign: 'left' }}>
            <ArchChip id={t.archetype} />
          </dd>
        </div>
      </dl>
    </GlassCard>
  )
}

function Row({ label, val, w, color }: { label: string; val: string; w: number; color: string }) {
  return (
    <div className="row">
      <dt>{label}</dt>
      <dd>{val}</dd>
      <div style={{ gridColumn: '1 / -1' }}>
        <div className="bar">
          <i style={{ width: Math.min(100, w).toFixed(0) + '%', background: color }}></i>
        </div>
      </div>
    </div>
  )
}
