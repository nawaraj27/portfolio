import { useState } from 'react'
import { Demo, demo, Picks } from './demo'

const SAYS = ['The content comes first. It is plain, but it already reads in the right order.', 'The same content with spacing, type and colour. It looks finished, but the button does nothing yet.', 'Now it is made of components that share state. Press the buttons and the total follows.']
const ROWS = [{ id: 'A-12', name: 'Website design', sum: 1500 }, { id: 'A-13', name: 'Yearly hosting', sum: 900 }]

/** One small interface, taken from a rough layout to working components. */
export function Frontend() {
  const [stage, setStage] = useState(0)
  const [paid, setPaid] = useState<string[]>([])
  const live = stage === 2, due = ROWS.filter((r) => !paid.includes(r.id)).reduce((a, r) => a + r.sum, 0)
  const pay = (id: string) => { const next = paid.includes(id) ? paid.filter((p) => p !== id) : [...paid, id]; setPaid(next); demo(next.length === ROWS.length ? 'ok' : 'busy') }
  return (
    <Demo title="From rough layout to working page">
      <Picks label="Stage" items={[[0, 'HTML'], [1, '+ Tailwind CSS'], [2, '+ React']]} value={stage} onPick={(s) => { setStage(s); setPaid([]); demo(s === 2 ? 'ok' : 'busy') }} />
      <p className="mt-4 min-h-[3.3em]" aria-live="polite">{SAYS[stage]}</p>
      <div className="build" data-stage-of-build={stage} inert={!live}>
        <i className="tag">InvoiceList</i>
        <h4>Invoices</h4>
        <ul>{ROWS.map((r) => <li key={r.id}><i className="tag">InvoiceRow</i><span>{r.name}</span><span>Rs {r.sum.toLocaleString('en')}</span><button type="button" aria-pressed={paid.includes(r.id)} aria-label={`Mark ${r.name} as ${paid.includes(r.id) ? 'not paid' : 'paid'}`} onClick={() => pay(r.id)}>{paid.includes(r.id) ? 'Paid' : 'Mark paid'}</button></li>)}</ul>
        <p className="sum" aria-live="polite"><i className="tag">Total</i>{due ? `Rs ${due.toLocaleString('en')} to collect` : 'Everything is paid'}</p>
      </div>
    </Demo>
  )
}
