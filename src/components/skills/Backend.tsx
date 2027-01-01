import { useState } from 'react'
import { Demo, Picks, type Mood } from './demo'
import { useSteps } from './useSteps'

/** A request that hands slow work to a queue, so the visitor gets an answer at once. */
type At = 'web' | 'api' | 'redis' | 'worker' | 'db'
const PLACE: Record<At, [number, number, string, string]> = { web: [14, 24, 'Browser', 'sends a CV'], api: [50, 24, 'Django API', 'checks and replies'], redis: [86, 24, 'Redis', 'keeps the queue'], worker: [86, 76, 'Celery', 'does the slow work'], db: [50, 76, 'PostgreSQL', 'stores the result'] }
type Step = { to: At; says: string; code: string; mood: Mood }
const GOOD: Step[] = [
  { to: 'api', says: 'The CV and a login token arrive.', code: 'POST /api/resumes/', mood: 'busy' }, { to: 'redis', says: 'The token is valid, so the work joins the queue.', code: 'process_resume.delay(id)', mood: 'busy' },
  { to: 'web', says: 'The visitor gets an answer straight away.', code: '202 Accepted', mood: 'busy' }, { to: 'worker', says: 'A worker reads the CV in the background.', code: 'extract_text(cv)', mood: 'busy' },
  { to: 'db', says: 'The result is saved.', code: 'resume.save()', mood: 'busy' }, { to: 'web', says: 'The page asks again and shows the score.', code: '200 OK', mood: 'ok' },
]
const BAD: Step[] = [{ to: 'api', says: 'The CV and a login token arrive.', code: 'POST /api/resumes/', mood: 'busy' }, { to: 'web', says: 'The token has expired. Nothing behind the API was touched.', code: '401 Unauthorized', mood: 'bad' }]

function Run({ steps }: { steps: Step[] }) {
  const { at, running, start } = useSteps(steps.map((s) => s.mood)), here = at < 0 ? 'web' : steps[at].to, [x, y] = PLACE[here]
  return (
    <>
      <div className="net mt-5" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M14 24H86V76H50V24" /></svg>
        {(Object.keys(PLACE) as At[]).map((k) => <div key={k} className="net-node" data-on={here === k} style={{ left: `${PLACE[k][0]}%`, top: `${PLACE[k][1]}%` }}><b>{PLACE[k][2]}</b><span>{PLACE[k][3]}</span></div>)}
        <i className="packet" data-bad={at >= 0 && steps[at].mood === 'bad'} style={{ left: `${x}%`, top: `${y}%` }} />
      </div>
      <ol className="steps" aria-live="polite">{steps.map((s, i) => <li key={s.code + i} data-state={i < at ? 'done' : i === at ? 'now' : 'next'}><code>{s.code}</code><span>{s.says}</span></li>)}</ol>
      <button type="button" className="btn btn-main mt-5 self-start" disabled={running} onClick={start}>{at < 0 ? 'Send the request' : 'Send again'}</button>
    </>
  )
}
export function Backend() {
  const [token, setToken] = useState<'valid' | 'expired'>('valid')
  return <Demo title="What happens after “Upload”"><Picks label="Login token" items={[['valid', 'Valid token'], ['expired', 'Expired token']]} value={token} onPick={setToken} /><Run key={token} steps={token === 'valid' ? GOOD : BAD} /></Demo>
}
