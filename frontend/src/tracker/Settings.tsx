// The Settings tab: the guide, how Today looks, topics, reminders, look and backups.
import { SLOTS } from './content';
import { calendarText, download } from './files';
import { activeCats, autoCheckIn, todayIndex } from './model';
import { DAYS, TIMEFMT, dateStr, sanitize, type State, type Store } from './state';
import { useEffect, useState } from 'react';
import { Ic } from './ui';

type Props = {
  store: Store; finishEdit: () => void; wholeDay: boolean; setWholeDay: (on: boolean) => void; print: () => void; toast: (m: string, label?: string, run?: () => void) => void;
  onStartDate: (v: string) => void; reset: () => void; afterImport: () => void;
};

const Switch = ({ id, label, sub, checked, disabled, onChange }: { id: string; label: string; sub: string; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }) => (
  <label className="row" htmlFor={id}>
    <span>{label}<small className="rsub">{sub}</small></span>
    <input type="checkbox" className="switch" id={id} role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
  </label>
);

export function Settings({ store, finishEdit, wholeDay, setWholeDay, print, toast, onStartDate, reset, afterImport }: Props) {
  const { plan, state: s } = store, cats = activeCats(plan, s).length;
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3500); return () => clearTimeout(t); }, [armed]);

  const change = (f: (n: State) => void) => { finishEdit(); store.update(f); };
  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5e6) return toast('That file is too big to be a backup.');
    let clean: State | null = null;
    try { const j = JSON.parse(await file.text()); clean = sanitize(plan, j?.state && typeof j.state === 'object' ? j.state : j); } catch { /* not a backup */ }
    if (!clean) return toast('That file is not a valid backup.');
    const before = structuredClone(s);
    store.replace(clean); afterImport();
    toast('Backup loaded.', 'Undo', () => { store.replace(before); afterImport(); });
  }

  return (
    <section className="settings" aria-label="Customize">
      <a className="guide-link" href="/guide"><Ic d="📋" />Guide: what to do, old and new self, fear</a>

      <div className="caption group-title">Today screen</div>
      <div className="group">
        {!s.same && (
          <div className="row"><span>Group lines by</span>
            <div className="seg" id="viewSeg" role="group" aria-label="Group lines by">
              {(['topic', 'time'] as const).map((v) => <button type="button" key={v} aria-pressed={s.view === v} onClick={() => change((n) => { n.view = v; })}>{v === 'topic' ? 'By topic' : 'By time of day'}</button>)}
            </div>
          </div>
        )}
        <Switch id="allSw" label="Show the whole day" sub="Morning, afternoon and night lines together" checked={wholeDay} onChange={setWholeDay} />
      </div>

      <div className="caption group-title">Customize</div>
      <div className="group">
        <Switch id="sameSw" label="Same lines at every time" sub="Say the same lines at morning, afternoon, and night" checked={s.same} onChange={(on) => change((n) => { n.same = on; })} />
        <Switch id="quickSw" label="Quick mode" checked={s.quick} disabled={s.same}
          sub={s.same ? 'Not needed while "Same lines at every time" is on' : `Fewer lines: ${cats * 2} instead of ${cats * 3}`}
          onChange={(on) => change((n) => { n.quick = on; [0, 1, 2].forEach((j) => autoCheckIn(plan, n, Math.max(0, Math.min(DAYS - 1, todayIndex(n))), j)); })} />
        {plan.topics.some((t) => t.key === 'person') && (
          <label className="row" htmlFor="personSide"><span>Person's name</span><input type="text" id="personSide" placeholder="Their name" maxLength={40} autoComplete="off" value={s.person} onChange={(e) => store.update((n) => { n.person = e.target.value; })} /></label>
        )}
        <label className="row" htmlFor="start"><span>Start date</span><input type="date" id="start" value={s.start} onChange={(e) => e.target.value && onStartDate(e.target.value)} /></label>
        <button className="row danger" type="button" onClick={() => { if (!armed) return setArmed(true); setArmed(false); reset(); }}>
          {armed ? 'Tap again to clear check-ins, ticks and scores' : 'Reset progress'}
        </button>
      </div>

      <div className="caption group-title">Reminders</div>
      <div className="group">
        {SLOTS.map((slot, j) => (
          <label className="row" key={j} htmlFor={`rem${j}`}><span>{slot.label}</span>
            <input type="time" id={`rem${j}`} value={s.remind[j]} onChange={(e) => { const v = e.target.value; if (TIMEFMT.test(v)) store.update((n) => { n.remind[j] = v; }); }} />
          </label>
        ))}
        <button className="row go plain accent" type="button" onClick={() => { download('affirmation-reminders.ics', calendarText(s), 'text/calendar;charset=utf-8'); toast('Calendar file ready. Open it to add 3 daily reminders.'); }}>⏰ Add reminders to my calendar</button>
      </div>
      <p className="foot left">This downloads a calendar file with 3 daily alerts for your remaining days. Open it on your phone or computer to add them.</p>

      <div className="caption group-title">Look</div>
      <div className="group">
        <div className="row"><span>Appearance</span>
          <div className="seg" id="themeSeg" role="group" aria-label="Appearance">
            {(['auto', 'light', 'dark'] as const).map((v) => <button type="button" key={v} aria-pressed={s.theme === v} onClick={() => store.update((n) => { n.theme = v; })}>{v[0].toUpperCase() + v.slice(1)}</button>)}
          </div>
        </div>
        <div className="row"><span>Text size</span>
          <div className="seg" id="sizeSeg" role="group" aria-label="Text size">
            {['Small', 'Default', 'Large', 'Extra large'].map((label, v) => <button type="button" key={v} aria-label={label} aria-pressed={s.size === v} style={{ fontSize: 12 + v * 3 }} onClick={() => store.update((n) => { n.size = v; })}>A</button>)}
          </div>
        </div>
      </div>

      <div className="caption group-title">Print and backup</div>
      <div className="group">
        <button className="row go plain accent" type="button" onClick={print}><Ic d="🖨️" />Print this day</button>
        <button className="row go plain accent" type="button" onClick={() => { download(`affirmation-backup-${dateStr(new Date())}.json`, JSON.stringify({ app: 'affirmation-tracker', version: 1, exportedAt: new Date().toISOString(), state: s }, null, 1), 'application/json'); toast('Backup saved to your downloads.'); }}>💾 Export a backup</button>
        <label className="row go plain accent" htmlFor="importFile">📂 Import a backup</label>
        <input type="file" id="importFile" accept="application/json,.json" hidden onChange={importFile} />
      </div>
      <p className="foot">Tap a line to tick it, or tap ⋯ to favourite it or make it softer. Use Edit to write your own. Reset keeps your wins, favourites and edits. Your progress is saved to your account, so you can continue on any device.</p>
      <p className="foot"><a href="/my-plan">My plans and account</a></p>
      {(navigator as { standalone?: boolean }).standalone === false && <p className="foot">On iPhone: tap Share, then Add to Home Screen, to open it like an app.</p>}
    </section>
  );
}
