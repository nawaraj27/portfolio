/** Measures the page so the character can stand on it. All values are document pixels. */
export type Box = { x: number; y: number; w: number; h: number }
export type StageBox = Box & { scale: number }

export function boxOf(el: Element): Box {
  const r = el.getBoundingClientRect()
  return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }
}

export function measureStages() {
  const out: Record<string, StageBox> = {}
  document.querySelectorAll<HTMLElement>('[data-stage]').forEach((el) => {
    const b = boxOf(el)
    const scale = b.h / Number(el.dataset.units ?? 10)
    // data-floor lifts the ground line so the front of the terrace fits inside the stage.
    out[el.dataset.stage!] = { ...b, h: b.h - Number(el.dataset.floor ?? 0.5) * scale, scale }
  })
  return out
}

/** Calls back whenever the page reflows: resize, fonts, or a card opening. */
export function watchLayout(fn: () => void) {
  const page = document.getElementById('page')!
  const ro = new ResizeObserver(fn)
  ro.observe(page)
  page.querySelectorAll('[data-stage], [data-projectcard], [data-anchor]').forEach((e) => ro.observe(e))
  addEventListener('resize', fn)
  document.fonts?.ready.then(fn)
  return () => { ro.disconnect(); removeEventListener('resize', fn) }
}
