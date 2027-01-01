/** The line of hills that carries one section into the next. It rises as the page scrolls, in the colour of what comes after. */
const SHAPES = [
  ['M0 100V58L70 44 120 50 205 14 262 40 300 34 372 62 450 46 512 60 585 26 640 48 690 38 772 66 850 50 930 12 1000 46 1050 36 1130 60 1200 44V100Z', 'M0 100V80L90 64 150 72 236 50 330 80 420 70 520 84 620 58 700 78 790 68 880 84 980 54 1070 78 1140 68 1200 78V100Z'],
  ['M0 100V40L60 58 150 30 210 46 300 60 392 10 450 38 500 30 590 64 680 48 752 60 842 22 900 46 960 40 1052 64 1130 28 1200 52V100Z', 'M0 100V72L100 82 204 56 290 78 380 66 480 84 590 52 680 76 760 68 860 84 960 60 1060 80 1130 70 1200 82V100Z'],
]
export function Ridge({ color, shape = 0 }: { color: string; shape?: 0 | 1 }) {
  return <div className="ridge" aria-hidden="true" style={{ color }}>{SHAPES[shape].map((d) => <svg key={d} viewBox="0 0 1200 100" preserveAspectRatio="none"><path fill="currentColor" d={d} /></svg>)}</div>
}
