import { useState } from 'react'
import { GlassButton, GlassTabs } from '@/components/ui/glass'
import type { SeasonYear } from '@/lib/data'

export type NavKey = 'home' | 'guide' | 'compare' | 'data'

const NAV: { key: NavKey; path: string; label: string }[] = [
  { key: 'home', path: '/', label: '赛历总览' },
  { key: 'guide', path: '/guide', label: '新手指南' },
  { key: 'compare', path: '/compare', label: '赛道对比' },
  { key: 'data', path: '/data', label: '数据说明' },
]

export function Header({
  year,
  navKey,
  routeFor,
  onSeason,
}: {
  year: SeasonYear
  navKey: NavKey | null
  routeFor: (p: string) => string
  onSeason: (y: SeasonYear) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <header className="site-head">
      <div className="head-inner">
        <a className="brand" href={routeFor('/')} aria-label="ApexAtlas 首页">
          <span className="brand-mark" aria-hidden="true"></span>
          <span className="brand-text">
            <strong>ApexAtlas</strong>
            <small>{year} F1 赛道手册</small>
          </span>
        </a>
        <nav className={'site-nav' + (open ? ' open' : '')} id="site-nav" aria-label="主导航">
          {NAV.map((n) => (
            <GlassButton
              key={n.key}
              asChild
              material="tinted"
              size="md"
              className={
                navKey === n.key
                  ? 'bg-[#c20e63] font-semibold text-white'
                  : 'bg-[rgba(247,244,241,0.07)] text-[rgba(247,244,241,0.78)]'
              }
            >
              <a href={routeFor(n.path)} aria-current={navKey === n.key ? 'page' : undefined} onClick={() => setOpen(false)}>
                {n.label}
              </a>
            </GlassButton>
          ))}
        </nav>
        <GlassTabs
          aria-label="赛季切换"
          size="lg"
          value={String(year)}
          onValueChange={(v) => onSeason(Number(v) as SeasonYear)}
          options={[
            { value: '2026', label: '2026' },
            { value: '2027', label: '2027' },
          ]}
          highlightClassName="season-hl bg-[#c20e63] text-white"
        />
        <button
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <span aria-hidden="true"></span>
          <span className="sr">菜单</span>
        </button>
      </div>
    </header>
  )
}

export function Footer({ routeFor }: { routeFor: (p: string) => string }) {
  return (
    <footer className="site-foot">
      <div className="foot-inner">
        <p>
          <strong>ApexAtlas</strong> · 面向 F1 新手的赛道图鉴（2026 / 2027 双赛季）。弯角编号与赛段文字来自赛季技术指南与官方风格赛道地图；2027
          赛道图来源：Formula 1 官方（formula1.com），版权归 Formula 1 所有。
        </p>
        <p>
          本站为非官方站点，与 Formula 1 公司不存在隶属、授权或合作关系；Formula 1、F1 等名称与标志为 Formula One Group 的商标。
        </p>
        <p className="foot-links">
          <a href={routeFor('/data')}>数据来源与说明</a> · <a href={routeFor('/guide')}>术语速查</a>
        </p>
      </div>
    </footer>
  )
}
