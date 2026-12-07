import { useEffect, useMemo, useState } from 'react'
import { LoadError, Loading, StaleBanner } from '@/components/common'
import { GlassButton, GlassCard } from '@/components/ui/glass'
import type { SeasonYear } from '@/lib/data'
import { useSeason } from '@/lib/hooks'

export function GuidePage({ year }: { year: SeasonYear }) {
  const { data: S, error, stale, reload } = useSeason(year)
  const [open, setOpen] = useState(0)
  const [cat, setCat] = useState('全部')

  useEffect(() => {
    document.title = '新手指南 · ApexAtlas'
  }, [])

  const cats = useMemo(() => {
    if (!S) return ['全部']
    return ['全部', ...S.glossary.map((g) => g.cat).filter((v, i, a) => a.indexOf(v) === i)]
  }, [S])

  if (error) return <LoadError error={error} onRetry={reload} />
  if (!S) return <Loading />

  const rows = S.glossary.filter((g) => cat === '全部' || g.cat === cat)

  return (
    <>
      {stale && <StaleBanner onRetry={reload} />}
      <div className="hero fade" style={{ paddingBottom: 6 }}>
        <span className="eyebrow">Beginner guide · {S.season.year}</span>
        <h1>三分钟搞懂 {S.season.year} 的规则</h1>
        <p className="lede" style={{ marginTop: 14 }}>
          {S.season.year} 赛季的规则要点。下面这些条目解释了你在本赛季转播里会反复听到的名词，也解释了为什么每条赛道的取舍变得不一样。
        </p>
      </div>

      <section style={{ marginTop: 26 }}>
        {S.rules.map((r, i) => (
          <GlassCard material="tinted" className="acc" key={r.id} data-open={open === i}>
            <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="t">{r.title}</span>
              <span className="s">{r.short}</span>
              <span className="caret">›</span>
            </button>
            <div className="body">
              <p>{r.body}</p>
            </div>
          </GlassCard>
        ))}
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">How to read</span>
            <h2>怎么看一张赛道地图</h2>
          </div>
        </div>
        <GlassCard material="tinted" className="tbl-glass">
          <div className="tbl-scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 180 }}>图上元素</th>
                  <th>含义与用途</th>
                </tr>
              </thead>
              <tbody>
                {S.map_legend.map((x) => (
                  <tr key={x.item}>
                    <td>
                      <b>{x.item}</b>
                    </td>
                    <td>{x.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">What to watch</span>
            <h2>{S.season.year} 观赛三个着力点</h2>
          </div>
        </div>
        <div className="sectors">
          {S.watch_tips.map((x, i) => (
            <GlassCard material="tinted" className="sector" key={x.title} style={{ ['--sc' as string]: 'var(--s' + ((i % 3) + 1) + ')' } as React.CSSProperties}>
              <span className="sector-bar" aria-hidden="true"></span>
              <h3>{x.title}</h3>
              <div className="rng">Tip {i + 1}</div>
              <p>{x.text}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      <section>
        <div className="sec-head">
          <div>
            <span className="eyebrow">Glossary</span>
            <h2>术语速查</h2>
          </div>
        </div>
        <div className="filters">
          {cats.map((c) => (
            <GlassButton
              key={c}
              material="tinted"
              size="sm"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              className={cat === c ? 'bg-[#c20e63] font-semibold text-white' : 'bg-[rgba(247,244,241,0.07)] text-[rgba(247,244,241,0.78)]'}
            >
              {c}
            </GlassButton>
          ))}
        </div>
        <GlassCard material="tinted" className="tbl-glass">
          <div className="tbl-scroll">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 150 }}>术语</th>
                  <th style={{ width: 190 }}>英文</th>
                  <th>含义</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((g) => (
                  <tr key={g.term + g.en}>
                    <td>
                      <b>{g.term}</b>
                    </td>
                    <td style={{ color: 'var(--muted)' }}>{g.en}</td>
                    <td>{g.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </section>
    </>
  )
}
