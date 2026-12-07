import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { ArchChip, LoadError, Loading, StaleBanner } from '@/components/common'
import { GlassButton, GlassCard, GlassSearch } from '@/components/ui/glass'
import { ARCH, assetUrl, km, type SeasonData } from '@/lib/data'
import { useSeason } from '@/lib/hooks'
import type { SeasonYear } from '@/lib/data'

export function HomePage({
  year,
  routeFor,
  go,
}: {
  year: SeasonYear
  routeFor: (p: string) => string
  go: (hash: string) => void
}) {
  const { data: S, error, stale, reload } = useSeason(year)
  useEffect(() => {
    document.title = 'ApexAtlas · F1 赛道新手手册'
  }, [])
  if (error) return <LoadError error={error} onRetry={reload} />
  if (!S) return <Loading />
  return (
    <>
      {stale && <StaleBanner onRetry={reload} />}
      <HomeBody S={S} routeFor={routeFor} go={go} />
    </>
  )
}

function HomeBody({
  S,
  routeFor,
  go,
}: {
  S: SeasonData
  routeFor: (p: string) => string
  go: (hash: string) => void
}) {
  const ts = S.tracks
  const [f, setF] = useState('all')
  const [q, setQ] = useState('')

  // FM-01: headline statistics describe the races that actually happen —
  // cancelled rounds are filtered out BEFORE counting / taking extremes
  // (previously the longest-track stat named a cancelled round).
  const active = ts.filter((t) => t.status !== 'cancelled')
  const sprints = active.filter((t) => t.sprint).length
  const corners = ts.reduce((a, t) => a + (t.hotspots ?? t.corners_total), 0)
  const roundsN = active.length
  const longest = active.reduce((a, t) => (t.length_km > a.length_km ? t : a))
  const shortest = active.reduce((a, t) => (t.length_km < a.length_km ? t : a))

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return ts.filter((t) => {
      if (f !== 'all' && t.archetype !== f) return false
      if (!needle) return true
      return [t.name_zh, t.name_en, t.circuit_zh, t.circuit_en, t.country, t.city]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
  }, [ts, f, q])

  const searchLayers = useMemo(
    () => [
      {
        value: 'tracks',
        label: '赛道',
        icon: <Search />,
        items: ts.map((t) => ({
          value: t.id,
          label: t.circuit_zh,
          description: t.name_zh + ' · ' + t.city,
          keywords: [t.name_en, t.circuit_en, t.country, t.city],
        })),
      },
    ],
    [ts],
  )

  return (
    <>
      <div className="hero fade">
        <div className="hero-top">
          <div>
            <span className="eyebrow">FIA Formula 1 World Championship · {S.season.year}</span>
            <h1>
              用一张赛道图，<em>看懂</em>一场比赛
            </h1>
            <p className="lede" style={{ marginTop: 16 }}>
              {S.season.intro}
            </p>
            <div className="hero-stats">
              <GlassCard material="tinted" className="stat">
                <b>{roundsN}</b>
                <span>场大奖赛</span>
              </GlassCard>
              <GlassCard material="tinted" className="stat">
                <b>{sprints}</b>
                <span>含冲刺赛</span>
              </GlassCard>
              <GlassCard material="tinted" className="stat">
                <b>{corners}</b>
                <span>可点击弯角</span>
              </GlassCard>
              <GlassCard material="tinted" className="stat">
                <b>{km(longest.length_km)}</b>
                <span>最长 {longest.circuit_zh}</span>
              </GlassCard>
              <GlassCard material="tinted" className="stat">
                <b>{km(shortest.length_km)}</b>
                <span>最短 {shortest.circuit_zh}</span>
              </GlassCard>
            </div>
          </div>
          <div className="cols-2" style={{ gridTemplateColumns: '1fr' }}>
            <GlassCard material="tinted" className="note blue">
              <b>第一次看 F1？</b> 先花三分钟弄懂 {S.season.year} 年的规则要点： 主动空气动力学、动力单元配比与超车模式。
              <div style={{ marginTop: 10 }}>
                <GlassButton material="tinted" size="md" className="bg-[#e51073] text-white" asChild>
                  <a href={routeFor('/guide')}>阅读新手指南 →</a>
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        </div>
        <div className="hero-strip"></div>
      </div>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">Step 1</span>
            <h2>先看懂地图上的符号</h2>
          </div>
          <GlassButton asChild material="tinted" size="sm" className="bg-[rgba(247,244,241,0.07)] text-[rgba(247,244,241,0.85)]">
            <a href={routeFor('/guide')}>完整图例</a>
          </GlassButton>
        </div>
        <div className="cols-2">
          {S.map_legend.slice(0, 3).map((item) => (
            <GlassCard material="tinted" className="note" key={item.item}>
              <b>{item.item}</b>
              <br />
              {item.text.length > 96 ? item.text.slice(0, 96) + '…' : item.text}
            </GlassCard>
          ))}
        </div>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">Step 2</span>
            <h2>
              {S.season.year} 赛季 {S.tracks.length} 张赛道地图
            </h2>
          </div>
        </div>
        <p className="map-hint">
          {S.tracks.length} 张地图 = 本赛季 {roundsN} 站大奖赛
          {ts.some((t) => t.status === 'cancelled') ? ' + 已取消分站（已标注、作为赛道范例保留）' : ''}
          。可点击弯角共 {corners} 个
          {ts.some((t) => t.status === 'subject-to-homologation') ? '；其中土耳其站须通过 FIA 赛道认证后生效' : ''}
          {ts.some((t) => t.status === 'relocated') ? '；其中巴林大奖赛为异地承办站，改由马来西亚雪邦赛道举行' : ''}。
        </p>
        <div className="filters">
          <GlassButton
            material="tinted"
            size="sm"
            aria-pressed={f === 'all'}
            onClick={() => setF('all')}
            className={f === 'all' ? 'bg-[#c20e63] font-semibold text-white' : 'bg-[rgba(247,244,241,0.07)] text-[rgba(247,244,241,0.78)]'}
          >
            全部
          </GlassButton>
          {Object.keys(ARCH).map((k) => (
            <GlassButton
              key={k}
              material="tinted"
              size="sm"
              aria-pressed={f === k}
              onClick={() => setF(k)}
              className={f === k ? 'bg-[#c20e63] font-semibold text-white' : 'bg-[rgba(247,244,241,0.07)] text-[rgba(247,244,241,0.78)]'}
            >
              {ARCH[k].zh}
            </GlassButton>
          ))}
          <GlassSearch
            className="home-search"
            label="搜索赛道"
            placeholder="搜索赛道 / 国家 / 城市"
            layers={searchLayers}
            empty="没有匹配的赛道，换个关键词试试。"
            onQueryChange={setQ}
            onAction={(item) => go(routeFor('/track/' + item.value))}
          />
        </div>
        <div className="grid">
          {filtered.length === 0 ? (
            <p className="lede">没有匹配的赛道，换个关键词试试。</p>
          ) : (
            filtered.map((t) => (
              <a className="tcard" key={t.id} href={routeFor('/track/' + t.id)}>
                <GlassCard material="tinted" className="tcard-glass flex flex-1 flex-col rounded-[22px] bg-[#181824]">
                  <div className="tcard-map">
                    <span className="rn">{t.round}</span>
                    <img src={assetUrl(t.thumb)} alt={t.circuit_zh + '赛道缩略图'} loading="lazy" />
                  </div>
                  <div className="tcard-body">
                    <h3>
                      {t.flag} {t.name_zh.replace(/大奖赛$/, '')}
                    </h3>
                    <div className="tcard-sub">
                      {t.circuit_zh} · {t.city}
                    </div>
                    <p className="tcard-note">{t.intro_short}</p>
                    <div className="tcard-meta">
                      <ArchChip id={t.archetype} />
                      <span className="chip">{t.length_km.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')} km</span>
                      <span className="chip">{t.corners_total} 弯</span>
                      {t.sprint && <span className="chip solid sprint">冲刺赛</span>}
                    </div>
                  </div>
                </GlassCard>
              </a>
            ))
          )}
        </div>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">Step 3</span>
            <h2>四类赛道，四种看法</h2>
          </div>
        </div>
        <div className="sectors">
          {S.archetypes.map((a) => (
            <GlassCard
              material="tinted"
              className="sector"
              key={a.id}
              style={{ ['--sc' as string]: (ARCH[a.id] || {}).color } as React.CSSProperties}
            >
              <span className="sector-bar" aria-hidden="true"></span>
              <h3>{a.zh}</h3>
              <div className="rng">{a.en}</div>
              <p>{a.desc}</p>
              <div className="td-chips" style={{ marginTop: 12 }}>
                {a.tracks.map((id) => {
                  const t = ts.find((x) => x.id === id)
                  return t ? (
                    <a className="chip" key={id} href={routeFor('/track/' + id)}>
                      {t.circuit_zh}
                    </a>
                  ) : null
                })}
              </div>
            </GlassCard>
          ))}
        </div>
      </section>
    </>
  )
}
