import { useState } from 'react'
import { Demo, demo, Picks } from './demo'

type Row = { id: number; client: string; total: number; paid: boolean }
const ROWS: Row[] = [{ id: 1, client: 'Coffee shop', total: 1200, paid: true }, { id: 2, client: 'Bookshop', total: 800, paid: false }, { id: 3, client: 'Coffee shop', total: 2600, paid: false }, { id: 4, client: 'Travel office', total: 3100, paid: true }, { id: 5, client: 'Bookshop', total: 450, paid: false }]
const CLIENTS = ['Coffee shop', 'Travel office', 'Bookshop'], sumOf = (c: string) => ROWS.filter((r) => r.client === c).reduce((a, r) => a + r.total, 0)
const ASK = {
  all: { name: 'Show everything', sql: 'SELECT * FROM invoices;' }, where: { name: 'Who still owes?', sql: 'SELECT * FROM invoices\nWHERE paid = false;' },
  order: { name: 'Largest first', sql: 'SELECT * FROM invoices\nORDER BY total DESC;' }, group: { name: 'Total per client', sql: 'SELECT client, SUM(total) FROM invoices\nGROUP BY client ORDER BY SUM(total) DESC;' },
}
type Q = keyof typeof ASK
/** Where each row goes for a question. Rows that are not in the answer fade out where they stand. */
function slot(q: Q, r: Row) {
  if (q === 'where') return ROWS.filter((x) => !x.paid).indexOf(r)
  if (q === 'order') return [...ROWS].sort((a, b) => b.total - a.total).indexOf(r)
  if (q === 'group') return CLIENTS.indexOf(r.client)
  return ROWS.indexOf(r)
}
export function Databases() {
  const [q, setQ] = useState<Q>('all')
  return (
    <Demo title="Ask the table a question" note="Sample data. The rows move so you can follow where each answer comes from.">
      <Picks label="Question" items={(Object.keys(ASK) as Q[]).map((k) => [k, ASK[k].name] as const)} value={q} onPick={(k) => { setQ(k); demo(k === 'group' ? 'ok' : 'busy') }} />
      <pre className="code mt-4 min-h-[5.2em]" aria-live="polite">{ASK[q].sql}</pre>
      <div className="rows mt-4" role="table" aria-label="Invoices">
        {ROWS.map((r) => {
          const i = slot(q, r), first = ROWS.find((x) => x.client === r.client) === r, out = i < 0 || (q === 'group' && !first)
          return <div key={r.id} role="row" aria-hidden={out} data-out={out} style={{ transform: `translateY(${(i < 0 ? ROWS.indexOf(r) : i) * 100}%)` }}><span role="cell">{r.client}</span><span role="cell">{q === 'group' ? '' : r.paid ? 'paid' : 'unpaid'}</span><span role="cell" className="tabular-nums">{(q === 'group' ? sumOf(r.client) : r.total).toLocaleString('en')}</span></div>
        })}
      </div>
    </Demo>
  )
}
