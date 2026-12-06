// Copy the runtime data files and artwork into dist/ after the Vite build.
// data/ and assets/ stay at the repository root (they are content, edited
// independently of the app code); the deployed bundle needs them alongside
// the built index.html.
import { cpSync, existsSync } from 'node:fs'

for (const dir of ['data', 'assets']) {
  if (existsSync(dir)) {
    cpSync(dir, 'dist/' + dir, { recursive: true })
    console.log('copied', dir, '-> dist/' + dir)
  }
}
