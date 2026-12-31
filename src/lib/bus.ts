/** Tiny typed event bus: the page announces what visitors do, the character decides how to react. */
export type Events = {
  hello: undefined
  goto: { id: string }
  project: { el: HTMLElement; open: boolean }
  hoverCard: { el: HTMLElement } | null
  peek: { el: HTMLElement }
  poke: { id: string }
  helloReady: undefined
  /** The AI agent walkthrough moved to a new step. */
  agent: { state: 'think' | 'work' | 'done' }
  /** The visitor is pointing at a way to get in touch. */
  reach: undefined
}
type Fn<K extends keyof Events> = (payload: Events[K]) => void
const map = new Map<keyof Events, Set<Fn<never>>>()

export function on<K extends keyof Events>(name: K, fn: Fn<K>) {
  if (!map.has(name)) map.set(name, new Set())
  map.get(name)!.add(fn as Fn<never>)
  return () => { map.get(name)!.delete(fn as Fn<never>) }
}
export function emit<K extends keyof Events>(name: K, ...payload: Events[K] extends undefined ? [] : [Events[K]]) {
  map.get(name)?.forEach((fn) => (fn as (p: unknown) => void)(payload[0]))
}
