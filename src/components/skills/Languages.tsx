import { useState } from 'react'
import { Demo, demo, Picks } from './demo'

const CODE = {
  Python: 'total = sum(i.total for i in invoices if i.paid)', Go: 'total := 0\nfor _, i := range invoices {\n    if i.Paid {\n        total += i.Total\n    }\n}',
  JavaScript: 'const total = invoices\n  .filter((i) => i.paid)\n  .reduce((sum, i) => sum + i.total, 0)', SQL: 'SELECT SUM(total)\nFROM invoices\nWHERE paid = true;',
}
type L = keyof typeof CODE
export function Languages() {
  const [l, setL] = useState<L>('Python')
  return (
    <Demo title="One question, four languages">
      <p>Add up every invoice that has been paid. The thinking stays the same and the words change.</p>
      <div className="mt-4"><Picks label="Language" items={(Object.keys(CODE) as L[]).map((k) => [k, k] as const)} value={l} onPick={(k) => { setL(k); demo('busy') }} /></div>
      <pre className="code mt-4 min-h-[12.5em]" aria-live="polite">{CODE[l]}</pre>
    </Demo>
  )
}
