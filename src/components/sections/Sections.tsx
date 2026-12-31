import { useState } from 'react'
import { about, education, experience, person, projects, sites, skills } from '../../content/portfolio'
import { emit } from '../../lib/bus'
import { Icon } from '../ui/Icon'

const External = () => <span className="sr-only"> (opens in a new tab)</span>

export function About() {
  return (
    <section id="about" className="section" aria-labelledby="about-h">
      <div className="backdrop bg-paper" />
      <div className="content wrap grid items-end gap-x-16 gap-y-8 pt-24 lg:grid-cols-[1.15fr_1fr]">
        <div className="pb-8 lg:pb-24">
          <h2 id="about-h" className="h-section">About me</h2>
          {about.map((p) => <p key={p} className="mt-6 max-w-[62ch] text-xl">{p}</p>)}
          <button type="button" className="btn btn-line mt-8" onClick={() => emit('poke', { id: 'about' })}>Say namaste</button>
        </div>
        <div className="stage h-[22rem] lg:h-[30rem]" data-stage="about" data-units="4.6" />
      </div>
    </section>
  )
}

export function Skills() {
  return (
    <section id="skills" className="section" aria-labelledby="skills-h">
      <div className="backdrop bg-cream" />
      <div className="content wrap pt-24 pb-28">
        <div className="grid items-end gap-8 md:grid-cols-[1fr_22rem]">
          <div className="pb-8 md:pb-14">
            <h2 id="skills-h" className="h-section">What I work with</h2>
            <p className="mt-4 max-w-[52ch] text-xl">The languages, frameworks and services I use to build and ship.</p>
          </div>
          <div className="stage h-64" data-stage="skills" data-units="3.4" />
        </div>
        <div className="grid gap-x-5 gap-y-20 md:grid-cols-6">
          {skills.map((g, i) => (
            <div key={g.name} data-skillcard onClick={(e) => emit('peek', { el: e.currentTarget })}
              className={`card p-6 sm:p-7 ${['md:col-span-3', 'md:col-span-3', 'md:col-span-2', 'md:col-span-4', 'md:col-span-2', 'md:col-span-2', 'md:col-span-2'][i]}`}>
              <h3 className="text-2xl">{g.name}</h3>
              <ul className="mt-4 flex list-none flex-wrap gap-2 p-0">
                {g.items.map((s) => <li key={s} className="chip" onPointerEnter={(e) => emit('skill', { el: e.currentTarget })} onPointerLeave={() => emit('skill', null)}>{s}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function ProjectCard({ p, open, toggle }: { p: (typeof projects)[number]; open: boolean; toggle: (el: HTMLElement) => void }) {
  return (
    <article className="card flex flex-col p-7" data-projectcard aria-labelledby={`${p.id}-h`} onPointerEnter={(e) => e.pointerType === 'mouse' && emit('hoverCard', { el: e.currentTarget })} onPointerLeave={() => emit('hoverCard', null)}
      onFocus={(e) => emit('hoverCard', { el: e.currentTarget })}>
      <p className="font-bold text-gold-ink">{p.kind}</p>
      <h3 id={`${p.id}-h`} className="mt-1 text-[2rem]">{p.name}</h3>
      <p className="mt-3">{p.summary}</p>
      <div className="details" data-open={open} id={`${p.id}-details`}>
        <div><ul className="mt-5 list-none border-t-2 border-sand p-0 pt-4">{p.features.map((f) => <li key={f} className="py-0.5 font-semibold text-dark">{f}</li>)}</ul></div>
      </div>
      <div className="mt-auto flex flex-wrap gap-3 pt-6">
        <button type="button" className="btn btn-main" aria-expanded={open} aria-controls={`${p.id}-details`} onClick={(e) => toggle(e.currentTarget.closest('article')!)}>
          <Icon name={open ? 'minus' : 'plus'} size={18} />{open ? 'Less' : 'Details'}<span className="sr-only"> about {p.name}</span>
        </button>
        <a className="btn btn-line" href={p.url} target="_blank" rel="noreferrer">Code <Icon name="arrow" size={18} /><span className="sr-only"> for {p.name} on GitHub</span><External /></a>
      </div>
    </article>
  )
}

export function Projects() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <section id="projects" className="section" aria-labelledby="projects-h">
      <div className="backdrop bg-orange" />
      <div className="content wrap pt-24 pb-28">
        <h2 id="projects-h" className="h-section">AI projects</h2>
        <p className="mt-4 max-w-[52ch] text-xl text-dark">Open one and I will come over for a closer look.</p>
        <div className="stage h-56 lg:h-60" data-stage="projects" data-units="3.3" data-floor="0" />
        <div className="grid items-start gap-x-6 gap-y-24 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} p={p} open={open === p.id} toggle={(el) => { const next = open !== p.id; setOpen(next ? p.id : null); emit('project', { el, open: next }) }} />
          ))}
        </div>
      </div>
    </section>
  )
}

export function Websites() {
  return (
    <section id="websites" className="section" aria-labelledby="websites-h">
      <div className="backdrop bg-paper" />
      <div className="content wrap grid items-end gap-x-10 pt-24 md:grid-cols-[1.5fr_1fr]">
        <div className="pb-4 md:pb-24">
          <h2 id="websites-h" className="h-section">Live websites</h2>
          <p className="mt-4 text-xl">Real sites, online now.</p>
          <ul className="card mt-8 list-none overflow-hidden bg-cream p-0" data-anchor="sites">
            {sites.map((s) => (
              <li key={s.url} className="border-b-2 border-sand last:border-0">
                <a href={s.url} target="_blank" rel="noreferrer" onPointerEnter={(e) => emit('hoverCard', { el: e.currentTarget })} onPointerLeave={() => emit('hoverCard', null)}
                  className="group flex items-center justify-between gap-4 px-6 pt-5 pb-4 text-dark no-underline transition-colors hover:bg-orange sm:px-8">
                  <span className="min-w-0"><span className="block font-display text-2xl leading-tight sm:text-3xl">{s.name}</span><span className="text-brown">{s.url.replace('https://', '')}</span></span>
                  <span className="shrink-0 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"><Icon name="arrow" size={28} /></span><External />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="stage h-[20rem] md:h-[27rem]" data-stage="websites" data-units="4.4" />
      </div>
    </section>
  )
}

export function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="experience-h">
      <div className="backdrop bg-dark"><div className="absolute bottom-10 size-[34rem] max-lg:left-1/2 max-lg:-translate-x-1/2 lg:left-[max(0rem,calc(50%-38rem))] rounded-full bg-brown" /></div>
      <div className="content wrap grid items-end gap-x-16 pt-24 lg:grid-cols-[1fr_1.1fr]">
        <div className="stage order-2 h-[21rem] lg:order-1 lg:h-[30rem]" data-stage="experience" data-units="3.9" />
        <div className="order-1 pb-6 lg:order-2 lg:pb-28">
          <h2 id="experience-h" className="h-section text-cream">Experience</h2>
          <h3 className="mt-10 text-3xl text-orange">{experience.role}, {experience.company}</h3>
          <p className="mt-2 text-lg font-bold text-sand">{experience.duration}</p>
          <ul className="mt-5 list-none p-0 text-xl text-cream">{experience.points.map((x) => <li key={x} className="border-t border-cream/20 py-3">{x}</li>)}</ul>
        </div>
      </div>
    </section>
  )
}

export function Education() {
  return (
    <section id="education" className="section" aria-labelledby="education-h">
      <div className="backdrop bg-sand" />
      <div className="content wrap grid items-end gap-x-16 pt-24 md:grid-cols-[1.3fr_1fr]">
        <div className="pb-4 md:pb-28">
          <h2 id="education-h" className="h-section">Education</h2>
          <h3 className="mt-10 text-3xl">{education.degree}</h3>
          <p className="mt-3 text-xl">{education.school}, {education.place}</p>
          <p className="mt-1 text-lg font-bold text-dark">{education.years}</p>
        </div>
        <div className="stage h-[19rem] md:h-[25rem]" data-stage="education" data-units="4.1" />
      </div>
    </section>
  )
}

export function Contact() {
  return (
    <section id="contact" className="section" aria-labelledby="contact-h">
      <div className="backdrop bg-cream"><div className="absolute left-1/2 top-24 size-[min(40rem,96vw)] -translate-x-1/2 rounded-full bg-orange/40" /></div>
      <div className="content pt-28">
        <div className="wrap text-center">
          <h2 id="contact-h" className="text-[clamp(3rem,9vw,7rem)]">Let’s build something</h2>
          <p className="mt-5 text-xl text-dark">Email is the best way to reach me.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a className="btn btn-main text-lg" href={`mailto:${person.email}`}><Icon name="mail" />{person.email}</a>
            <a className="btn btn-line text-lg" href={person.github} target="_blank" rel="noreferrer">GitHub <Icon name="arrow" size={18} /><External /></a>
          </div>
        </div>
        <div className="stage mt-6 h-[21rem] w-full" data-stage="contact" data-units="4.3" />
      </div>
      <footer className="relative z-2 bg-dark py-8 text-cream"><div className="wrap flex flex-wrap justify-between gap-2"><span>{person.first} {person.last}</span><span>{person.location}</span></div></footer>
    </section>
  )
}
