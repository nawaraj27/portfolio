import type { ReactNode } from 'react'
import { emit } from '../../lib/bus'

/** How he should take what just happened in a demonstration. */
export type Mood = 'busy' | 'ok' | 'bad'
export const demo = (mood: Mood) => emit('demo', { mood })

export function Demo({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  return <div className="flex h-full flex-col p-5 sm:p-8" data-testid="demo"><h3 className="text-3xl">{title}</h3><div className="mt-4 flex grow flex-col">{children}</div>{note && <p className="mt-5 text-base">{note}</p>}</div>
}
export function Picks<T extends string | number>({ label, items, value, onPick }: { label: string; items: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  return <div className="flex flex-wrap gap-2" role="group" aria-label={label}>{items.map(([v, name]) => <button key={v} type="button" className="pick" aria-pressed={v === value} onClick={() => onPick(v)}>{name}</button>)}</div>
}
