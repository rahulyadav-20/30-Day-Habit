import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { programs, type ProgramSlug } from '@shared/config';
import { genders } from '@shared/forms';
import { tones } from '@shared/tones';
import { api, useLoad } from '../api';
import { Loading, Page } from '../components/Page';
import { SendWhatsApp, loginText, renewText, when } from './shared';

type Result = { ok: boolean; message: string; lines?: string[] };
type DayRow = { day: number; theme: string; lines: string[] | null };
type Order = { id: string; userId: string; phone: string | null; program: ProgramSlug; status: string; endsAt: string | null; ended: boolean; answers: { name: string; personName: string; gender?: keyof typeof genders | ''; situation: string; goal: string; struggle: string; tone: keyof typeof tones; personal?: string[][] } | null; draftError: string | null; warning: boolean; writing: boolean; per: number; days: DayRow[] };
const SLOTS = ['Morning', 'Afternoon', 'Night'];
const call = (path: string, method: string, body?: unknown) => api<Result>(path, method, body).catch((e) => ({ ok: false, message: e.message } as Result));

export function Review() {
  const { id } = useParams();
  const { data: o, error, reload } = useLoad<Order>(`/admin/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Result | null>(null);
  const [unsaved, setUnsaved] = useState<Record<number, boolean>>({});
  const go = useNavigate();
  const [fresh, setFresh] = useState(0); // makes the day editors take the new lines
  // while the AI writes, look again every few seconds
  const busyWriting = !!o && o.status === 'drafting' && o.writing;
  useEffect(() => {
    if (!busyWriting) return;
    const t = setInterval(() => void reload(), 2000);
    return () => { clearInterval(t); setFresh((n) => n + 1); };
  }, [busyWriting, reload]);
  if (!o) return <Loading error={error} />;

  const p = programs[o.program], a = o.answers, { status } = o;
  const written = o.days.filter((d) => d.lines).length, open = Object.values(unsaved).filter(Boolean).length;
  const run = async (action: string) => { setBusy(true); setMsg(await call(`/admin/orders/${o.id}/${action}`, 'POST')); await reload(); setBusy(false); };
  const remove = async () => {
    if (!window.confirm('Delete this plan, the customer’s answers and progress? This cannot be undone.')) return;
    const r = await call(`/admin/orders/${o.id}`, 'DELETE');
    if (r.ok) go('/admin/orders'); else setMsg(r);
  };
  return (
    <Page title="Review plan" style={{ '--c': p.color } as React.CSSProperties}>
      <p><Link to="/admin/orders">‹ All orders</Link></p>
      <h1>{a?.name ?? 'Deleted customer'}: {p.name}</h1>
      {o.warning && <p className="alert">This story has words that can mean someone is in danger. Speak with the customer before you continue.</p>}
      <div className="actions">
        <span>User ID: <b>{o.userId}</b></span>
        {status === 'delivered' && o.endsAt && <>
          <span className={o.ended ? 'bad' : undefined}>{o.ended ? 'Ended' : 'Ends'} on <b>{when(o.endsAt)}</b></span>
          <button className="btn small quiet" disabled={busy} onClick={() => window.confirm('Has the customer paid for another month?') && run('renew')}>Continue for next month</button>
          {(o.ended || Date.parse(o.endsAt) - Date.now() <= 5 * 864e5) && <SendWhatsApp phone={o.phone} label="Renewal message" text={renewText(a?.name, o.program, o.endsAt, o.ended)} />}
        </>}
        <button className="btn small quiet" disabled={busy} onClick={() => window.confirm('Make a new password? The old one stops working.') && run('password')}>New password</button>
        <button className="btn small danger" disabled={busy} onClick={remove}>Delete</button>
      </div>
      <form className="actions phone-row" key={o.phone ?? ''} onSubmit={async (e) => {
        e.preventDefault();
        const phone = new FormData(e.currentTarget).get('phone');
        setMsg(await call(`/admin/orders/${o.id}/phone`, 'PUT', { phone })); await reload();
      }}>
        <label>WhatsApp <input name="phone" type="tel" inputMode="tel" maxLength={30} defaultValue={o.phone ?? ''} /></label>
        <button className="btn small quiet">Save number</button>
        {o.phone && <SendWhatsApp quiet phone={o.phone} label="Chat" text={`Hi ${a?.name ?? ''}, `} />}
        {msg?.message.startsWith('New password: ') && <SendWhatsApp phone={o.phone} label="Send sign-in" text={loginText(o.userId, msg.message.slice('New password: '.length))} />}
      </form>
      {a && <dl className="story">
        {a.gender && <><dt>Gender</dt><dd>{genders[a.gender]}</dd></>}
        <dt>Situation</dt><dd>{a.situation}</dd><dt>Goal</dt><dd>{a.goal}</dd><dt>Hardest part</dt><dd>{a.struggle}</dd>
        <dt>Tone</dt><dd>{tones[a.tone]}</dd>{a.personName && <><dt>Their person</dt><dd>{a.personName}</dd></>}
      </dl>}
      {a && status !== 'refunded' && !busyWriting && <PersonalLines id={o.id} saved={a.personal ?? [[], [], []]} sp={o.program === 'sp'} delivered={status === 'delivered'} onSaved={async () => { await reload(); setFresh((n) => n + 1); }} blocked={open > 0} />}
      <div className="reviewbar">
        <p><b>{status === 'review' ? 'Read every day, then approve.' : status === 'delivered' ? 'Delivered. Edits here reach the customer the next time they open the plan.' : status === 'refunded' ? 'Refunded.' : busyWriting ? `Writing… ${written} of 30 days.` : `${written} of 30 days written. Use AI, or type the lines below.`}</b>
          {o.draftError && status !== 'review' && status !== 'delivered' && <span className="bad"> {o.draftError}</span>}</p>
        {(status === 'paid' || status === 'drafting') && <button className="btn" disabled={busy || busyWriting || open > 0} onClick={() => run('continue')}>{written ? 'Continue with AI' : 'Write with AI'}</button>}
        {(status === 'paid' || status === 'drafting') && written < 30 && <button className="btn quiet" disabled={busy || busyWriting || open > 0} onClick={async () => { await run('fill'); setFresh((n) => n + 1); }}>Fill with ready lines</button>}
        {status === 'review' && <span>Personal lines: <b>{(a?.personal ?? []).flat().length}</b></span>}
        {status === 'review' && <button className="btn" disabled={busy || open > 0} onClick={() => run('approve')}>{open ? `Save ${open} edited ${open === 1 ? 'day' : 'days'} first` : 'Approve for customer'}</button>}
        {msg && <p role="status" className={msg.ok ? 'good' : 'bad'}>{msg.message}</p>}
      </div>
      {a?.personName && <p>{'{name}'} becomes <b>{a.personName}</b> in the customer’s tracker.</p>}
      {!busyWriting && o.days.map((d) => <DayEditor key={`${o.id}-${d.day}-${fresh}`} id={o.id} row={d} per={o.per} status={status} onDirty={(v) => setUnsaved((u) => ({ ...u, [d.day]: v }))} onSaved={reload} />)}
    </Page>
  );
}

/** The lines written for this customer, one on each row. They are mixed into the plan when it is filled. */
function PersonalLines({ id, saved, sp, delivered, blocked, onSaved }: { id: string; saved: string[][]; sp: boolean; delivered: boolean; blocked: boolean; onSaved: () => unknown }) {
  const [text, setText] = useState(saved.map((l) => l.join('\n')));
  const [msg, setMsg] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = text.map((t) => t.split('\n').map((l) => l.trim()).filter(Boolean));
  const dirty = JSON.stringify(rows) !== JSON.stringify(saved);
  return (
    <section className="dayedit card personal">
      <h2>Personal lines <small>{rows.flat().length} of 15</small></h2>
      <p className="price">Write from their story: up to 5 lines for each time, one on each row. {delivered ? 'This customer already has the plan, so change the days below instead.' : 'Then press “Fill with ready lines”. Each line comes back every 5 days.'}{sp && ' Write {name} for their person.'}</p>
      <div className="slots">{SLOTS.map((s, j) => <div key={s}><h3>{s}</h3><textarea aria-label={`Personal lines, ${s}`} rows={6} value={text[j]} readOnly={delivered} disabled={busy} onChange={(e) => setText(text.map((t, k) => (k === j ? e.target.value : t)))} /></div>)}</div>
      {!delivered && <div className="actions">
        <button className="btn small" disabled={busy || !dirty || blocked} onClick={async () => {
          setBusy(true);
          const r = await call(`/admin/orders/${id}/personal`, 'PUT', { personal: rows });
          setMsg(r); if (r.ok) await onSaved(); setBusy(false);
        }}>Save personal lines</button>
        {msg && <span role="status" className={msg.ok ? 'good' : 'bad'}>{msg.message}</span>}
      </div>}
    </section>
  );
}

function DayEditor({ id, row, per, status, onDirty, onSaved }: { id: string; row: DayRow; per: number; status: string; onDirty: (v: boolean) => void; onSaved: () => unknown }) {
  const [lines, setLines] = useState(row.lines ?? Array<string>(per * 3).fill(''));
  const [saved, setSaved] = useState(lines);
  const [msg, setMsg] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = lines.some((l, i) => l !== saved[i]);
  const can = status !== 'refunded';
  const change = (i: number, v: string) => { const n = lines.map((l, k) => (k === i ? v : l)); setLines(n); onDirty(n.some((l, k) => l !== saved[k])); };
  const take = (n: string[]) => { setLines(n); setSaved(n); onDirty(false); };
  const act = async (path: string, method: string, body: unknown, after: (r: Result) => void) => { setBusy(true); const r = await call(`/admin/orders/${id}/days/${row.day}${path}`, method, body); setMsg(r); after(r); setBusy(false); };
  return (
    <section className="dayedit card">
      <h2>Day {row.day + 1} <small>{row.theme}</small></h2>
      <div className="slots">
        {SLOTS.map((s, j) => <div key={s}><h3>{s}</h3>{Array.from({ length: per }, (_, n) => <textarea key={n} aria-label={`Day ${row.day + 1}, ${s}, line ${n + 1}`} rows={3} value={lines[j * per + n]} readOnly={!can} disabled={busy} onChange={(e) => change(j * per + n, e.target.value)} />)}</div>)}
      </div>
      {can && <div className="actions">
        <button className="btn small" disabled={busy || !dirty} onClick={() => act('', 'PUT', { lines }, (r) => { if (r.ok) { take(lines.map((l) => l.trim())); void onSaved(); } })}>Save day</button>
        {status === 'review' && <button className="btn small quiet" disabled={busy} onClick={() => act('/rewrite', 'POST', undefined, (r) => { if (r.lines) take(r.lines); })}>{busy ? 'Working…' : 'Rewrite with AI'}</button>}
        {msg && <span role="status" className={msg.ok ? 'good' : 'bad'}>{msg.message}</span>}
      </div>}
    </section>
  );
}
