import { useEffect, useRef, useState } from 'react'
import { agentDemos, agentNodes, agents, type AgentNode } from '../../content/portfolio'
import { useMotion } from '../../hooks/useMotion'
import { emit } from '../../lib/bus'
import { Icon } from '../ui/Icon'

/** Where each part sits, in percent: first for wide screens, then for phones. */
const AT: Record<AgentNode, [number, number, number, number]> = { ask: [8.5, 50, 50, 8], plan: [29, 50, 50, 29], search: [50, 18, 24, 51], tool: [50, 82, 76, 51], check: [71, 50, 50, 73], answer: [91.5, 50, 50, 93] }
const EDGES: [AgentNode, AgentNode][] = [['ask', 'plan'], ['plan', 'search'], ['plan', 'tool'], ['search', 'tool'], ['search', 'check'], ['tool', 'check'], ['check', 'answer'], ['check', 'plan']]
const line = (a: AgentNode, b: AgentNode, o: 0 | 2) => {
  const [x1, y1, x2, y2] = [AT[a][o], AT[a][o + 1], AT[b][o], AT[b][o + 1]]
  if (a === 'check' && b === 'plan') return o ? `M${x1} ${y1} C 4 ${y1 + 4}, 4 ${y2 - 4}, ${x2} ${y2}` : `M${x1} ${y1} L ${x2} ${y2}`
  if (o) return `M${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`
  return `M${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`
}

export function Agents() {
  const motion = useMotion()
  const [demo, setDemo] = useState(0)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const map = useRef<HTMLDivElement>(null)
  const { steps } = agentDemos[demo], now = steps[step], before = steps[step - 1], end = step === steps.length - 1

  // Starts by itself the first time it is seen, unless the visitor prefers stillness.
  useEffect(() => {
    if (!motion) { setPlaying(false); return }
    const eye = new IntersectionObserver((es) => { const e = es[es.length - 1]; if (e.isIntersecting) { eye.disconnect(); setPlaying(true) } }, { threshold: .6 }); eye.observe(map.current!); return () => eye.disconnect()
  }, [motion])
  useEffect(() => { if (!playing) return; if (end) { setPlaying(false); return } const t = setTimeout(() => setStep((s) => s + 1), 2100); return () => clearTimeout(t) }, [playing, step, end, demo])
  useEffect(() => { if (step) emit('agent', { state: end ? 'done' : now.at === 'plan' || now.at === 'check' ? 'think' : 'work', at: now.at }) }, [step, demo])

  const hot = (a: AgentNode, b: AgentNode) => !!before && ((before.at === a && now.at === b) || (before.at === b && now.at === a && !EDGES.some(([p, q]) => p === b && q === a)))
  const paths = (o: 0 | 2) => EDGES.map(([a, b]) => <path key={a + b} d={line(a, b, o)} data-back={a === 'check' && b === 'plan' ? '' : undefined} data-hot={hot(a, b)} />)
  const choose = (i: number) => { setDemo(i); setStep(0); setPlaying(motion) }
  return (
    <section id="agents" className="section" data-block aria-labelledby="agents-h">
      <div className="backdrop bg-dark" />
      <div className="content wrap pt-24 pb-28 lg:pt-32">
        <div className="open-air grid items-end gap-x-8 md:grid-cols-[1fr_22rem]">
          <div className="slab dark pb-8 md:pb-14">
            <h2 id="agents-h" className="h-section text-cream">AI agents and automation</h2>
            <p className="lead mt-5 text-sand">{agents.intro}</p>
          </div>
          <div className="stage h-56" data-place="agents" data-stage="agents" data-floor="0" />
        </div>
        <div className="overflow-hidden rounded-[1.25rem] bg-[#2f231a] ring-1 ring-cream/10" data-anchor="flow">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream/10 p-3 sm:px-5">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Choose a task">
              {agentDemos.map((d, i) => <button key={d.id} type="button" aria-pressed={i === demo} onClick={() => choose(i)} className="min-h-11 cursor-pointer rounded-full px-4 pt-0.5 text-base font-semibold text-sand hover:bg-cream/10 aria-pressed:bg-cream aria-pressed:text-dark">{d.name}</button>)}
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-solid" onClick={() => { if (end) { setStep(0); setPlaying(true) } else setPlaying(!playing) }}><Icon name={playing ? 'pause' : end ? 'replay' : 'play'} size={18} />{playing ? 'Pause' : end ? 'Run again' : 'Run'}</button>
              <button type="button" className="btn text-cream hover:bg-cream/10" disabled={end} style={{ opacity: end ? .45 : 1 }} onClick={() => { setPlaying(false); setStep(step + 1) }}>Next step<Icon name="next" size={18} /></button>
            </div>
          </div>
          <div className="grid lg:grid-cols-[1fr_20rem]">
            <div ref={map} className="agent-map m-4 sm:m-6">
              <svg className="wide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{paths(0)}</svg>
              <svg className="tall" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{paths(2)}</svg>
              {agentNodes.map((n) => {
                const [x, y, mx, my] = AT[n.id], state = now.at === n.id ? 'now' : steps.slice(0, step).some((s) => s.at === n.id) ? 'seen' : 'idle'
                return <div key={n.id} className="agent-node" data-node={n.id} data-state={state} style={{ '--x': `${x}%`, '--y': `${y}%`, '--mx': `${mx}%`, '--my': `${my}%` } as React.CSSProperties}><p className="text-lg font-bold">{n.name}</p><p className="mt-0.5 text-[.95rem] opacity-85">{n.role}</p></div>
              })}
            </div>
            <div className="min-h-76 sm:min-h-56 border-t border-cream/10 p-6 text-cream lg:border-t-0 lg:border-l" aria-live="polite" data-testid="agent-step">
              <p className="text-base text-orange">Step {step + 1} of {steps.length}</p>
              <h3 className="mt-1 text-3xl text-cream">{agentNodes.find((n) => n.id === now.at)!.name}</h3>
              <p className="mt-3 text-lg">{now.says}</p>
              {now.code && <code className="mt-4 block rounded-lg bg-dark px-4 py-3 text-[.95rem] break-words text-orange">{now.code}</code>}
            </div>
          </div>
        </div>
        <div className="slab dark under"><p className="mt-4 text-base text-sand">This is a scripted walkthrough with sample data. No AI model runs on this page.</p>
        <dl className="mt-16 mb-0 grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {agents.groups.map((g) => <div key={g.name}><dt className="font-display text-2xl text-orange">{g.name}</dt><dd className="m-0 mt-3">{g.items.map((i) => <p key={i} className="py-1 text-cream">{i}</p>)}</dd></div>)}
        </dl></div>
      </div>
    </section>
  )
}
