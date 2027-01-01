/** What the internship was about, in sixty dots: scattered records line up, then form a clear picture as the page scrolls. */
const BARS = [2, 3, 5, 7, 8, 9, 8, 6, 5, 3, 2, 2]
const DOTS = BARS.flatMap((n, col) => Array.from({ length: n }, (_, i) => ({ col, up: i })))
const loose = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x) }

export function Records() {
  return (
    <figure className="m-0 mt-10">
      <div className="records" aria-hidden="true">
        {DOTS.map((d, i) => <i key={i} data-odd={loose(i, 3) > .8} style={{ '--x0': loose(i, 1) * 96, '--y0': loose(i, 2) * 8, '--x1': (i % 12) * 8.3, '--y1': 2 + Math.floor(i / 12), '--x2': d.col * 8.3, '--y2': 8 - d.up } as React.CSSProperties} />)}
      </div>
      <figcaption className="mt-3 text-base text-sand">Scattered records, cleaned and sorted into a clear picture.</figcaption>
    </figure>
  )
}
