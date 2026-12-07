import { useEffect, useMemo, useState } from 'react'
import { ArchChip, LoadError, Loading } from '@/components/common'
import { GlassButton, GlassCard, GlassSelect } from '@/components/ui/glass'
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
  ids,
  routeFor,
}: {
  year: SeasonYear
  ids: string[] | null
  routeFor: (p: string) => string
}) {
  const { data: S, error } = useSeason(year)
  useEffect(() => {
    document.title = '赛道对比 · ApexAtlas'
  }, [])
  if (error) return <LoadError error={error} />
  if (!S) return <Loading />
  return <CompareBody S={S} ids={ids} routeFor={routeFor} />
}

function CompareBody({
  S,
  ids,
  routeFor,
}: {
  S: SeasonData
  ids: string[] | null
  routeFor: (p: string) => string
}) {
  const initial = useMemo(() => {
    const chosen = (ids && ids.length ? ids : ['monza', 'monaco', 'suzuka']).slice(0, 3)
    while (chosen.length < 3) {
      const spare =
        FALLBACKS.find((x) => !chosen.includes(x)) ?? S.tracks.find((t) => !chosen.includes(t.id))?.id
      if (!spare) break
      chosen.push(spare)
    }
    return chosen
  }, [ids, S])

  const [chosen, setChosen] = useState<string[]>(initial)
  const [cols, setCols] = useState<ResolvedTrack[] | null>(null)

  useEffect(() => {
    let alive = true
    Promise.all(chosen.map((id) => fetchTrack(id))).then((list) => {
      if (!alive) return
      // A-001: compare reads the same season-resolved objects as the detail page
      setCols(list.map((raw) => resolveTrack(raw, S.tracks.find((x) => x.id === raw.id))))
    })
    return () => {
      alive = false
    }
  }, [chosen, S])

  const maxLen = Math.max(...S.tracks.map((t) => t.length_km))
  const maxCorners = Math.max(...S.tracks.map((t) => t.corners_total))
  const maxLaps = Math.max(...S.tracks.map((t) => t.laps))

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
          <GlassButton material="tinted" size="lg" className="bg-[#e51073] text-white" asChild>
            <a href={routeFor('/compare/' + chosen.join(','))}>生成可分享链接</a>
          </GlassButton>
        </div>
        <div className="cmp">
          {cols?.map((t) => (
            <CompareCol key={t.id} t={t} maxLen={maxLen} maxCorners={maxCorners} maxLaps={maxLaps} routeFor={routeFor} />
          ))}
        </div>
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
          <img src={assetUrl(t.map.thumb)} alt={t.circuit_zh} />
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
