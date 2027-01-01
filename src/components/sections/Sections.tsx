import { useEffect, useState } from 'react'
import { about, education, experience, person, sites } from '../../content/portfolio'
import { emit } from '../../lib/bus'
import { Icon } from '../ui/Icon'
import { Records } from './Records'
import { Landscape } from '../world/Landscape'
import { Play, ToTop } from '../world/Valley'

const External = () => <span className="sr-only"> (opens in a new tab)</span>

export function About() {
  return (
    <section id="about" className="section" data-block aria-labelledby="about-h">
      <div className="backdrop bg-paper" />
      <div className="content wrap grid items-center gap-x-20 gap-y-12 py-24 lg:grid-cols-[1fr_1.05fr] lg:py-32">
        <div className="slab">
          <h2 id="about-h" className="h-section">About me</h2>
          {about.map((p, i) => <p key={p} className={i ? 'mt-5 max-w-[56ch]' : 'mt-7 max-w-[46ch] text-xl leading-relaxed text-dark'}>{p}</p>)}
          <button type="button" className="btn btn-line mt-8" onClick={() => emit('poke', { id: 'about' })}>Say namaste</button>
        </div>
        <div className="stage h-[21rem] sm:h-[27rem] lg:h-[31rem]" data-place="about" data-stage="about" data-floor="0" />
      </div>
    </section>
  )
}

export function Websites() {
  return (
    <section id="websites" className="section" aria-labelledby="websites-h">
      <div className="backdrop bg-paper" />
      <div className="content wrap sites grid items-end gap-y-10 py-24 md:grid-cols-[1.25fr_1fr] lg:py-32">
        <div className="relative md:pb-10">
          <div className="slab head"><h2 id="websites-h" className="h-section">Live websites</h2>
          <p className="lead mt-5">Real sites, online now.</p></div>
          <ul className="card mt-9 list-none overflow-hidden p-0" data-anchor="sites">
            {sites.map((s) => (
              <li key={s.url} data-block className="border-b border-sand last:border-0">
                <div className="scene" data-place={s.place} />
                <a href={s.url} target="_blank" rel="noreferrer" onPointerEnter={(e) => emit('hoverCard', { el: e.currentTarget })} onPointerLeave={() => emit('hoverCard', null)}
                  className="group flex items-center justify-between gap-4 px-6 pt-5 pb-4 text-dark no-underline transition-colors hover:bg-sand sm:px-8">
                  <span className="min-w-0"><span className="block font-display text-2xl leading-tight sm:text-3xl">{s.name}</span><span className="site-what">{s.what}</span><span className="text-brown">{s.url.replace('https://', '')}</span></span>
                  <span className="shrink-0 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"><Icon name="arrow" size={28} /></span><External />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="stage h-[20rem] md:-ml-10 md:h-[31rem]" data-stage="websites" data-floor="0" />
      </div>
    </section>
  )
}

export function Experience() {
  return (
    <section id="experience" className="section" data-block aria-labelledby="experience-h">
      <div className="backdrop bg-dark"><div className="lamp" /></div>
      <div className="content wrap grid items-center gap-x-20 gap-y-12 py-24 lg:grid-cols-[1fr_1.15fr] lg:py-32">
        <div className="stage order-2 h-[21rem] lg:order-1 lg:h-[29rem]" data-place="experience" data-stage="experience" data-floor="0" />
        <div className="slab dark order-1 lg:order-2">
          <h2 id="experience-h" className="h-section text-cream">Experience</h2>
          <h3 className="mt-10 text-3xl text-orange">{experience.role}, {experience.company}</h3>
          <p className="mt-2 text-lg font-bold text-sand">{experience.duration}</p>
          <ul className="mt-5 list-none p-0 text-xl text-cream">{experience.points.map((x) => <li key={x} className="border-t border-cream/20 py-3">{x}</li>)}</ul>
          <Records />
        </div>
      </div>
    </section>
  )
}

export function Education() {
  return (
    <section id="education" className="section" data-block aria-labelledby="education-h">
      <div className="backdrop bg-sand" />
      <div className="content wrap py-24 lg:py-32">
        <div className="slab grid gap-x-16 gap-y-7 md:grid-cols-[1fr_1.4fr]">
          <h2 id="education-h" className="h-section">Education</h2>
          <div><h3 className="text-3xl">{education.degree}</h3>
          <p className="mt-3 text-xl">{education.school}, {education.place}</p>
          <p className="mt-1 text-lg font-bold text-dark">{education.years}</p></div>
        </div>
        <div className="stage mt-12 h-[17rem] md:h-[29rem]" data-place="education" data-stage="education" data-floor="0" />
      </div>
    </section>
  )
}

const ways = [
  { name: 'Call', value: person.phone, href: person.tel, icon: 'phone' }, { name: 'WhatsApp', value: person.phone, href: person.whatsapp, icon: 'chat', out: true },
  { name: 'Email', value: person.email, href: `mailto:${person.email}`, icon: 'mail' }, { name: 'GitHub', value: person.githubLabel, href: person.github, icon: 'github', out: true },
] as const

export function Contact() {
  return (
    <section id="contact" className="section" aria-labelledby="contact-h">
      <div className="backdrop"><Landscape id="contact" evening /></div>
      <div className="content pt-24 pb-[clamp(9rem,20vw,19rem)] lg:pt-28" data-block>
        <div className="wrap reach grid grid-cols-1 gap-x-16 lg:grid-cols-[1fr_30rem]">
          <div className="slab lg:pt-16">
            <h2 id="contact-h" className="text-[clamp(2.75rem,7vw,5.5rem)]">Let’s build something</h2>
            <p className="lead mt-6 text-dark">Tell me about your website, your AI idea or the work you want automated.</p>
          </div>
          <div>
            <div className="stage h-52 lg:h-56" data-place="contact" data-stage="contact" data-floor="0" />
            <address className="card not-italic" data-anchor="card">
              <div className="border-b border-sand px-6 py-5 sm:px-8"><p className="font-display text-3xl text-dark">{person.first} {person.last}</p><p className="mt-1">{person.title}, {person.location}</p></div>
              <ul className="m-0 list-none p-0">
                {ways.map((w) => (
                  <li key={w.name} className="border-b border-sand last:border-0">
                    <a href={w.href} {...('out' in w ? { target: '_blank', rel: 'noreferrer' } : {})} onPointerEnter={() => emit('reach')} className="group flex min-h-16 items-center gap-4 px-6 py-2.5 text-dark no-underline transition-colors hover:bg-sand sm:px-8">
                      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sand text-rust transition-colors group-hover:bg-paper"><Icon name={w.icon} size={20} /></span>
                      <span className="min-w-0"><span className="block text-base leading-tight text-brown">{w.name}</span><span className="block text-lg leading-snug [overflow-wrap:anywhere] font-semibold">{w.value}</span></span>
                      {'out' in w && <External />}
                    </a>
                  </li>
                ))}
              </ul>
            </address>
          </div>
        </div>
      </div>
      <div className="finale" data-block>
        <div className="scene" data-place="end" />
        <div className="wrap content"><div className="slab dark"><p className="font-display text-3xl text-cream sm:text-4xl">Thank you for walking the whole valley</p><p className="mt-2 text-sand">The lanterns are for everyone who came this far.</p><div className="mt-5 flex flex-wrap gap-3"><ToTop className="btn btn-solid" /><Play className="btn btn-light">Play a game</Play></div></div></div>
      </div>
      <footer className="relative z-2 bg-dark/98 py-8 text-cream max-md:pb-28"><div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2"><span>{person.first} {person.last}</span><span>{person.location}</span><ToTop className="btn btn-light foot-top" /></div></footer>
    </section>
  )
}

/** Call and WhatsApp within thumb's reach on phones. It steps aside at the top of the page and in the contact section. */
export function QuickContact() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const hidden = new Set<Element>(), eye = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? hidden.add(e.target) : hidden.delete(e.target))); setOn(!hidden.size) }, { threshold: .12 })
    document.querySelectorAll('#top, #contact').forEach((e) => eye.observe(e)); return () => eye.disconnect()
  }, [])
  return (
    <div className="quick md:hidden" data-on={on} data-testid="quick">
      <a className="btn btn-main" href={person.tel}><Icon name="phone" size={18} />Call</a>
      <a className="btn btn-solid" href={person.whatsapp} target="_blank" rel="noreferrer"><Icon name="chat" size={18} />WhatsApp<External /></a>
    </div>
  )
}
