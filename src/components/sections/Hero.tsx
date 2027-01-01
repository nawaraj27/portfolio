import { useEffect, useState } from 'react'
import { person } from '../../content/portfolio'
import { Landscape } from '../world/Landscape'
import { useMotion } from '../../hooks/useMotion'
import { emit, on } from '../../lib/bus'
import { Play } from '../world/Valley'

export function Hero() {
  const motion = useMotion()
  const [hello, setHello] = useState(false)
  useEffect(() => on('helloReady', () => setHello(true)), [])
  return (
    <section id="top" className="section" data-block aria-label="Introduction">
      <div className="scene hero-scene" data-place="top" />
      <div className="backdrop"><Landscape id="hero" /></div>
      <div className="content relative min-h-[max(100svh,42rem)]">
        <div className="wrap relative z-2 pt-[clamp(14.5rem,31svh,21rem)] pb-[max(13rem,30svh)] lg:pb-40 text-center">
          <div className="relative inline-block">
            <h1 className="name" data-anchor="name" data-testid="name">{person.first} <span className="max-lg:block">{person.last}</span></h1>
            {hello && motion && <button type="button" className="hello btn btn-solid" data-testid="hello" onClick={() => emit('hello')}>Say hello</button>}
          </div>
          <div className="mx-auto mt-5 max-w-xl" data-anchor="intro">
            <p className="text-2xl font-bold text-dark sm:text-[1.75rem]">{person.title}</p>
            <p className="mt-1 text-xl text-dark">I build web applications, AI agents and APIs in {person.location}.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a href="#projects" className="btn btn-main" onClick={() => emit('goto', { id: 'projects' })}>See my projects</a>
              <a href="#contact" className="btn btn-line" onClick={() => emit('goto', { id: 'contact' })}>Get in touch</a>
              <Play className="btn btn-line">Play in the valley</Play>
            </div>
          </div>
        </div>
        <div className="stage hero-stage" data-stage="hero" data-units="7.7"></div>
      </div>
    </section>
  )
}
