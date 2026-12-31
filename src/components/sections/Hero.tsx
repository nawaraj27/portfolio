import { useEffect, useState } from 'react'
import { person } from '../../content/portfolio'
import { useMotion } from '../../hooks/useMotion'
import { emit, on } from '../../lib/bus'

export function Hero() {
  const motion = useMotion()
  const [hello, setHello] = useState<'hidden' | 'ask' | 'done'>('hidden')
  useEffect(() => on('helloReady', () => setHello((h) => (h === 'hidden' ? 'ask' : h))), [])
  return (
    <section id="top" className="section" aria-label="Introduction">
      <div className="backdrop">
        <div className="absolute left-1/2 top-[7rem] size-[min(46rem,92vw)] -translate-x-1/2 rounded-full bg-orange/45" />
        <svg className="absolute inset-x-0 bottom-0 h-[46%] w-full text-sand" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path fill="currentColor" d="M0 210 170 90l120 95L470 40l190 160 130-85 170 120L1130 70l150 130 160-90v290H0z" />
          <path fill="#f7f0e3" opacity=".75" d="m470 40 62 52-38-8-26 20-24-22-34 14zM1130 70l56 48-34-6-22 18-24-20-32 12z" />
        </svg>
      </div>
      <div className="content relative min-h-[max(100svh,44rem)]">
        <div className="wrap relative z-2 pt-[clamp(11.5rem,27svh,17rem)] pb-[13rem] lg:pb-32 text-center">
          <div className="relative inline-block">
            <h1 className="name" data-anchor="name" data-testid="name">{person.first} <span className="block">{person.last}</span></h1>
            {hello === 'ask' && motion && (
              <button type="button" className="hello btn bg-rust top-0 max-sm:left-0 font-sans text-xl tracking-normal text-white hover:bg-dark sm:right-[12%]" style={{ translate: '0 calc(-100% - 2.2rem)' }}
                data-testid="hello" onClick={() => { setHello('done'); emit('hello') }}>Hello!</button>
            )}
          </div>
          <div className="mx-auto mt-6 max-w-lg" data-anchor="intro">
            <p className="text-2xl font-bold text-dark">{person.title}</p>
            <p className="mt-1 text-lg">Web applications, AI-powered tools and APIs, from {person.location}.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a href="#projects" className="btn btn-main" onClick={() => emit('goto', { id: 'projects' })}>See my projects</a>
              <a href="#contact" className="btn btn-line" onClick={() => emit('goto', { id: 'contact' })}>Get in touch</a>
            </div>
          </div>
        </div>
        <div className="stage hero-stage" data-stage="hero" data-units="3.55"></div>
      </div>
    </section>
  )
}
