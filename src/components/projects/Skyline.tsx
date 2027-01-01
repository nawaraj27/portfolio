import { useEffect, useRef, useState } from 'react'
import { useMotion } from '../../hooks/useMotion'
import { emit } from '../../lib/bus'
import { folderUrl, total, type Group, type Repo } from '../../lib/github'

/** A repository drawn as a skyline: each building is a folder and each window is one real file. */
const KINDS = [['code', 'Code'], ['tests', 'Tests'], ['pages', 'Pages and styles'], ['other', 'Documents and settings']] as const
const CELL = 10

function Building({ g }: { g: Group }) {
  const n = total(g), cols = Math.max(3, Math.ceil(Math.sqrt(n / 1.7))), rows = Math.ceil(n / cols)
  // Filled from the ground up: code first, then tests, pages and the rest.
  const order = KINDS.flatMap(([k]) => Array<string>(g[k]).fill(k)), d: Record<string, string> = {}
  order.forEach((k, i) => { d[k] = (d[k] ?? '') + `M${(i % cols) * CELL} ${(rows - 1 - Math.floor(i / cols)) * CELL}h8v8h-8z` })
  return <svg viewBox={`0 0 ${cols * CELL - 2} ${rows * CELL - 2}`} style={{ width: `calc(${cols * CELL - 2} * var(--px))` }} aria-hidden="true">{Object.entries(d).map(([k, path]) => <path key={k} className={`k-${k}`} d={path} />)}</svg>
}
const words = (g: Group) => KINDS.filter(([k]) => g[k]).map(([k, label]) => `${g[k]} ${label.toLowerCase()}`).join(', ')

export function Skyline({ repo, name, large = false }: { repo: Repo; name: string; large?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const motion = useMotion()
  const [wait, setWait] = useState(false)
  const [at, setAt] = useState<Group | null>(null)
  // It builds itself once, the first time it is seen. Without JavaScript, or with motion paused, it is simply there.
  useEffect(() => {
    if (!motion || root.current!.getBoundingClientRect().top < innerHeight * .8) return
    setWait(true); const eye = new IntersectionObserver((es) => { if (es[es.length - 1].isIntersecting) { eye.disconnect(); setWait(false) } }, { threshold: .25 }); eye.observe(root.current!)
    return () => { eye.disconnect(); setWait(false) }
  }, [motion])
  const look = (g: Group | null) => { setAt(g); if (g) emit('inspect') }
  const sum = (k: (typeof KINDS)[number][0]) => repo.groups.reduce((a, g) => a + g[k], 0)
  return (
    <figure ref={root} className="skyline m-0" data-large={large} data-wait={wait} data-testid={`skyline-${name}`}>
      <div className="blocks">
        {repo.groups.map((g, i) => {
          const body = <><Building g={g} /><span className="label">{g.name}</span></>, style = { '--i': i } as React.CSSProperties
          return large && g.path
            ? <a key={g.path} className="tower" style={style} href={folderUrl(name, repo, g.path)} target="_blank" rel="noreferrer" onPointerEnter={() => look(g)} onPointerLeave={() => look(null)} onFocus={() => look(g)} onBlur={() => look(null)}>{body}<span className="sr-only">: {words(g)}. Opens the folder on GitHub in a new tab.</span></a>
            : <div key={g.path || 'rest'} className="tower" style={style}>{body}</div>
        })}
      </div>
      <figcaption>
        <ul className="legend">{KINDS.filter(([k]) => sum(k)).map(([k, label]) => <li key={k}><i className={`k-${k}`} />{sum(k)} {label.toLowerCase()}</li>)}</ul>
        {large && <p className="mt-2 min-h-[3.3em] text-base sm:min-h-[1.7em]">{at ? <><strong className="text-dark">{at.name}:</strong> {words(at)}</> : `Each square is one of the ${repo.files} files in the public repository. Choose a building to open that folder.`}</p>}
      </figcaption>
    </figure>
  )
}
