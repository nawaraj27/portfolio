import { Fragment, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { skills } from '../../content/portfolio'
import { emit } from '../../lib/bus'
import { demo } from './demo'
import { Backend } from './Backend'
import { Databases } from './Databases'
import { Frontend } from './Frontend'
import { Languages } from './Languages'
import { Meaning } from './Meaning'
import { Payments } from './Payments'
import { Tools } from './Tools'

const DEMOS: Record<(typeof skills)[number]['name'], ComponentType> = { Languages, Backend, Frontend, 'AI and ML': Meaning, Databases, Payments, Tools }

/** Every skill is listed; choosing a group shows it at work. On phones the demonstration opens under the chosen group. */
export function Skills() {
  const [at, setAt] = useState('Backend')
  const Show = DEMOS[at]
  // On phones the demonstration above closes when another opens, so the chosen row is kept where the visitor tapped it.
  const held = useRef<{ el: HTMLElement; top: number } | null>(null)
  useLayoutEffect(() => { const h = held.current; held.current = null; if (h) scrollBy({ top: h.el.getBoundingClientRect().top - h.top, behavior: 'instant' }) }, [at])
  const choose = (el: HTMLElement, name: string) => { if (name === at) return; held.current = { el, top: el.getBoundingClientRect().top }; setAt(name); demo('busy'); emit('skill', { name }) }
  return (
    <section id="skills" className="section" data-block aria-labelledby="skills-h">
      <div className="backdrop bg-cream" />
      <div className="content wrap pt-24 pb-28 lg:pt-32">
        <div className="open-air grid items-end gap-x-8 md:grid-cols-[1fr_20rem]">
          <div className="slab pb-8 md:pb-14">
            <h2 id="skills-h" className="h-section">What I work with</h2>
            <p className="lead mt-5">Choose one and see it do its job.</p>
          </div>
          <div className="stage h-52" data-place="skills" data-stage="skills" data-floor="0" />
        </div>
        <div className="card bench" data-anchor="skills">
          {skills.map((g, i) => (
            <Fragment key={g.name}>
              <button type="button" className="group-row" style={{ '--row': i + 1 } as React.CSSProperties} aria-expanded={at === g.name} aria-controls="skill-demo" onClick={(e) => choose(e.currentTarget, g.name)}>
                <span className="font-display text-2xl leading-tight">{g.name}</span><span className="text-base leading-snug">{g.items.join(', ')}</span>
              </button>
              {at === g.name && <div id="skill-demo" key="demo" className="bench-demo"><Show /></div>}
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}
