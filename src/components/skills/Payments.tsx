import { useEffect, useState } from 'react'
import { Demo, demo, Picks } from './demo'

/** Real HMAC-SHA256, calculated in the browser. The key is made up for this page. */
const KEY = 'a-key-only-for-this-page'
const text = (amount: number) => `amount=${amount},invoice=A-12`
async function sign(message: string) {
  const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)))))
}
export function Payments() {
  const [amount, setAmount] = useState(1500)
  const [sent, setSent] = useState(''), [ours, setOurs] = useState(''), [able, setAble] = useState(true)
  useEffect(() => { let on = true; if (!globalThis.crypto?.subtle) { setAble(false); return } void sign(text(1500)).then((s) => on && setSent(s)); return () => { on = false } }, [])
  useEffect(() => { let on = true; if (globalThis.crypto?.subtle) void sign(text(amount)).then((s) => on && setOurs(s)); return () => { on = false } }, [amount])
  const good = !!sent && sent === ours
  return (
    <Demo title="Is this payment real?" note="The signatures are calculated in your browser with a made-up key. No payment service is contacted.">
      <p>After a payment, the wallet sends a signed message. I calculate the signature again and compare, so a changed amount is caught.</p>
      <div className="mt-4"><Picks label="Message that arrives" items={[[1500, 'Original message'], [15, 'Someone edits the amount']]} value={amount} onPick={(v) => { setAmount(v); demo(v === 1500 ? 'ok' : 'bad') }} /></div>
      <pre className="code mt-4">{text(amount)}</pre>
      {able ? <>
        <dl className="sign"><dt>Signature that came with it</dt><dd>{sent || '…'}</dd><dt>Signature I calculate</dt><dd data-match={good}>{ours || '…'}</dd></dl>
        <p className="verdict" data-good={good} aria-live="polite" data-testid="verdict">{!ours || !sent ? 'Checking…' : good ? 'They match. The order is marked as paid.' : 'They do not match. The payment is refused.'}</p>
      </> : <p className="mt-4">This browser cannot calculate signatures on an insecure page.</p>}
    </Demo>
  )
}
