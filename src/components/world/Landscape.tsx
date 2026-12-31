import { asset } from '../../lib/asset'
import { useEffect, useRef } from 'react'
import { useMotion } from '../../hooks/useMotion'

const LAYERS = [['far', .10], ['mid', .07], ['hill', .045], ['near', .02], ['front', 0]] as const

/** The Himalayan valley. Farther layers move less when the page scrolls, which gives real depth. Visitors who pause motion see it still. */
export function Landscape({ id, evening = false }: { id: string; evening?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const motion = useMotion()
  useEffect(() => {
    const el = root.current!, imgs = [...el.querySelectorAll<HTMLElement>('[data-depth]')]
    if (!motion) { imgs.forEach((i) => { i.style.transform = '' }); return }
    let raf = 0, seen = false
    const paint = () => { raf = 0; const r = el.getBoundingClientRect(), d = Math.max(0, evening ? r.bottom - innerHeight : -r.top); imgs.forEach((i) => { i.style.transform = `translate3d(0, ${(d * Number(i.dataset.depth) * (evening ? -1 : 2)).toFixed(1)}px, 0)` }) }
    const scroll = () => { if (seen && !raf) raf = requestAnimationFrame(paint) }
    const eye = new IntersectionObserver((es) => { const e = es[es.length - 1]; seen = e.isIntersecting; scroll() }); eye.observe(el); addEventListener('scroll', scroll, { passive: true })
    return () => { eye.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', scroll) }
  }, [motion, evening])
  return (
    <div ref={root} className="land" data-land={id} data-evening={evening ? '' : undefined} aria-hidden="true">
      <img className="cloud" src={asset('landscape/cloud-a.webp')} alt="" style={{ top: '9%', left: '-6%', width: 'max(34rem, 52%)', animationPlayState: motion ? 'running' : 'paused' }} loading={evening ? 'lazy' : undefined} />
      <img className="cloud" src={asset('landscape/cloud-b.webp')} alt="" style={{ top: '20%', right: '-8%', width: 'max(30rem, 46%)', animationDirection: 'alternate-reverse', animationPlayState: motion ? 'running' : 'paused' }} loading={evening ? 'lazy' : undefined} />
      <div className="land-box">
        {LAYERS.map(([k, depth]) => <img key={k} data-depth={depth} src={asset(`landscape/${k}.webp`)} srcSet={`${asset(`landscape/${k}-s.webp`)} 1400w, ${asset(`landscape/${k}.webp`)} 2560w`} sizes="max(100vw, 126svh)" alt="" loading={evening ? 'lazy' : undefined} decoding="async" fetchPriority={!evening && k === 'far' ? 'high' : undefined} />)}
      </div>
      {!evening && <div className="land-veil" />}
    </div>
  )
}
