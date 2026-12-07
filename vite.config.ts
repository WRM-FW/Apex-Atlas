import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base: the site is served both at a domain root (Cloudflare
  // Pages) and under a /Apex-Atlas/ sub-path (GitHub Pages).
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // FT-25: keep the framework and the glass UI SDK in their own
        // long-lived chunks so page-code changes don't bust their cache.
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/scheduler')) {
            return 'react'
          }
          if (id.includes('node_modules/@ui-sdk')) {
            return 'ui-sdk'
          }
          return undefined
        },
      },
    },
  },
})
