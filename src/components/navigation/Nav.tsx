import { useEffect, useState } from 'react'
import { nav, person } from '../../content/portfolio'
import { emit } from '../../lib/bus'
import { Icon } from '../ui/Icon'
import { MotionToggle } from '../ui/MotionToggle'

export function Nav() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  useEffect(() => {
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-45% 0px -50% 0px' })
    document.querySelectorAll('section[id]').forEach((s) => seen.observe(s))
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc)
    return () => { seen.disconnect(); removeEventListener('keydown', esc) }
  }, [])
  const go = (id: string) => { setOpen(false); emit('goto', { id }) }
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-brown/10 bg-cream">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <a href="#top" onClick={() => go('top')} className="pt-1 font-display text-2xl text-dark no-underline">{person.first}</a>
        <div className="flex items-center gap-2 lg:flex-row-reverse lg:gap-3">
        <MotionToggle />
        <nav aria-label="Main">
          <button type="button" className="grid size-11 cursor-pointer place-items-center rounded-full text-dark lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
            <Icon name={open ? 'close' : 'menu'} size={26} /><span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          </button>
          <ul id="menu" className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-16 m-0 list-none flex-col gap-1 border-b border-brown/10 bg-cream p-4 lg:static lg:flex lg:flex-row lg:border-0 lg:bg-transparent lg:p-0`}>
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} onClick={() => go(n.id)} aria-current={active === n.id ? 'true' : undefined}
                  className="block rounded-full px-4 pt-2 pb-1.5 text-lg font-semibold text-brown no-underline hover:bg-sand aria-[current]:bg-dark aria-[current]:text-cream lg:px-3 lg:text-base">{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        </div>
      </div>
    </header>
  )
}
