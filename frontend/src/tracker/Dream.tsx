// The My Dream tab, and the two small things it adds to Today. Everything here is private to the customer.
import { useState } from 'react';
import { Board } from './Board';
import { MOODS, WEEK_DAYS, weekStart } from './model';
import { DAYS, type Store, type Week } from './state';
import { Ic } from './ui';

const EMPTY: Week = { wish: '', block: '', then: '', action: '', done: false };

function Field({ id, label, value, max, rows = 2, hint, save }: { id: string; label: string; value: string; max: number; rows?: number; hint?: string; save: (v: string) => void }) {
  return (
    <label className="dr-field" htmlFor={id}><span>{label}</span>
      <textarea id={id} rows={rows} maxLength={max} placeholder={hint} value={value} onChange={(e) => save(e.target.value)} />
    </label>
  );
}

export function Scale({ label, value, pick, faces }: { label: string; value: number; pick: (v: number) => void; faces?: readonly string[] }) {
  return (
    <div className={`dr-scale${faces ? ' faces' : ''}`} role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((v) => <button type="button" key={v} aria-label={faces ? MOODS[v - 1][1] : `${v} of 5`} aria-pressed={value === v} onClick={() => pick(v)}>{faces ? faces[v - 1] : v}</button>)}
    </div>
  );
}

/** Today: one tap for the mood, then one line that leads to the dream */
export function DreamToday({ store, day, open }: { store: Store; day: number; open: () => void }) {
  const s = store.state, week = s.weeks[weekStart(day)];
  return (
    <section className="dr-today" aria-label="My mood and my dream">
      <div className="dr-mood"><b>My mood</b><Scale label="My mood" faces={MOODS.map((m) => m[0])} value={s.mood[day] ?? 0} pick={(v) => store.update((n) => { if (n.mood[day] === v) delete n.mood[day]; else n.mood[day] = v; })} /></div>
      <button type="button" className="dr-line" onClick={open}>
        <span><Ic d="✨" />{s.dream.what.trim() || 'Write your dream'}</span>
        {!!week?.action.trim() && <small>{week.done ? '✓ ' : 'This week: '}{week.action}</small>}
      </button>
    </section>
  );
}

export function Card({ id, icon, title, sub, children }: { id: string; icon: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="dr-card" id={id}>
      <header className="dm-head"><i aria-hidden="true"><Ic d={icon} /></i><div><h3>{title}</h3>{sub && <p>{sub}</p>}</div></header>
      {children}
    </section>
  );
}

export function Dream({ store, day, active, report }: { store: Store; day: number; active: boolean; report: () => void }) {
  const s = store.state, from = weekStart(day), week = s.weeks[from] ?? EMPTY, no = WEEK_DAYS.indexOf(from) + 1;
  const [pictures, setPictures] = useState(0);
  const note = (i: number, v: string) => store.update((n) => { if (v.trim()) n.future[i] = v; else delete n.future[i]; });
  const plan = (change: Partial<Week>) => store.update((n) => {
    const next = { ...(n.weeks[from] ?? EMPTY), ...change };
    if ([next.wish, next.block, next.then, next.action].some((v) => v.trim())) n.weeks[from] = next; else delete n.weeks[from];
  });
  const steps = [
    ['dmHero', 'Dream', !!s.dream.what.trim()], ['dmBoard', 'Picture', pictures > 0], ['dmFuture', 'Story', !!s.future[0]],
    ['dmPlan', 'Plan', !!week.action.trim()], ['dmClose', 'Score', !!s.close[from]],
  ] as const;
  const done = steps.filter((x) => x[2]).length;
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  return (
    <div className="dream">
      <section className="dm-hero" id="dmHero">
        <h3>My dream</h3>
        <Field id="drWhat" label="My dream is…" max={300} hint="Write it here…" value={s.dream.what} save={(v) => store.update((n) => { n.dream.what = v; })} />
        <Field id="drWhy" label="Why it matters to me" max={300} hint="Because…" value={s.dream.why} save={(v) => store.update((n) => { n.dream.why = v; })} />
      </section>

      <nav className="dm-steps" aria-label="My dream steps">
        <b>{done === steps.length ? 'All done this week' : `${done} of ${steps.length} done`}</b>
        <ol>{steps.map(([id, label, ok], i) => <li key={id}><button type="button" className={ok ? 'ok' : ''} aria-label={`${label}${ok ? ', done' : ''}`} onClick={() => go(id)}><i>{ok ? '✓' : i + 1}</i>{label}</button></li>)}</ol>
      </nav>

      <Board planId={store.plan.id} active={active} count={setPictures} />

      <Card id="dmFuture" icon="🔮" title="Future self" sub="Take 5 minutes. Write as if it is already a normal day.">
        <Field id="drFuture" label="One day in my life when my dream is true" rows={5} max={2000} value={s.future[0] ?? ''} hint="I wake up and…" save={(v) => note(0, v)} />
        {day >= 14 && <Field id="drNote15" label="Day 15: I read it again. What feels closer?" max={600} value={s.future[14] ?? ''} save={(v) => note(14, v)} />}
        {day >= 29 && <Field id="drNote30" label="Day 30: What changed in me?" max={600} value={s.future[29] ?? ''} save={(v) => note(29, v)} />}
      </Card>

      <Card id="dmPlan" icon="🎯" title={`My plan for week ${no}`} sub="Dreaming helps more when you also see what may stop you.">
        <ol className="dm-plan">
          <li><Field id="drWish" label="My wish this week" max={200} value={week.wish} save={(v) => plan({ wish: v })} /></li>
          <li><Field id="drBlock" label="What may stop me" max={200} value={week.block} save={(v) => plan({ block: v })} /></li>
          <li><Field id="drThen" label="If that happens, I will…" max={200} value={week.then} save={(v) => plan({ then: v })} /></li>
          <li><Field id="drAction" label="One small action" max={140} value={week.action} save={(v) => plan({ action: v })} /></li>
        </ol>
        {!!week.action.trim() && <button type="button" className="dr-done" aria-pressed={week.done} onClick={() => plan({ done: !week.done })}>{week.done ? '✓ Done' : 'Mark my action done'}</button>}
      </Card>

      <Card id="dmClose" icon="🧭" title="How close do I feel to my dream?" sub={`Week ${no}. Tap one number.`}>
        <Scale label="How close do I feel to my dream?" value={s.close[from] ?? 0} pick={(v) => store.update((n) => { n.close[from] = v; })} />
        <div className="dm-ends" aria-hidden="true"><span>Far</span><span>Very close</span></div>
        <Bars values={WEEK_DAYS.map((d) => s.close[d] ?? 0)} names={WEEK_DAYS.map((_, i) => `W${i + 1}`)} label="Closeness by week" />
      </Card>

      <Card id="dmMood" icon="🌈" title="My mood over 30 days" sub="Tap a face on Today to add one.">
        <Bars values={Array.from({ length: DAYS }, (_, i) => s.mood[i] ?? 0)} label="Mood by day" />
      </Card>

      <button type="button" className="sheet-btn" onClick={report}><Ic d="📄" />See my 30-day report</button>
      <p className="foot">Only you can see this page. Nothing is sent unless you press share.</p>
    </div>
  );
}

export function Bars({ values, names, label }: { values: number[]; names?: string[]; label: string }) {
  return (
    <div className="dr-bars" role="img" aria-label={`${label}: ${values.map((v, i) => `${names?.[i] ?? i + 1} ${v || 'none'}`).join(', ')}`}>
      {values.map((v, i) => <span key={i}><i style={{ height: `${v * 20}%` }} />{names && <small>{names[i]}</small>}</span>)}
    </div>
  );
}
