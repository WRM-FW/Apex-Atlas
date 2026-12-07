import { Component, type ReactNode } from 'react'

/* D-22: React.lazy chunks can fail to load on a weak connection (the
   chunk URL is fine, the network is not). Without a boundary the app
   would sit on the loading state forever; with one, the reader gets a
   clear failure state and a retry that reloads the page (which also
   re-requests the failed chunk). */
interface State {
  failed: boolean
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('ApexAtlas: page failed to render', error)
  }

  render() {
    if (this.state.failed) {
      return (
        <section className="err fade" style={{ marginTop: 60 }}>
          <h2>页面加载失败</h2>
          <p>网络不稳定，页面组件没能加载完成。数据本身没有丢失，重新加载即可继续。</p>
          <p>
            <button
              type="button"
              className="chip solid"
              style={{ background: 'var(--s2)', border: 0, cursor: 'pointer' }}
              onClick={() => window.location.reload()}
            >
              重新加载
            </button>
          </p>
        </section>
      )
    }
    return this.props.children
  }
}
