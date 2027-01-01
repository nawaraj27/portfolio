import { useSyncExternalStore } from 'react'

/** Whether the characters may move. Follows the system's reduced-motion setting until the visitor chooses for themselves. */
const KEY = 'nawaraj-motion'
const listeners = new Set<() => void>()
const query = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
let choice: string | null = null
try { choice = localStorage.getItem(KEY) } catch { /* storage can be blocked */ }
const notify = () => listeners.forEach((l) => l())
query?.addEventListener('change', notify)

export const motionOn = () => (choice ? choice === 'on' : !query?.matches)
export function setMotion(on: boolean) {
  choice = on ? 'on' : 'off'
  try { localStorage.setItem(KEY, choice) } catch { /* keep it for this visit only */ }
  notify()
}
export const onMotion = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useMotion = () => useSyncExternalStore(onMotion, motionOn, () => true)
