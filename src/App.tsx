import { useCallback, useEffect, useRef, useState } from 'react'
import { Footer, Header, type NavKey } from '@/components/Header'
import type { SeasonYear } from '@/lib/data'
import { Suspense, lazy } from 'react'
import { Loading } from '@/components/common'
import { ErrorBoundary } from '@/components/ErrorBoundary'

const ComparePage = lazy(() => import('@/pages/Compare').then((m) => ({ default: m.ComparePage })))
const DataPage = lazy(() => import('@/pages/DataPage').then((m) => ({ default: m.DataPage })))
const GuidePage = lazy(() => import('@/pages/Guide').then((m) => ({ default: m.GuidePage })))
const HomePage = lazy(() => import('@/pages/Home').then((m) => ({ default: m.HomePage })))
const TrackPage = lazy(() => import('@/pages/Track').then((m) => ({ default: m.TrackPage })))

function storedYear(): SeasonYear {
  try {
    const y = Number(localStorage.getItem('aa-season'))
    if (y === 2026 || y === 2027) return y as SeasonYear
  } catch {
    /* ignore */
  }
  return 2027
}

function parseHash(): { year: SeasonYear | null; parts: string[] } {
  const h = location.hash.replace(/^#\/?/, '')
  const parts = h.split('/').filter(Boolean)
  if (parts[0] === '2026' || parts[0] === '2027') {
    return { year: Number(parts[0]) as SeasonYear, parts: parts.slice(1) }
  }
  return { year: null, parts }
}

function NotFound({ parts, routeFor }: { parts: string[]; routeFor: (p: string) => string }) {
  // FT-05: the 404 branch sets its own document title like every page.
  useEffect(() => {
    document.title = '页面不存在 · ApexAtlas'
  }, [])
  return (
    <section className="err fade" style={{ marginTop: 60 }}>
      <h2>没找到这个页面</h2>
      <p>
        地址 <code>#/{parts.join('/')}</code> 不存在。
      </p>
      <p>
        <a className="chip solid" style={{ background: 'var(--s2)' }} href={routeFor('/')}>
          回到赛历总览
        </a>
      </p>
    </section>
  )
}

export default function App() {
  const [year, setYear] = useState<SeasonYear>(storedYear)
  const [parts, setParts] = useState<string[]>(() => parseHash().parts)

  const routeFor = useCallback(
    (p: string) => '#/' + year + (p === '/' ? '/' : p),
    [year],
  )

  const partsRef = useRef<string[]>(parts)
  useEffect(() => {
    function onHash() {
      const parsed = parseHash()
      if (parsed.year) {
        setYear(parsed.year)
        try {
          localStorage.setItem('aa-season', String(parsed.year))
        } catch {
          /* ignore */
        }
      }
      // Only a real route change scrolls back to the top. A season-only
      // change (same page, new year prefix) must keep the reader's place —
      // yanking the scroll position mid-switch breaks the transition.
      const routeChanged = parsed.parts.join('/') !== partsRef.current.join('/')
      partsRef.current = parsed.parts
      setParts(parsed.parts)
      if (routeChanged) {
        window.scrollTo(0, 0)
        // FT-07: move focus to the main region on a real route change so
        // keyboard / screen-reader users land on the new page. Season-only
        // changes (same route parts) deliberately do not steal focus.
        requestAnimationFrame(() => {
          document.getElementById('view')?.focus({ preventScroll: true })
        })
      }
    }
    window.addEventListener('hashchange', onHash)
    onHash()
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const onSeason = useCallback(
    (y: SeasonYear) => {
      if (y === year) return
      // Single source of truth: change the hash and let onHash update the
      // state once. (Setting state here AND in onHash rendered the header
      // twice per switch and churned every link mid-animation.)
      const rest = location.hash.replace(/^#\/?(2026|2027)?\/?/, '')
      const next = '#/' + y + '/' + rest
      if (next === location.hash) {
        // Hash already carries this year (state was re-resolved by a
        // track page): no hashchange will fire, so update state directly.
        setYear(y)
        try {
          localStorage.setItem('aa-season', String(y))
        } catch {
          /* ignore */
        }
        return
      }
      location.hash = next
    },
    [year],
  )

  const go = useCallback((hash: string) => {
    location.hash = hash
  }, [])

  let navKey: NavKey | null = null
  let page: React.ReactNode
  if (parts.length === 0) {
    navKey = 'home'
    page = <HomePage year={year} routeFor={routeFor} go={go} />
  } else if (parts[0] === 'track' && parts[1]) {
    navKey = 'home'
    page = (
      <TrackPage
        id={parts[1]}
        focus={parts[2] ?? null}
        year={year}
        routeFor={routeFor}
        onYearResolved={setYear}
      />
    )
  } else if (parts[0] === 'guide') {
    navKey = 'guide'
    page = <GuidePage year={year} />
  } else if (parts[0] === 'compare') {
    navKey = 'compare'
    page = <ComparePage year={year} routeFor={routeFor} />
  } else if (parts[0] === 'data') {
    navKey = 'data'
    page = <DataPage year={year} />
  } else {
    page = <NotFound parts={parts} routeFor={routeFor} />
  }

  return (
    <>
      {/* Fixed colour field behind everything: the backdrop the liquid
          glass refracts, so glass surfaces have something to bend on
          every screenful, not just near the top of the page. */}
      <div className="bg-scene" aria-hidden="true"></div>
      {/* FT-05: a real button — an anchor to #view would rewrite the hash
          route; clicking focuses the main region instead. */}
      <button
        type="button"
        className="skip"
        onClick={() => {
          const el = document.getElementById('view')
          el?.focus()
          el?.scrollIntoView()
        }}
      >
        跳到主要内容
      </button>
      <Header year={year} navKey={navKey} routeFor={routeFor} onSeason={onSeason} />
      <main id="view" className="view" tabIndex={-1}>
        <ErrorBoundary>
          <Suspense fallback={<Loading />}>{page}</Suspense>
        </ErrorBoundary>
      </main>
      <Footer routeFor={routeFor} />
    </>
  )
}
