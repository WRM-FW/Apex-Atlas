import { archOf } from '@/lib/data'

export function Loading({ msg }: { msg?: string }) {
  return (
    <div className="loading">
      <div className="spinner"></div>
      {msg || '加载中…'}
    </div>
  )
}

export function LoadError({ error }: { error: Error }) {
  return (
    <section className="err fade">
      <h2>页面加载失败</h2>
      <p>{error.message}</p>
      <p>
        如果你在本地直接双击打开 <code>index.html</code>，浏览器会禁止读取数据文件。 请在项目目录下启动一个本地服务器（例如{' '}
        <code>python -m http.server 8080</code>）后访问 <code>http://localhost:8080</code>。
      </p>
    </section>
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
