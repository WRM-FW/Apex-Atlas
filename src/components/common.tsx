import { useState } from 'react'
import { archOf } from '@/lib/data'

export function Loading({ msg }: { msg?: string }) {
  return (
    <div className="loading">
      <div className="spinner"></div>
      {msg || '加载中…'}
    </div>
  )
}

export function LoadError({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  // FT-06: the file:// explanation is only relevant when the page really
  // was opened from disk; on http(s) it misleads, so it is conditional.
  const isFile = typeof location !== 'undefined' && location.protocol === 'file:'
  return (
    <section className="err fade">
      <h2>页面加载失败</h2>
      <p>{error.message}</p>
      {isFile && (
        <p>
          如果你在本地直接双击打开 <code>index.html</code>，浏览器会禁止读取数据文件。 请在项目目录下启动一个本地服务器（例如{' '}
          <code>python -m http.server 8080</code>）后访问 <code>http://localhost:8080</code>。
        </p>
      )}
      {onRetry && (
        <p>
          <button type="button" className="chip solid" style={{ background: 'var(--s2)', cursor: 'pointer' }} onClick={onRetry}>
            重试
          </button>
        </p>
      )}
    </section>
  )
}

/** FT-09: shown when a refresh failed and the page is displaying the
    previously loaded data instead of the requested season/track. */
export function StaleBanner({ onRetry }: { onRetry: () => void }) {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  return (
    <div className="stale-banner" role="status">
      <span>正在显示缓存内容，更新失败。</span>
      <button type="button" onClick={onRetry}>
        重试
      </button>
      <button type="button" aria-label="关闭提示" onClick={() => setDismissed(true)}>
        ✕
      </button>
    </div>
  )
}

export function Pips({ n, max = 5 }: { n: number; max?: number }) {
  return (
    <span className="pips">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={'pip' + (i + 1 <= n ? ' on' : '')}></span>
      ))}
    </span>
  )
}

export function ArchChip({ id }: { id: string }) {
  const a = archOf(id)
  return (
    <span className="tagline">
      <span className="dot" style={{ background: a.color }}></span>
      {a.zh}
    </span>
  )
}
