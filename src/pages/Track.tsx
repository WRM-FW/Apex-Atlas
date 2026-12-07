import { useEffect, useMemo, useRef, useState } from 'react'
import { ArchChip, LoadError, Loading, Pips, StaleBanner } from '@/components/common'
import { GlassButton, GlassCard } from '@/components/ui/glass'
import { TrackMap, type Selection } from '@/components/TrackMap'
import {
  fetchSeason,
  fetchTrack,
  raceDistanceKm,
  resolveTrack,
  type ResolvedTrack,
  type SeasonData,
  type SeasonYear,
  type Sector,
} from '@/lib/data'

export function TrackPage({
  id,
  focus,
  year,
  routeFor,
  onYearResolved,
}: {
  id: string
  focus: string | null
  year: SeasonYear
  routeFor: (p: string) => string
  onYearResolved: (y: SeasonYear) => void
}) {
  const [state, setState] = useState<{ t: ResolvedTrack; S: SeasonData } | null>(null)
  const [error, setError] = useState<Error | null>(null)
  // FT-09: a failed refresh with a previous track on screen marks the
  // page stale instead of failing silently.
  const [stale, setStale] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const stateRef = useRef<typeof state>(null)
  stateRef.current = state

  useEffect(() => {
    let alive = true
    // Keep the previous track on screen while the next one loads (season
    // switch / prev-next navigation): no full-screen spinner, no remount
    // flash. Loading only shows when there is nothing to display yet.
    setError(null)
    ;(async () => {
      const raw = await fetchTrack(id)
      let S = await fetchSeason(year)
      if (!S.tracks.some((x) => x.id === id)) {
        const other = (year === 2027 ? 2026 : 2027) as SeasonYear
        const S2 = await fetchSeason(other)
        if (S2.tracks.some((x) => x.id === id)) {
          S = S2
          onYearResolved(other)
        }
      }
      const entry = S.tracks.find((x) => x.id === id)
      return { t: resolveTrack(raw, entry), S }
    })().then(
      (r) => {
        if (alive) {
          setState(r)
          setStale(false)
        }
      },
      (e: Error) => {
        if (!alive) return
        // With a previous track on screen, keep it and flag staleness.
        if (stateRef.current) setStale(true)
        else setError(e)
      },
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, year, attempt])

  useEffect(() => {
    if (state) document.title = state.t.circuit_zh + ' · ApexAtlas'
  }, [state])

  if (error && !state) return <LoadError error={error} onRetry={() => setAttempt((a) => a + 1)} />
  if (!state) return <Loading />
  // Keyed by track id: a different track mounts a fresh body (its corner
  // selection state starts clean) at the moment its data arrives, while a
  // season-only change keeps the same body — and its selection — mounted.
  return (
    <>
      {stale && <StaleBanner onRetry={() => setAttempt((a) => a + 1)} />}
      <TrackBody key={state.t.id} t={state.t} S={state.S} focus={focus} routeFor={routeFor} />
    </>
  )
}

const LEGEND_MARKS: Record<string, React.ReactNode> = {
  '赛段配色（中线）': (
    <span style={{ display: 'block', height: 4, borderRadius: 2, background: 'linear-gradient(90deg,var(--s1) 0 33%,var(--s2) 0 66%,var(--s3) 0)' }}></span>
  ),
  '圆圈里的数字': (
    <span style={{ display: 'inline-block', width: 16, height: 16, borderRadius: '50%', border: '1.5px solid #0d0d14', background: '#f7f4f1' }}></span>
  ),
  '红色虚线段': <span style={{ display: 'block', height: 0, borderTop: '3px dashed var(--straight)' }}></span>,
  '绿色圆点（两点一组）': (
    <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: 'var(--overtake)' }}></span>
  ),
  '黄色圆点 + SPEED TRAP': (
    <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: 'var(--s2)' }}></span>
  ),
  '黑白方格': (
    <span style={{ display: 'block', height: 12, background: 'repeating-conic-gradient(#0d0d14 0 25%,#f7f4f1 0 50%) 0 0/6px 6px' }}></span>
  ),
}

function rngLabel(s: Sector): string {
  const extra = s.corners.filter((c) => !/^\d+$/.test(c))
  return 'T' + s.rng[0] + ' — T' + s.rng[1] + (extra.length ? '（含 ' + extra.join('、') + '）' : '') + ' · 共 ' + s.corners.length + ' 个弯角'
}

function TrackBody({
  t,
  S,
  focus,
  routeFor,
}: {
  t: ResolvedTrack
  S: SeasonData
  focus: string | null
  routeFor: (p: string) => string
}) {
  // FT-18: prev/next navigation skips cancelled rounds (a cancelled race
  // is kept as a track entry, not as a stop in the season sequence). When
  // the current page IS a cancelled round, fall back to the full list so
  // its own pager still works.
  const activeList = S.tracks.filter((x) => x.status !== 'cancelled')
  const list = activeList.some((x) => x.id === t.id) ? activeList : S.tracks
  const idx = list.findIndex((x) => x.id === t.id)
  const prev = idx > 0 ? list[idx - 1] : null
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null

  const [sel, setSel] = useState<Selection>({ g: null, n: null })
  const [sector, setSector] = useState('')
  const [legendOpen, setLegendOpen] = useState(false)
  const clistRef = useRef<HTMLDivElement>(null)
  const mapCardRef = useRef<HTMLDivElement>(null)

  const byCode = useMemo(() => {
    const mm: Record<string, ResolvedTrack['hotspots'][number]> = {}
    t.hotspots.forEach((h) => {
      mm[h.n] = h
    })
    return mm
  }, [t])

  function pick(g: number | null, n: string) {
    setSel({ g, n })
  }

  function jumpGroup(gi: number) {
    const g = t.corner_groups[gi]
    if (!g) return
    pick(gi, g.codes[0])
    clistRef.current?.querySelector('[data-g="' + gi + '"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  /* deep link: #/track/<id>/<corner> selects the matching group on arrival */
  useEffect(() => {
    if (!focus) return
    const gi = t.corner_groups.findIndex((g) => g.cs.replace(/^T/, '') === focus || g.codes.includes(focus))
    if (gi >= 0) setSel({ g: gi, n: focus })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, t.id])

  /* keyboard: arrows step through corners */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (target.matches('input, select, textarea')) return
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const dir = e.key === 'ArrowRight' ? 1 : -1
      const order = t.hotspots.map((h) => h.n)
      if (order.length === 0) return // FT-13: no hotspots — nothing to step through
      setSel((cur) => {
        const i = cur.n == null ? -1 : order.indexOf(cur.n)
        const ni = (i + dir + order.length) % order.length
        const h = t.hotspots[ni]
        requestAnimationFrame(() => {
          ;(document.querySelector('.hs[data-n="' + h.n + '"]') as HTMLElement | null)?.focus()
        })
        return { g: h.group, n: h.n }
      })
      e.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [t])

  const m = t.metrics ?? {
    throttle_pct: 0,
    downforce: ['待确认', 0] as [string, number],
    braking: ['待确认', 0] as [string, number],
    tyre_wear: ['待确认', 0] as [string, number],
  }
  const threshold = raceDistanceKm(S, t.id)
  const lr =
    t.corners.left == null
      ? '地图按 ' + t.corners.total + ' 个编号弯绘制（官方未公布左右分配）'
      : t.corners.left + ' 左 / ' + t.corners.right + ' 右'

  return (
    <>
      <a className="crumb" href={routeFor('/')}>
        ← {S.season.year} 赛历总览
      </a>
      <div className="td-head fade">
        <div className="td-title">
          <span className="td-flag">{t.flag}</span>
          <div>
            <span className="eyebrow">
              {t.status === 'cancelled'
                ? '已取消分站 · 原定列入本赛季赛历'
                : t.status === 'subject-to-homologation'
                  ? '已列入赛历 · 待 FIA 赛道认证确认'
                  : t.status === 'relocated'
                    ? '异地承办站 · 本站承办其他大奖赛'
                    : t.round === '—'
                      ? '赛道条目'
                      : 'Round ' + t.round.replace('R', '')}{' '}
              · {t.kindDisplay}
            </span>
            <h1>{t.name_zh}</h1>
          </div>
        </div>
        <div className="td-names">
          {t.circuit_zh} · {t.circuit_en} · {t.country}
          {t.city}
        </div>
        <div className="td-chips">
          <span className="chip round">{t.dates}</span>
          <span className="chip">{t.length_km.toFixed(3)} km</span>
          <span className="chip">{t.laps} 圈</span>
          <span className="chip">{t.corners.total} 个弯角</span>
          {t.sprint && <span className="chip solid sprint">冲刺赛</span>}
          <ArchChip id={t.archetype} />
        </div>
        <p className="td-intro">{t.intro}</p>
      </div>

      <section style={{ marginTop: 26 }}>
        <div className="td-main">
          <div>
            <div className="map-card" ref={mapCardRef}>
              <TrackMap track={t} sel={sel} sector={sector} onPick={pick} />
              <div className="map-tools">
                <GlassButton
                  material="tinted"
                  size="sm"
                  aria-pressed={sector === ''}
                  onClick={() => setSector('')}
                  className={sector === '' ? 'bg-[#c20e63] font-semibold text-white' : 'bg-[rgba(13,13,20,0.05)] text-[rgba(13,13,20,0.78)]'}
                >
                  全部赛段
                </GlassButton>
                {['S1', 'S2', 'S3'].map((s, i) => (
                  <GlassButton
                    key={s}
                    material="tinted"
                    size="sm"
                    aria-pressed={sector === s}
                    onClick={() => setSector(s)}
                    className={sector === s ? 'bg-[#c20e63] font-semibold text-white' : 'bg-[rgba(13,13,20,0.05)] text-[rgba(13,13,20,0.78)]'}
                  >
                    <span className="dot" style={{ background: 'var(--s' + (i + 1) + ')', display: 'inline-block' }}></span> Sector {i + 1}
                  </GlassButton>
                ))}
                <GlassButton
                  material="tinted"
                  size="sm"
                  aria-expanded={legendOpen}
                  onClick={() => setLegendOpen((o) => !o)}
                  className="legend-toggle bg-[rgba(13,13,20,0.09)] font-semibold text-[rgba(13,13,20,0.88)]"
                >
                  图例
                </GlassButton>
              </div>
              {legendOpen && (
                <ul className="legend">
                  {S.map_legend.map((x) => (
                    <li key={x.item}>
                      <span className="k">{LEGEND_MARKS[x.item] ?? ''}</span>
                      <span>
                        <b>{x.item}</b> — {x.text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="panel-hint" style={{ border: 0, paddingTop: 8 }}>
              点击地图上的弯角气泡查看解析；键盘可用 ← → 逐个弯角浏览。
            </p>
          </div>
          <GlassCard material="tinted" className="panel" role="complementary" aria-live="polite">
            <PanelContent t={t} sel={sel} byCode={byCode} onJump={jumpGroup} />
          </GlassCard>
        </div>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">Data</span>
            <h2>赛道规格与负荷</h2>
          </div>
        </div>
        {t.status === 'cancelled' && (
          <GlassCard material="tinted" className="note" style={{ marginBottom: 14 }}>
            本站原定列入 {S.season.year} 赛历，后被取消且未举行；以下为这条赛道本身的规格数据，不对应本赛季的比赛周末。
          </GlassCard>
        )}
        {t.status === 'subject-to-homologation' && (
          <GlassCard material="tinted" className="note" style={{ marginBottom: 14 }}>
            本站已列入 {S.season.year} 赛历，但赛道须通过 FIA 认证后方可正式生效；以下数据按已公布的赛道布局整理，认证结果以 FIA 后续公告为准。
          </GlassCard>
        )}
        {t.status === 'relocated' && (
          <GlassCard material="tinted" className="note" style={{ marginBottom: 14 }}>
            本站为异地承办站：{S.season.year} 年巴林大奖赛改由马来西亚雪邦赛道承办（本站条目即按该站呈现）；以下为雪邦赛道本身的规格数据。
          </GlassCard>
        )}
        {!t.metrics && (
          <GlassCard material="tinted" className="note" style={{ marginBottom: 14 }}>
            本站四项负荷评级尚无可靠来源，暂缺不填，待确认后补充。
          </GlassCard>
        )}
        <div className="spec-grid">
          <GlassCard material="tinted" className="spec">
            <div className="lab">单圈长度</div>
            <div className="val">
              {t.length_km.toFixed(3)} <small>km</small>
            </div>
            <div className="sub">{t.laps} 圈</div>
          </GlassCard>
          <GlassCard material="tinted" className="spec">
            <div className="lab">弯角数量</div>
            <div className="val">
              {t.corners.total} <small>个</small>
            </div>
            <div className="sub">{lr}</div>
          </GlassCard>
          {t.record ? (
            <GlassCard material="tinted" className="spec">
              <div className="lab">圈速纪录</div>
              <div className="val">{t.record.time}</div>
              <div className="sub">
                {t.record.driver} · {t.record.year}
              </div>
            </GlassCard>
          ) : (
            <GlassCard material="tinted" className="spec">
              <div className="lab">圈速纪录</div>
              <div className="val">
                <small>指南未收录</small>
              </div>
              <div className="sub">本站无官方数据章节</div>
            </GlassCard>
          )}
          <GlassCard material="tinted" className="spec">
            <div className="lab">正赛距离口径</div>
            <div className="val">
              ≥ {threshold} <small>km</small>
            </div>
            <div className="sub">计划 {t.laps} 圈 · 跑完超过该距离的最少完整圈数（不是长度×圈数的乘积）</div>
          </GlassCard>
        </div>
        <div className="meters" style={{ marginTop: 16 }}>
          <Meter title="全油门比例" barCls="s3" pct={m.throttle_pct} label={<span>踩满油门的时间占比</span>} value={<b>{m.throttle_pct}%</b>} />
          <Meter title="下压力设定" barCls="s1" pct={m.downforce[1] * 20} label={<span>{m.downforce[0]}</span>} value={<Pips n={m.downforce[1]} />} />
          <Meter title="制动负荷" barCls="acc" pct={m.braking[1] * 20} label={<span>{m.braking[0]}</span>} value={<Pips n={m.braking[1]} />} />
          <Meter title="轮胎磨损" barCls="s2" pct={m.tyre_wear[1] * 20} label={<span>{m.tyre_wear[0]}</span>} value={<Pips n={m.tyre_wear[1]} />} />
        </div>
        {/* D-03: the ratings are editorial, not official — say so where
            the numbers are read, not only on the data page. */}
        <p className="spec-note">
          注：四项负荷评级为本站编辑评级，非 F1/FIA 官方数值；圈数为按正赛距离规则派生的计划圈数。口径详见「数据说明」页。
        </p>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">Sectors</span>
            <h2>三大赛段拆解</h2>
          </div>
        </div>
        <div className="sectors">
          {t.sectors.map((s, i) => (
            <GlassCard material="tinted" className="sector" key={s.id} style={{ ['--sc' as string]: 'var(--s' + (i + 1) + ')' } as React.CSSProperties}>
              <span className="sector-bar" aria-hidden="true"></span>
              <h3>
                Sector {i + 1} · {s.title}
              </h3>
              <div className="rng">{rngLabel(s)}</div>
              <p>{s.text}</p>
              <div style={{ marginTop: 12 }}>
                <GlassButton
                  material="tinted"
                  size="sm"
                  className="bg-[rgba(247,244,241,0.07)] text-[rgba(247,244,241,0.85)]"
                  onClick={() => {
                    setSector(s.id)
                    mapCardRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                  }}
                >
                  在地图上高亮
                </GlassButton>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">Corners</span>
            <h2>弯角解析</h2>
          </div>
          <span className="chip">{t.corner_groups.length} 组</span>
        </div>
        <div className="clist" ref={clistRef}>
          {t.corner_groups.map((g, i) => (
            <GlassCard
              key={i}
              material="tinted"
              className={'crow' + (sel.g === i ? ' on' : '')}
              data-g={i}
              role="button"
              tabIndex={0}
              aria-pressed={sel.g === i}
              onClick={() => jumpGroup(i)}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  jumpGroup(i)
                }
              }}
            >
              <span className="code">
                {g.cs}
                <i>{g.sector || ''}</i>
              </span>
              <span>
                <h4>{g.name}</h4>
                <p>{g.text}</p>
              </span>
            </GlassCard>
          ))}
        </div>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">{S.season.year}</span>
            <h2>本赛季的调校与看点</h2>
          </div>
        </div>
        <div className="cols-2">
          <GlassCard material="tinted" className="note">
            <b>关键调校</b>
            {/* D-10: the setup copy is written against the 2026 rules;
                label its context instead of presenting it as current. */}
            {Number(S.season.year) === 2027 ? (
              <>
                <br />
                {'2027 调校分析待确认：本站暂无 2027 赛季专属的调校资料，不沿用 2026 赛季内容冒充本赛季分析，待可靠来源确认后补充。'}
              </>
            ) : (
              <>
                <span className="note-sub">（调校结论对应 2026 赛季规则）</span>
                <br />
                {t.setup_2026}
              </>
            )}
          </GlassCard>
          <GlassCard material="tinted" className="note green">
            <b>新手看点</b>
            <br />
            {t.watch}
          </GlassCard>
        </div>
      </section>

      <div className="pager">
        {prev ? (
          <a href={routeFor('/track/' + prev.id)}>
            <GlassCard material="tinted" className="pager-card">
              <span>上一站 {prev.round}</span>
              <b>{prev.circuit_zh}</b>
            </GlassCard>
          </a>
        ) : (
          <span></span>
        )}
        {next ? (
          <a className="next" href={routeFor('/track/' + next.id)}>
            <GlassCard material="tinted" className="pager-card">
              <span>下一站 {next.round}</span>
              <b>{next.circuit_zh}</b>
            </GlassCard>
          </a>
        ) : (
          <span></span>
        )}
      </div>
    </>
  )
}

function Meter({
  title,
  barCls,
  pct,
  label,
  value,
}: {
  title: string
  barCls: string
  pct: number
  label: React.ReactNode
  value: React.ReactNode
}) {
  return (
    <GlassCard material="tinted" className="meter-glass">
      <div className="lab">
        <b style={{ color: 'var(--text)' }}>{title}</b>
      </div>
      <div className={'bar ' + barCls}>
        <i style={{ width: pct + '%' }}></i>
      </div>
      <div className="lab">
        {label}
        {value}
      </div>
    </GlassCard>
  )
}

function PanelContent({
  t,
  sel,
  byCode,
  onJump,
}: {
  t: ResolvedTrack
  sel: Selection
  byCode: Record<string, ResolvedTrack['hotspots'][number]>
  onJump: (gi: number) => void
}) {
  if (sel.g == null) {
    if (sel.n != null) {
      const h = byCode[sel.n]
      if (!h) return <HintPanel t={t} />
      const sec = t.sectors.find((s) => s.id === h.sector)
      return (
        <>
          <div className="panel-kicker">弯角定位{sec ? ' · Sector ' + sec.id.slice(1) : ''}</div>
          <h3>T{sel.n} · 未单列解析的弯角</h3>
          <div className="codes">
            <span className={'chip solid ' + String(h.sector).toLowerCase()}>T{sel.n}</span>
          </div>
          <p>
            这个编号在地图上独立标注，也已为你点亮，但本站的逐弯解析以“弯角组”为单位，它没有落进任何一组的文字卡片里，所以这里只显示它的坐标与所属赛段，不额外编造技术结论。
          </p>
          {sec && (
            <p className="panel-hint">
              所在赛段：Sector {sec.id.slice(1)} · {sec.title}
              <br />
              {sec.text}
            </p>
          )}
          <p className="panel-hint">
            用键盘 ← → 可以按顺序跳过整圈 {t.hotspots.length} 个编号弯角，或在下方列表挑选有解析的 {t.corner_groups.length} 组。
          </p>
        </>
      )
    }
    return <HintPanel t={t} />
  }
  const g = t.corner_groups[sel.g]
  const sec = t.sectors.find((s) => s.id === g.sector)
  const gi = sel.g
  return (
    <>
      <div className="panel-kicker">弯角解析{sec ? ' · Sector ' + sec.id.slice(1) : ''}</div>
      <h3>{g.name}</h3>
      <div className="codes">
        {g.codes.map((c) => {
          const h = byCode[c]
          return (
            <span key={c} className={'chip solid ' + ((h && h.sector) || '').toLowerCase()}>
              T{c}
            </span>
          )
        })}
      </div>
      <p>{g.text}</p>
      {sec && (
        <p className="panel-hint">
          所在赛段：Sector {sec.id.slice(1)} · {sec.title}
          <br />
          {sec.text}
        </p>
      )}
      <div className="panel-nav">
        <GlassButton material="tinted" size="md" className="bg-[#1f1f2e] text-[#f7f4f1]" disabled={gi <= 0} onClick={() => onJump(gi - 1)}>
          ← 上一组
        </GlassButton>
        <GlassButton material="tinted" size="md" className="bg-[#1f1f2e] text-[#f7f4f1]" disabled={gi >= t.corner_groups.length - 1} onClick={() => onJump(gi + 1)}>
          下一组 →
        </GlassButton>
      </div>
    </>
  )
}

function HintPanel({ t }: { t: ResolvedTrack }) {
  return (
    <>
      <div className="panel-kicker">怎么用</div>
      <h3>点一个弯角试试</h3>
      <p>地图上的每个数字都是一个可点击的弯角。选中后会在这里显示它的位置、所属赛段和解析。</p>
      <p className="panel-hint">
        这一站共有 {t.corner_groups.length} 组弯角解析、{t.hotspots.length} 个编号弯角。
      </p>
    </>
  )
}
