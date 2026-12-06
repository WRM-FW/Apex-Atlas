/* ApexAtlas · data access
   All paths are resolved relative to the deployed directory so the site works
   both at a domain root and under a username.github.io/repo/ sub-path. */

function baseUrl(): string {
  const p = location.pathname
  if (p.charAt(p.length - 1) === '/') return p
  return p.slice(0, p.lastIndexOf('/') + 1)
}

export const BASE = baseUrl()

export function assetUrl(rel: string): string {
  return BASE + String(rel).replace(/^\.?\//, '')
}

/* Cache-busting version for data files. Bump this on every major content
   update so returning visitors pick up new JSON instead of the copy their
   browser cached on first visit. (Build assets are content-hashed by Vite;
   the public/ JSON files are not, hence the explicit version parameter.) */
export const DATA_VERSION = '20261207-2'

export type SeasonYear = 2026 | 2027

export interface SeasonTrackEntry {
  id: string
  round: string
  name_zh: string
  name_en: string
  circuit_zh: string
  circuit_en: string
  country: string
  city: string
  flag: string
  dates: string
  sprint: boolean
  length_km: number
  laps: number
  corners_total: number
  archetype: string
  kind: string
  status?: string
  thumb: string
  intro_short: string
  hotspots?: number
}

export interface Archetype {
  id: string
  zh: string
  en: string
  desc: string
  tracks: string[]
}

export interface LegendItem {
  item: string
  text: string
}

export interface Rule {
  id: string
  title: string
  short: string
  body: string
}

export interface GlossaryItem {
  term: string
  en: string
  cat: string
  text: string
}

export interface WatchTip {
  title: string
  text: string
}

export interface SeasonData {
  season: {
    year: number | string
    title: string
    subtitle: string
    intro: string
    [key: string]: unknown
  }
  rules: Rule[]
  archetypes: Archetype[]
  map_legend: LegendItem[]
  watch_tips: WatchTip[]
  glossary: GlossaryItem[]
  data_sources: {
    updated: string
    items: { src: string; used: string }[]
    notes: string[]
    attribution?: string
  }
  tracks: SeasonTrackEntry[]
}

export interface Hotspot {
  n: string
  x: number
  y: number
  sector: string
  group: number | null
}

export interface CornerGroup {
  cs: string
  codes: string[]
  name: string
  text: string
  sector?: string
}

export interface Sector {
  id: string
  rng: [number, number]
  title: string
  text: string
  corners: string[]
}

export interface TrackData {
  id: string
  round: string
  name_zh: string
  name_en: string
  circuit_zh: string
  circuit_en: string
  country: string
  city: string
  flag: string
  dates: string
  sprint: boolean
  kind: string
  archetype: string
  length_km: number
  laps: number
  corners: { total: number; left: number | null; right: number | null }
  record: { time: string; driver: string; year: number } | null
  metrics: {
    downforce: [string, number]
    throttle_pct: number
    braking: [string, number]
    tyre_wear: [string, number]
  } | null
  intro: string
  sectors: Sector[]
  corner_groups: CornerGroup[]
  hotspots: Hotspot[]
  setup_2026: string
  watch: string
  map: { file: string; thumb: string; w: number; h: number }
  status?: string
}

const cache = new Map<string, Promise<unknown>>()

function getJSON<T>(rel: string): Promise<T> {
  const hit = cache.get(rel)
  if (hit) return hit as Promise<T>
  const p = fetch(assetUrl(rel) + '?v=' + DATA_VERSION, { cache: 'no-cache' })
    .then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' · ' + rel)
      return r.json() as Promise<T>
    })
    .catch((e: unknown) => {
      cache.delete(rel)
      if (e instanceof TypeError) {
        throw new Error('无法读取 ' + rel + '（本地预览请通过 HTTP 打开，见 README）')
      }
      throw e
    })
  cache.set(rel, p)
  return p
}

export function fetchSeason(year: SeasonYear): Promise<SeasonData> {
  return getJSON<SeasonData>(year === 2027 ? 'data/season-2027.json' : 'data/season.json')
}

export function fetchTrack(id: string): Promise<TrackData> {
  return getJSON<TrackData>('data/tracks/' + id + '.json')
}

/* ------------------------------------------------------------------
   Season-context resolution layer (audit A-001 / A-003 / A-016).
   The shared per-track files carry season-independent facts plus some
   fields that were authored for one season (round, laps, kind...).
   Every page must read track data through resolveTrack(), which
   overlays the current season's index entry, so the detail page and
   the compare page can never disagree about round / laps / sprint /
   weekend type again.
   ------------------------------------------------------------------ */
export interface ResolvedTrack extends TrackData {
  /** kind text with any sprint wording that contradicts the season's
      sprint flag stripped out (A-003/A-016: sprint state comes only
      from the season's boolean). */
  kindDisplay: string
}

export function displayKind(kind: string, sprint: boolean): string {
  if (sprint) return kind
  // e.g. "专用赛道（冲刺赛站）" -> "专用赛道" when this season has no sprint here
  return kind
    .replace(/（[^）]*冲刺[^）]*）/g, '')
    .replace(/\([^)]*冲刺[^)]*\)/g, '')
    .replace(/·?\s*冲刺赛站/g, '')
    .trim()
}

export function resolveTrack(track: TrackData, entry: SeasonTrackEntry | undefined): ResolvedTrack {
  if (!entry) {
    return { ...track, kindDisplay: displayKind(track.kind, track.sprint) }
  }
  const merged: TrackData = {
    ...track,
    round: entry.round,
    dates: entry.dates,
    sprint: entry.sprint,
    laps: entry.laps,
    length_km: entry.length_km,
    status: entry.status ?? track.status,
    name_zh: entry.name_zh,
    name_en: entry.name_en,
    kind: entry.kind,
    corners: { ...track.corners, total: entry.corners_total },
  }
  return { ...merged, kindDisplay: displayKind(merged.kind, merged.sprint) }
}

/* Race-distance presentation (audit A-013 / A-005): never present
   length_km × laps as an official race distance. The official rule is
   a distance threshold — the race runs the fewest whole laps that
   exceed it (290 km from 2027, 305 km before; Monaco 260 km). */
export function raceDistanceKm(season: SeasonData, trackId: string): number {
  if (trackId === 'monaco') return 260
  const v = Number(season.season.race_distance_km)
  return Number.isFinite(v) && v > 0 ? v : 305
}

export function km(n: number): string {
  return Number(n).toFixed(3).replace(/0+$/, '').replace(/\.$/, '') + ' km'
}

/* Track archetypes: display names + sector colours, shared by all pages. */
export const ARCH: Record<string, { zh: string; color: string }> = {
  'speed-temple': { zh: '极速殿堂型', color: 'var(--s3)' },
  'high-downforce': { zh: '高下压力流动型', color: 'var(--s1)' },
  'stop-and-go': { zh: '重刹牵引型', color: 'var(--s2)' },
  'street-precision': { zh: '狭窄街道技巧型', color: 'var(--overtake)' },
}

export function archOf(id: string): { zh: string; color: string } {
  return ARCH[id] ?? { zh: id, color: 'var(--line-2)' }
}
