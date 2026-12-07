// Copy the runtime data files and artwork into dist/ after the Vite build.
// data/ and assets/ stay at the repository root (they are content, edited
// independently of the app code); the deployed bundle needs them alongside
// the built index.html.
import { cpSync, copyFileSync, existsSync } from 'node:fs'

for (const dir of ['data', 'assets']) {
  if (existsSync(dir)) {
    cpSync(dir, 'dist/' + dir, { recursive: true })
    console.log('copied', dir, '-> dist/' + dir)
  }
}

// D-18: a branded static 404 page for both hosts (GitHub Pages and
// Cloudflare Pages both serve /404.html for unknown paths). The app
// itself is hash-routed, so this only fires on mistyped top-level URLs.
if (existsSync('404.html')) {
  copyFileSync('404.html', 'dist/404.html')
  console.log('copied 404.html -> dist/404.html')
}
