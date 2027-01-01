import { useEffect, useState } from 'react'
import { useMotion } from '../../hooks/useMotion'
import { demo, type Mood } from './demo'

/** Plays a short sequence once: -1 is before the start. Visitors who pause motion go straight to the end, with every step written out. */
export function useSteps(moods: Mood[], ms = 1050) {
  const motion = useMotion()
  const [at, setAt] = useState(-1)
  const last = moods.length - 1, running = at >= 0 && at < last
  useEffect(() => { if (at < 0) return; demo(moods[at]); if (at >= last) return; const t = setTimeout(() => setAt(at + 1), ms); return () => clearTimeout(t) }, [at, last])
  return { at, running, start: () => setAt(motion ? 0 : last), reset: () => setAt(-1) }
}
