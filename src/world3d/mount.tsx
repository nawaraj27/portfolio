import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { motionOn } from '../hooks/useMotion'
import { fetchFiles } from './kit'
import { Realm } from './Realm'

class Guard extends Component<{ children: ReactNode; fail: (e: unknown) => void }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } componentDidCatch(e: unknown) { this.props.fail(e) } render() { return this.state.bad ? null : this.props.children } }

/** Starts the 3D valley behind the page. `fail` is called when it cannot run, and the painted page takes over. */
export async function mountRealm(host: HTMLElement, watchMotion: (fn: () => void) => () => void, fail: () => void) {
  const [files] = await Promise.all([fetchFiles(), ...[600, 700].map((w) => document.fonts.load(`${w} 20px Mukta`).catch(() => []))]), root = createRoot(host), small = innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 2; let over = false
  const end = () => { if (over) return; over = true; off(); document.removeEventListener('visibilitychange', draw); setTimeout(() => root.unmount()) }, lose = (e?: unknown) => { if (e && !(e instanceof Event)) console.warn('The 3D valley stopped:', e); if (!over) { end(); fail() } }
  const draw = () => { if (!over) root.render(<Guard fail={lose}><Realm host={host} files={files} small={small} still={!motionOn()} seen={!document.hidden} /></Guard>) }; document.addEventListener('visibilitychange', draw); const off = watchMotion(draw); host.addEventListener('lost', lose, { once: true }); draw(); return end
}
