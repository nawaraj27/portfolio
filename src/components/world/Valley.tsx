import { useEffect, useRef, useState } from 'react'
import { onMotion, useMotion } from '../../hooks/useMotion'
import { asset } from '../../lib/asset'
import { emit, on } from '../../lib/bus'
import { endWorld, useWorld } from '../../lib/world'
import { Icon } from '../ui/Icon'
import { Ridge } from '../ui/Ridge'

/** The fixed window behind the page. A still picture of the village stands there until the 3D valley is ready. */
export function Valley() {
  const host = useRef<HTMLDivElement>(null), world = useWorld(), motion = useMotion()
  const [flying, setFlying] = useState(false)
  useEffect(() => {
    if (!world) return; let gone = false, stop = () => {}
    const go = () => { if (!gone) void import('../../world3d/mount').then((m) => (gone ? undefined : m.mountRealm(host.current!, onMotion, endWorld))).then((s) => { if (gone) s?.(); else if (s) stop = s }).catch((e) => { console.warn('The 3D valley could not start:', e); if (!gone) endWorld() }) }
    const idle = () => { 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 200) }
    document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }); return () => { gone = true; removeEventListener('load', idle); stop() }
  }, [world])
  // The opening flight can be left at any moment: by the button, or simply by using the page.
  useEffect(() => on('opened', (e) => setFlying(e.on)), [])
  useEffect(() => { if (!flying) return; const skip = () => emit('open', { skip: true }), key = (e: KeyboardEvent) => { if (!/^(Tab|Shift|Control|Alt|Meta)$/.test(e.key)) skip() }; addEventListener('wheel', skip, { passive: true }); addEventListener('touchmove', skip, { passive: true }); addEventListener('keydown', key); return () => { removeEventListener('wheel', skip); removeEventListener('touchmove', skip); removeEventListener('keydown', key) } }, [flying])
  return (
    <>
      <div id="realm" ref={host} aria-hidden="true" />
      <div id="tip" aria-hidden="true" />
      {flying && motion && <button type="button" className="skip-flight btn btn-solid" data-testid="skip-opening" onClick={() => emit('open', { skip: true })}>Skip the opening<Icon name="next" size={18} /></button>}
    </>
  )
}

type Vista = { id: string; place: string; from: string; next: string; shape?: 0 | 1; title: string; text: string; game: string; play: string }
/** An opening between two sections where only the valley shows, with a game to play there. Without 3D, the painted valley stands in. */
export function Vista({ id, place, from, next, shape = 0, title, text, game, play }: Vista) {
  const world = useWorld(), motion = useMotion()
  return (
    <div className="valley" data-valley={id} data-block style={{ '--from': from, '--next': next } as React.CSSProperties}>
      <div className="painted" aria-hidden="true">{['far', 'mid', 'hill', 'front'].map((k) => <img key={k} src={asset(`landscape/${k}-s.webp`)} alt="" loading="lazy" decoding="async" />)}<Ridge color={next} shape={shape} /></div>
      <div className="scene" data-place={place} />
      {world && <div className="wrap"><div className="slab vista"><h2 className="text-3xl sm:text-4xl">{title}</h2><p className="mt-2">{text}</p>{motion && <div className="mt-4 flex flex-wrap gap-3"><Play id={game}>{play}</Play><button type="button" className="btn btn-line" onClick={() => emit('play', {})}>All games</button></div>}</div></div>}
    </div>
  )
}
/** Starts a game. Shown only once the valley is there to play in. */
export function Play({ id, children, className = 'btn btn-main' }: { id?: string; children: React.ReactNode; className?: string }) {
  const world = useWorld(), motion = useMotion(), [ready, setReady] = useState(false)
  useEffect(() => { if (document.querySelector('#realm[data-ready]')) setReady(true); return on('realm', () => setReady(true)) }, [])
  return world && motion ? <button type="button" className={className} data-game={id ?? 'all'} disabled={!ready} onClick={() => emit('play', { id })}><Icon name="play" size={18} />{children}</button> : null
}
/** Back to the start: the camera flies home over the whole valley. */
export const ToTop = ({ className = 'btn btn-main' }: { className?: string }) => <a href="#top" className={`${className} to-top`} onClick={() => emit('goto', { id: 'top' })}><span className="up"><Icon name="arrow" size={20} /></span>Back to top</a>
