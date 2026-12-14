import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { loadStats } from './src/stats'
import { badgeJs } from './src/badge'
import { loadPosts } from './src/feed'

// GITHUB_TOKEN from .env / .env.local (gitignored) for the dev server's /api/stats; on Vercel it comes from the project's env vars
process.env.GITHUB_TOKEN ??= loadEnv('', process.cwd(), 'GITHUB_').GITHUB_TOKEN

// "updated" date on the site = last commit, so it moves only when content does
const updated = (() => {
  try { return new Date(execSync('git log -1 --format=%cI', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()).toISOString() } catch { return new Date().toISOString() }
})()

// dev only: answer /api/* like the Vercel functions do (otherwise Vite serves the .ts source)
const devApi: Plugin = {
  name: 'dev-api',
  apply: 'serve',
  configureServer(server) {
    const json = (route: string, load: (q: URLSearchParams) => Promise<unknown>) =>
      server.middlewares.use(route, async (req, res) => {
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify(await load(new URL(req.originalUrl ?? '/', 'http://x').searchParams)))
      })
    json('/api/substack', async () => ({ items: await loadPosts().catch(() => []) }))
    json('/api/stats', (q) => loadStats(Number(q.get('year')) || undefined))
    // the side-project badge, as the build writes it to dist/badge.js
    server.middlewares.use('/badge.js', (_req, res) => {
      res.setHeader('content-type', 'text/javascript')
      res.end(badgeJs(readFileSync('public/favicon.svg', 'utf8').trim()))
    })
  },
}

export default defineConfig({
  plugins: [react(), devApi],
  define: { __UPDATED__: JSON.stringify(updated) },
})
