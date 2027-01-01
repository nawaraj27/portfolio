import { useSyncExternalStore } from 'react'

/** Whether the page is laid out for the 3D valley. A short script in index.html decides before anything is drawn; if the 3D cannot run, the painted page returns. */
const subs = new Set<() => void>()
export const worldOn = () => document.documentElement.dataset.world === 'on'
export function endWorld() { delete document.documentElement.dataset.world; subs.forEach((f) => f()) }
export const onWorld = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useWorld = () => useSyncExternalStore(onWorld, worldOn, () => false)
