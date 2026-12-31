import { setMotion, useMotion } from '../../hooks/useMotion'
import { Icon } from './Icon'

export function MotionToggle() {
  const on = useMotion()
  return (
    <button type="button" onClick={() => setMotion(!on)} aria-pressed={!on} data-testid="motion-toggle"
      className="inline-flex size-11 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-dark text-base font-bold text-dark hover:bg-orange xl:w-auto xl:px-4">
      <Icon name={on ? 'pause' : 'play'} size={18} />
      <span className="max-xl:sr-only xl:pt-0.5">{on ? 'Pause character' : 'Play character'}</span>
    </button>
  )
}
