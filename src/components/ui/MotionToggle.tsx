import { setMotion, useMotion } from '../../hooks/useMotion'
import { Icon } from './Icon'

export function MotionToggle() {
  const on = useMotion()
  return (
    <button type="button" onClick={() => setMotion(!on)} aria-pressed={!on} title={on ? 'Pause character' : 'Play character'} data-testid="motion-toggle"
      className="inline-flex size-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-dark/40 text-base font-bold text-dark hover:bg-orange">
      <Icon name={on ? 'pause' : 'play'} size={18} />
      <span className="sr-only">{on ? 'Pause character' : 'Play character'}</span>
    </button>
  )
}
