import { useCallback, useEffect, useState } from 'react'
import { Footer, Header, type NavKey } from '@/components/Header'
import type { SeasonYear } from '@/lib/data'
import { Suspense, lazy } from 'react'
import { Loading } from '@/components/common'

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

export default function App() {
  const [year, setYear] = useState<SeasonYear>(storedYear)
  const [parts, setParts] = useState<string[]>(() => parseHash().parts)

  const routeFor = useCallback(
    (p: string) => '#/' + year + (p === '/' ? '/' : p),
    [year],
  )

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
      setParts(parsed.parts)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    onHash()
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const onSeason = useCallback(
    (y: SeasonYear) => {
      if (y === year) return
      setYear(y)
      try {
        localStorage.setItem('aa-season', String(y))
      } catch {
        /* ignore */
      }
      const rest = location.hash.replace(/^#\/?(2026|2027)?\/?/, '')
      location.hash = '#/' + y + '/' + rest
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
    page = <ComparePage year={year} ids={parts[1] ? parts[1].split(',') : null} routeFor={routeFor} />
  } else if (parts[0] === 'data') {
    navKey = 'data'
    page = <DataPage year={year} />
  } else {
    page = (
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

  return (
    <>
      <a className="skip" href="#view">
        跳到主要内容
      </a>
      <Header year={year} navKey={navKey} routeFor={routeFor} onSeason={onSeason} />
      <main id="view" className="view" tabIndex={-1}>
        <Suspense fallback={<Loading />}>{page}</Suspense>
      </main>
      <Footer routeFor={routeFor} />
    </>
  )
}
