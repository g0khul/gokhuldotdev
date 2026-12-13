import '@fontsource-variable/hanken-grotesk'
import '@fontsource-variable/jetbrains-mono'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { setPosts, setStats } from './notes'
import type { Post } from './feed'
import type { Stats } from './stats'
import './index.css'

console.log('%cgokhul', 'font: 700 22px sans-serif; color: #6d28d9')
console.log("%cif you've poked around in here, we'd probably get along → hello@gokhul.dev", 'font: 600 13px sans-serif')

const w = window as { __POSTS__?: Post[]; __STATS__?: Stats | null }
setPosts(w.__POSTS__ ?? [])
setStats(w.__STATS__ ?? null)
const root = document.getElementById('root')!
const app = <StrictMode><App url={location.pathname} /></StrictMode>
// built pages arrive pre-rendered: hydrate them; the dev server sends an empty shell
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
