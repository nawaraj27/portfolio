import type { CSSProperties } from 'react'

/** Scenery: pre-rendered pictures inspired by old Bhaktapur, placed in stage units. [width, height, depth below the ground line] */
const SIZE = { books: [.62, .36, .05], crate: [.64, .60, .07], ground: [4.04, .63, .45], housea: [1.95, 2.56, .14], houseb: [1.57, 1.92, .13], kite: [.84, 1.41, .89], lamp: [.31, 1.99, .04], ledge: [1.84, .52, .05], mailbox: [.55, 1.28, .07], marigold: [.45, .62, .05], temple: [2.96, 3.67, .24], tree: [1.27, 2.20, .09] } as const
type Name = keyof typeof SIZE
const u = (n: number) => `calc(var(--u) * ${n})`

export function Prop({ n, x, y = 0, s = 1, className = '' }: { n: Name; x: number; y?: number; s?: number; className?: string }) {
  const [w, h, d] = SIZE[n]
  const style: CSSProperties = { left: `calc(50% + ${u(x - (w * s) / 2)})`, bottom: u(y - d * s), width: u(w * s), height: u(h * s) }
  return <img src={`/scenery/${n}.webp`} alt="" draggable={false} decoding="async" className={`prop ${className}`} style={style} />
}
function Ground({ half, full = false }: { half: number; full?: boolean }) {
  const w = full ? half * 2 + 1 : Math.min(half * 2, 5.4), n = Math.max(1, Math.round(w / 4)), k = w / n
  return <>{Array.from({ length: n }, (_, i) => <img key={i} src="/scenery/ground.webp" alt="" className="prop" style={{ left: `calc(50% + ${u((i - n / 2) * k)})`, bottom: u(-.45), width: u(k + (i < n - 1 ? .14 : 0)), height: u(.63) }} />)}</>
}

/** back: behind him. front: hides the lower edge of close-up poses. */
type Set = { back: (half: number) => React.ReactNode; front?: (half: number) => React.ReactNode }
export const sets: Record<string, Set> = {
  hero: { back: (h) => { const wide = h > 5, k = wide ? 1 : .62; return <>
    <Prop n="housea" x={-h + 1.15 * k} s={k} />{wide && <Prop n="houseb" x={-h + 2.75} />}<Prop n="temple" x={h - (wide ? 1.45 : .5)} s={wide ? .82 : .5} />
    <Prop n="tree" x={wide ? -h + 4.0 : -h * .3} s={wide ? .85 : .6} /><Ground half={h} full />{wide && <><Prop n="lamp" x={-h * .36} s={.9} /><Prop n="marigold" x={-h * .28} s={.9} /><Prop n="kite" x={-h * .62} y={2.7} s={.8} className="kite" /></>}</> } },
  about: { back: (h) => <><Prop n="tree" x={-Math.min(h - .6, 1.75)} s={1.15} /><Prop n="kite" x={Math.min(h - .5, 1.6)} y={2.9} s={.9} className="kite" /><Ground half={h} /><Prop n="ledge" x={.1} /><Prop n="marigold" x={Math.min(h - .4, 1.55)} /></> },
  websites: { back: (h) => <><Prop n="lamp" x={h - .4} s={1.35} /><Ground half={h} /></>, front: (h) => innerWidth >= 768 ? <><Prop n="marigold" x={-h + .25} s={1.15} /><Prop n="marigold" x={-h + .78} s={1.0} /></> : <><Prop n="marigold" x={-.35} s={1.1} /><Prop n="marigold" x={.1} s={1.2} /><Prop n="marigold" x={.5} s={1} /></> },
  experience: { back: (h) => <><Prop n="lamp" x={-Math.min(h - .3, 1.9)} s={1.4} /><Ground half={h} /></>, front: (h) => <><Prop n="books" x={Math.min(h - .5, 1.75)} s={1.15} /></> },
  education: { back: (h) => <><Prop n="tree" x={Math.min(h - .6, 1.7)} s={1.15} /><Ground half={h} /><Prop n="books" x={-Math.min(h - .5, 1.5)} s={1.35} /><Prop n="books" x={-Math.min(h - .5, 1.5) + .04} y={.38} s={1.1} /></> },
  contact: {
    back: (h) => h > 5 ? <><Prop n="temple" x={-h + 1.9} s={.95} /><Prop n="tree" x={-h * .44} /><Prop n="houseb" x={h - 3.2} /><Prop n="housea" x={h - 1.3} /><Prop n="tree" x={h * .40} s={.9} /><Prop n="kite" x={-h * .24} y={2.6} className="kite" /><Ground half={h} full /></> : <><Prop n="houseb" x={-h + .55} s={.8} /><Ground half={h} full /></>,
    front: (h) => <><Prop n="ledge" x={0} s={1.35} />{h > 2.3 && <Prop n="mailbox" x={Math.min(h - .4, 1.7)} s={1.15} />}<Prop n="marigold" x={-Math.min(h - .3, 1.5)} s={1.05} /></>,
  },
}
