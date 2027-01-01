import { useState } from 'react'
import { projects } from '../../content/portfolio'
import { motionOn } from '../../hooks/useMotion'
import { emit } from '../../lib/bus'
import { allRepos, month, repoOf, repoUrl } from '../../lib/github'
import { Icon } from '../ui/Icon'
import { Ridge } from '../ui/Ridge'
import { MatchScore } from './MatchScore'
import { Skyline } from './Skyline'

type Project = (typeof projects)[number]
type Props = { p: Project; open: boolean; toggle: (el: HTMLElement) => void }

function Facts({ p }: { p: Project }) {
  const r = repoOf(p.repo); if (!r) return null
  const facts = [r.languages.slice(0, 3).map((l) => l.name).join(', '), `Updated ${month(r.updated)}`, r.stars && `${r.stars} ${r.stars === 1 ? 'star' : 'stars'}`, r.forks && `${r.forks} ${r.forks === 1 ? 'fork' : 'forks'}`].filter(Boolean)
  return <p className="mt-4 text-base" data-testid="facts">{facts.join(' · ')}</p>
}
const Flow = ({ steps }: { steps: string[] }) => <ol className="flow m-0 max-w-sm list-none p-0" aria-label="How it works">{steps.map((s) => <li key={s}><span>{s}</span></li>)}</ol>
const Points = ({ p }: { p: Project }) => <ul className="m-0 list-none p-0">{p.points.map((t) => <li key={t} className="border-t border-sand py-2.5 text-dark">{t}</li>)}</ul>
const Stack = ({ p }: { p: Project }) => <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Built with">{p.stack.map((t) => <li key={t} className="chip">{t}</li>)}</ul>
/** Brings what just opened into view, moving the page no more than needed. */
const reveal = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'nearest', behavior: motionOn() ? 'smooth' : 'instant' }), 380)

function Actions({ p, open, toggle, more }: Props & { more: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <a className="btn btn-main" href={repoUrl(p.repo)} target="_blank" rel="noreferrer">View code<Icon name="arrow" size={18} /><span className="sr-only"> for {p.name} on GitHub (opens in a new tab)</span></a>
      <button type="button" className="btn btn-line" aria-expanded={open} aria-controls={`${p.id}-details`} onClick={(e) => { toggle(e.currentTarget.closest('article')!); if (!open) reveal(`${p.id}-details`) }}><Icon name={open ? 'minus' : 'plus'} size={18} />{open ? 'Show less' : more}<span className="sr-only"> about {p.name}</span></button>
    </div>
  )
}

function Featured(props: Props) {
  const { p, open } = props, r = repoOf(p.repo)
  return (
    <div className="duo" data-block><div className="scene" data-place={p.id} /><article className="card p-6 sm:p-9" data-projectcard aria-labelledby={`${p.id}-h`}>
      <div className={`inner grid gap-x-12 gap-y-10 ${r ? 'lg:grid-cols-[22rem_1fr]' : ''}`}>
        <div>
          <Flow steps={p.flow} />
          <h3 id={`${p.id}-h`} className="mt-7 text-4xl sm:text-5xl">{p.name}</h3>
          <p className="mt-2 font-semibold text-gold-ink">{p.kind}</p>
          <p className="mt-3 text-xl leading-snug text-dark">{p.summary}</p>
          <Facts p={p} />
          <div className="mt-6"><Stack p={p} /></div>
          <div className="mt-7"><Actions {...props} more="Try its scoring" /></div>
        </div>
        {r && <Skyline repo={r} name={p.repo} large />}
      </div>
      <div className="details" data-open={open} id={`${p.id}-details`}><div><div className="mt-9 border-t border-sand pt-8"><MatchScore branch={r?.branch ?? 'main'} /></div></div></div>
      <div className="mt-8 grid gap-x-8 md:grid-cols-3">{p.points.map((t) => <p key={t} className="border-t border-sand py-4 text-dark">{t}</p>)}</div>
    </article></div>
  )
}

function Card(props: Props) {
  const { p, open } = props, r = repoOf(p.repo)
  return (
    <div className="duo" data-block><div className="scene" data-place={p.id} /><article className="card flex flex-col p-6 sm:p-8" data-projectcard aria-labelledby={`${p.id}-h`}>
      <Flow steps={p.flow} />
      <h3 id={`${p.id}-h`} className="mt-7 text-3xl sm:text-4xl">{p.name}</h3>
      <p className="mt-1 font-semibold text-gold-ink">{p.kind}</p>
      <p className="mt-3 text-dark">{p.summary}</p>
      <Facts p={p} />
      {r && <div className="mt-6"><Skyline repo={r} name={p.repo} /></div>}
      <div className="details" data-open={open} id={`${p.id}-details`}><div><div className="pt-6"><Points p={p} /><div className="mt-4"><Stack p={p} /></div></div></div></div>
      <div className="mt-auto pt-7"><Actions {...props} more="How it works" /></div>
    </article></div>
  )
}

export function Projects() {
  const [open, setOpen] = useState<string | null>(null)
  const props = (p: Project): Props => ({ p, open: open === p.id, toggle: (el) => { const next = open !== p.id; setOpen(next ? p.id : null); emit('project', { el, open: next }) } })
  const [first, ...rest] = projects
  return (
    <section id="projects" className="section" aria-labelledby="projects-h">
      <div className="backdrop" style={{ background: 'linear-gradient(180deg, #f8c793, #f0ab69)' }}><Ridge color="var(--color-paper)" shape={1} /></div>
      <div className="content wrap pt-24 pb-28 lg:pt-32">
        <div className="head-row grid items-end gap-x-8 md:grid-cols-[1fr_24rem]">
          <div className="slab pb-4 md:pb-14">
            <h2 id="projects-h" className="h-section">AI projects</h2>
            <p className="lead mt-5 text-dark">The code is public, so you can look inside each one.</p>
          </div>
          <div className="stage h-52 lg:h-56" data-stage="projects" data-floor="0" />
        </div>
        <Featured {...props(first)} />
        <div className="rest mt-6 grid items-start gap-6 lg:mt-36 lg:grid-cols-2">{rest.map((p) => <Card key={p.id} {...props(p)} />)}</div>
        <p className="mt-10"><a className="btn btn-line" href={allRepos} target="_blank" rel="noreferrer"><Icon name="github" size={20} />All public repositories<span className="sr-only"> (opens in a new tab)</span></a></p>
      </div>
    </section>
  )
}
