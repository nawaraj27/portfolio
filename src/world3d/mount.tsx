import { createRoot } from 'react-dom/client'
import { Component, type ReactNode } from 'react'
import { motionOn } from '../hooks/useMotion'
import { Stage } from './Stage'

class Guard extends Component<{ children: ReactNode; fail: () => void }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } componentDidCatch() { this.props.fail() } render() { return this.state.bad ? null : this.props.children } }

/** One valley for the whole page. Its canvas moves to whichever opening in the page is on screen, and rests when none is. */
export function mountValley(bands: HTMLElement[], watchMotion: (fn: () => void) => () => void) {
  const host = document.createElement('div'); host.className = 'valley-host'; host.setAttribute('aria-hidden', 'true'); const root = createRoot(host), seen = new Map<Element, number>(), small = innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 2
  let hidden = document.hidden; const draw = () => root.render(<Guard fail={() => { host.dataset.lost = ''; host.remove() }}><Stage host={host} small={small} still={!motionOn()} seen={!hidden && [...seen.values()].some((v) => v > 0)} /></Guard>)
  const eye = new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting ? Math.max(.001, e.intersectionRatio) : 0)); const best = [...seen].sort((a, b) => b[1] - a[1])[0]; if (best?.[1] > 0 && !('lost' in host.dataset) && host.parentElement !== best[0]) best[0].append(host); draw() }, { rootMargin: '80px 0px', threshold: [0, .2, .4, .6, .8, 1] })
  bands.forEach((b) => eye.observe(b)); const vis = () => { hidden = document.hidden; draw() }; document.addEventListener('visibilitychange', vis); const off = watchMotion(draw)
  return () => { eye.disconnect(); off(); document.removeEventListener('visibilitychange', vis); setTimeout(() => { root.unmount(); host.remove() }) }
}
