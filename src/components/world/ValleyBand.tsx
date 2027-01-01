import { useEffect } from 'react'
import { onMotion } from '../../hooks/useMotion'
import { Ridge } from '../ui/Ridge'
import { asset } from '../../lib/asset'

/** An opening between two sections where the living valley shows through. Until the 3D arrives, or if it cannot, the painted valley stands in. */
export function ValleyBand({ id, from, next, shape = 0 }: { id: string; from: string; next: string; shape?: 0 | 1 }) {
  return (
    <div className="valley" data-valley={id} aria-hidden="true" style={{ '--from': from, '--next': next } as React.CSSProperties}>
      {['far', 'mid', 'hill', 'front'].map((k) => <img key={k} src={asset(`landscape/${k}-s.webp`)} alt="" loading="lazy" decoding="async" />)}
      <Ridge color={next} shape={shape} />
    </div>
  )
}
const canDraw = () => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c } catch { return false } }

/** Fetches the 3D code only once the page is painted, quiet, and a valley is getting close. */
export function LivingValley() {
  useEffect(() => {
    const bands = [...document.querySelectorAll<HTMLElement>('[data-valley]')]; let gone = false, stop = () => {}
    const start = () => { near.disconnect(); const go = () => { if (gone || !canDraw()) return; void import('../../world3d/mount').then((m) => { if (!gone) stop = m.mountValley(bands, onMotion) }).catch(() => {}) }; 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300) }
    const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) start() }, { rootMargin: '120% 0px' }); const arm = () => bands.forEach((b) => near.observe(b)); document.readyState === 'complete' ? arm() : addEventListener('load', arm, { once: true })
    return () => { gone = true; near.disconnect(); removeEventListener('load', arm); stop() }
  }, [])
  return null
}
