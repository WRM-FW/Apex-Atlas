import { useMemo, useRef, useState } from 'react'
import { GlassCard } from '@/components/ui/glass'
import { assetUrl, type Hotspot, type ResolvedTrack } from '@/lib/data'

export const SECTOR_NAME: Record<string, string> = { S1: 'Sector 1', S2: 'Sector 2', S3: 'Sector 3' }

export type Selection = { g: number | null; n: string | null }

/**
 * Interactive track map: a clickable hotspot on every corner bubble of the
 * supplied artwork. Coordinates are percentages of the artwork, so the
 * overlay stays aligned at any rendered size. Sector focus prefers a
 * pre-rendered dim layer and falls back to fading markers.
 */
export function TrackMap({
  track,
  sel,
  sector,
  onPick,
}: {
  track: ResolvedTrack
  sel: Selection
  sector: string
  onPick: (g: number | null, n: string) => void
}) {
  const byCode = useMemo(() => {
    const m: Record<string, Hotspot> = {}
    track.hotspots.forEach((h) => {
      m[h.n] = h
    })
    return m
  }, [track])

  const [tip, setTip] = useState<Hotspot | null>(null)
  const [dimState, setDimState] = useState<Record<string, 'ok' | 'fail'>>({})
  const dimStateRef = useRef(dimState)
  dimStateRef.current = dimState

  const dimKey = track.id + '_' + sector
  const dimMode = sector ? dimState[dimKey] : undefined
  const group = sel.g != null ? track.corner_groups[sel.g] : null

  function hotspotClass(h: Hotspot): string {
    let cls = 'hs'
    if (sector && dimMode === 'fail') {
      cls += byCode[h.n].sector === sector ? ' in-group' : ' off'
    }
    if (sel.g != null && group && group.codes.includes(h.n)) cls += ' in-group'
    if (sel.n === h.n) cls += ' on'
    return cls
  }

  return (
    <div className={'map-stage' + (sector && dimMode === 'ok' ? ' dimmed' : '')}>
      <img
        className="base"
        src={assetUrl(track.map.file)}
        alt={track.circuit_zh + '赛道地图（含 ' + track.hotspots.length + ' 个弯角编号与三段赛段配色）'}
        loading="lazy"
      />
      {sector && dimMode !== 'fail' && (
        <img
          className="dim"
          src={assetUrl('assets/dim/' + track.id + '_' + sector + '.webp')}
          alt=""
          aria-hidden="true"
          onLoad={() => setDimState((s) => ({ ...s, [dimKey]: 'ok' }))}
          onError={() => setDimState((s) => ({ ...s, [dimKey]: 'fail' }))}
        />
      )}
      {track.hotspots.map((h) => {
        const g = h.group == null ? null : track.corner_groups[h.group]
        return (
          <button
            key={h.n}
            type="button"
            className={hotspotClass(h)}
            style={{ left: h.x + '%', top: h.y + '%' }}
            aria-label={'弯角 ' + h.n + (g ? '：' + g.name : '')}
            aria-pressed={sel.n === h.n}
            aria-current={sel.n === h.n ? 'true' : undefined}
            data-n={h.n}
            onClick={() => onPick(h.group, h.n)}
            onMouseEnter={() => setTip(h)}
            onFocus={() => setTip(h)}
            onMouseLeave={() => setTip(null)}
            onBlur={() => setTip(null)}
          />
        )
      })}
      <div
        className={'map-tip' + (tip ? ' on' : '')}
        aria-hidden="true"
        style={tip ? { left: tip.x + '%', top: tip.y + '%' } : undefined}
      >
        {tip ? 'T' + tip.n + (tip.group != null ? ' · ' + track.corner_groups[tip.group].name : '') : ''}
      </div>
      {group && (
        <GlassCard material="clear" className="map-glass-card" role="group" aria-label={'已选弯角组：' + group.name}>
          <div className="mgc-kicker">弯角解析{group.sector ? ' · ' + (SECTOR_NAME[group.sector] ?? group.sector) : ''}</div>
          <div className="mgc-name">{group.name}</div>
          <div className="mgc-codes">
            {group.codes.map((c) => (
              <span key={c} className="mgc-code">
                T{c}
              </span>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  )
}
