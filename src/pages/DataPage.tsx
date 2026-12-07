import { useEffect } from 'react'
import { LoadError, Loading, StaleBanner } from '@/components/common'
import { GlassCard } from '@/components/ui/glass'
import type { SeasonYear } from '@/lib/data'
import { useSeason } from '@/lib/hooks'

export function DataPage({ year }: { year: SeasonYear }) {
  const { data: S, error, stale, reload } = useSeason(year)
  useEffect(() => {
    document.title = '数据说明 · ApexAtlas'
  }, [])
  if (error) return <LoadError error={error} onRetry={reload} />
  if (!S) return <Loading />
  const d = S.data_sources
  const meta = S.season
  return (
    <>
      {stale && <StaleBanner onRetry={reload} />}
      <div className="hero fade" style={{ paddingBottom: 0 }}>
        <span className="eyebrow">Method · 更新于 {d.updated}</span>
        <h1>数据从哪里来，哪里可能有出入</h1>
      </div>
      {/* FT-20: season provenance — rendered only when the season file
          carries the fields, so a season without them hides the block. */}
      {(meta.source_url || meta.announced_date || meta.last_verified || meta.testing) && (
        <section style={{ marginTop: 22 }}>
          <div className="sec-head">
            <div>
              <h2>本赛季赛历溯源</h2>
            </div>
          </div>
          <GlassCard material="tinted" className="tbl-glass">
            <div className="tbl-scroll">
              <table className="tbl">
                <tbody>
                  {meta.source_url && (
                    <tr>
                      <td style={{ width: '38%' }}>
                        <b>官方来源</b>
                      </td>
                      <td>
                        <a href={meta.source_url} target="_blank" rel="noopener noreferrer">
                          {meta.source_url}
                        </a>
                      </td>
                    </tr>
                  )}
                  {meta.announced_date && (
                    <tr>
                      <td>
                        <b>公布日期</b>
                      </td>
                      <td>{meta.announced_date}</td>
                    </tr>
                  )}
                  {meta.last_verified && (
                    <tr>
                      <td>
                        <b>最近核对</b>
                      </td>
                      <td>{meta.last_verified}</td>
                    </tr>
                  )}
                  {meta.testing && (
                    <tr>
                      <td>
                        <b>季前测试</b>
                      </td>
                      <td>
                        {meta.testing.label} · {meta.testing.dates}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </section>
      )}
      <section style={{ marginTop: 22 }}>
        <div className="sec-head">
          <div>
            <h2>来源</h2>
          </div>
        </div>
        <GlassCard material="tinted" className="tbl-glass">
          <div className="tbl-scroll">
            <table className="tbl">
              <tbody>
                {d.items.map((x) => (
                  <tr key={x.src}>
                    <td style={{ width: '38%' }}>
                      <b>{x.src}</b>
                    </td>
                    <td>{x.used}</td>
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
            <h2>需要知道的边界</h2>
          </div>
        </div>
        <div className="clist">
          {d.notes.map((n, i) => (
            <GlassCard material="tinted" className="note" style={{ width: '100%' }} key={i}>
              {n}
            </GlassCard>
          ))}
        </div>
      </section>
      {d.attribution && (
        <section>
          <GlassCard material="tinted" className="note blue">
            {d.attribution}
          </GlassCard>
        </section>
      )}
      <section>
        <div className="sec-head">
          <div>
            <h2>怎么自己加一条赛道</h2>
          </div>
        </div>
        <div className="cols-2">
          <GlassCard material="tinted" className="note">
            <b>只改数据，不改代码</b>
            <br />
            把新地图放进 <code>assets/maps/</code>，按同样格式在 <code>data/tracks/</code> 增加一个 JSON： hotspots 里的 x/y
            是弯角气泡中心相对图片宽高的百分比，corner_groups 用 codes 数组把弯角编号和文字对应起来。 最后在{' '}
            <code>data/season.json</code> 的 tracks 列表补一条索引即可。
            <br />
            <br />
            三点容易漏：① 赛道文件是双赛季共用的——两个赛季都会用到的赛道，要在{' '}
            <code>data/season.json</code> 与 <code>data/season-2027.json</code> 两个索引里各登记一条；
            ② 只属于单个赛季的赛道，只登记在那个赛季的索引里，并在条目上注明；
            ③ 新增后运行 <code>python tools/check_site.py dist</code> 校验索引、热点与图片引用是否齐全。
          </GlassCard>
          <GlassCard material="tinted" className="note blue">
            <b>坐标怎么来的</b>
            <br />
            本项目的弯角坐标由 <code>tools/</code> 下的脚本从地图自动识别（数字气泡定位），
            再逐站核对编号连续性后生成。仓库保留了脚本，方便你换新地图时重新提取。
          </GlassCard>
        </div>
      </section>
    </>
  )
}
