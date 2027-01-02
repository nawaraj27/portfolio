export type GameState = { phase: 'off' | 'menu' | 'ready' | 'play' | 'pause' | 'over'; id?: string; /** 0 easy, 1 medium, 2 hard. */ level?: number; /** 3 gold, 2 silver, 1 bronze, 0 not won. */ medal?: number; /** Hints that are left, where a game has them. */ hints?: number; /** Small pictures of the things that are looked for. */ pics?: { name: string; src: string; found: boolean }[]; /** The controls drawn on the screen. */ pad?: 'run' | 'drive'; score: number; left?: number; note?: string; said?: number; tries?: string; best?: number; record?: boolean }
/** Tiny typed event bus: the page announces what visitors do, the character decides how to react. */
export type Events = {
  hello: undefined
  goto: { id: string }
  project: { el: HTMLElement; open: boolean }
  hoverCard: { el: HTMLElement } | null
  /** Something happened in a skill demonstration. */
  demo: { mood: 'busy' | 'ok' | 'bad' }
  /** The visitor is looking at a building in the code skyline. */
  inspect: undefined
  poke: { id: string }
  helloReady: undefined
  /** The AI agent walkthrough moved to a new step. */
  agent: { state: 'think' | 'work' | 'done'; at?: 'ask' | 'plan' | 'search' | 'tool' | 'check' | 'answer' }
  /** A group of skills was chosen. */
  skill: { name: string }
  /** The 3D valley is on screen. */
  realm: undefined
  /** Start a game, or show the list of games. */
  play: { id?: string }
  level: { level: number }
  /** Stops and continues a running game. */
  pause: undefined
  hint: undefined
  /** A button of a game on the screen was pressed. */
  turn: { to: 'left' | 'right' | 'up' | 'down' }
  /** Fingers on the steering wheel (-1 to 1, null: let go) or on a pedal. */
  drive: { wheel?: number | null; gas?: boolean; brake?: boolean }
  begin: undefined
  again: undefined
  leave: undefined
  /** Play or skip the opening flight. */
  open: { skip: boolean }
  opened: { on: boolean }
  /** What the game on screen has to say. */
  game: GameState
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
