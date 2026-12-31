// Practice mode: one affirmation at a time, full screen.
import { useEffect, useRef, useState } from 'react';
import { HEART, FEATHER, SLOTS } from './content';
import { autoCheckIn, activeCats, editKey, labelOf, lineNumbers, lineText, tickKey, topicOf } from './model';
import type { Store } from './state';
import { Ic, buzz, speak, speechOK, stopSpeech } from './ui';

export function Practice({ store, day, startAt, close }: { store: Store; day: number; startAt: number; close: () => void }) {
  const { plan, state: s } = store;
  const [time, setTime] = useState(startAt), [at, setAt] = useState(0);
  // different lines per time: the lines of this time; same set at every time: all of the day's lines
  const items = activeCats(plan, s).flatMap((c) => (s.same ? [0, 1, 2] : [time]).flatMap((j) => lineNumbers(s).map((n) => ({ c, j, n }))));
  const i = Math.min(at, items.length - 1), it = items[i];
  const k = tickKey(day, it.c, it.j, it.n), text = lineText(plan, s, day, it.c, it.j, it.n);
  const ticked = !!s.ticks[k], fav = !!s.fav[k], soft = !!s.soft[k];
  const root = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null), swipe = useRef<number | null>(null);
  const step = (d: number) => setAt((v) => Math.max(0, Math.min(items.length - 1, Math.min(v, items.length - 1) + d)));

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    next.current?.focus();
    return () => { document.body.style.overflow = ''; stopSpeech(); opener?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Tab') trapTab(e, root.current!);
    };
    document.addEventListener('keydown', keys);
    return () => document.removeEventListener('keydown', keys);
  });

  // Next means "I said it": it ticks the line, then moves on. The last one also checks the time of day in.
  function said() {
    const last = i === items.length - 1;
    store.update((n) => {
      n.ticks[k] = true;
      autoCheckIn(plan, n, day, it.j);
      if (last && !n.days[day][time]) { n.days[day][time] = true; buzz(12); }
    });
    if (last) close(); else step(1);
  }
  function tick() {
    store.update((n) => { if (ticked) delete n.ticks[k]; else { n.ticks[k] = true; autoCheckIn(plan, n, day, it.j); } });
    buzz(ticked ? 4 : 8);
  }
  const flip = (map: 'fav' | 'soft', on: boolean) => store.update((n) => { if (on) delete n[map][k]; else n[map][k] = true; });

  return (
    <div className="practice" ref={root} role="dialog" aria-modal="true" aria-label="Practice" style={{ '--c': topicOf(plan, it.c).color } as React.CSSProperties}>
      <div className="pr-top">
        <button className="pr-close" type="button" aria-label="Close practice" onClick={close}>×</button>
        <div className="pr-times" role="group" aria-label="Time of day">
          {SLOTS.map((x, j) => <button type="button" key={j} title={x.label} aria-label={x.label} aria-pressed={time === j} onClick={() => { setTime(j); setAt(0); }}><Ic d={x.svg} /><span>{x.label}</span></button>)}
        </div>
        <span className="pr-count">{i + 1} / {items.length}</span>
      </div>
      <div className="pr-bar"><i style={{ width: `${((i + 1) / items.length) * 100}%` }} /></div>
      <div className="pr-stage" onPointerDown={(e) => { swipe.current = e.clientX; }} onPointerUp={(e) => {
        if (swipe.current === null) return;
        const dx = e.clientX - swipe.current; swipe.current = null;
        if (dx < -60) step(1); else if (dx > 60) step(-1);
      }}>
        <span className="pr-chip">{labelOf(plan, s, it.c)}</span>
        <p className="pr-text in" key={`${k}-${time}`}>{text}</p>
        <span className="pr-cap">Day {day + 1} · {SLOTS[time].label}{!s.same && ` · ${SLOTS[it.j].hint.toLowerCase()}`}</span>
        <button className="pr-tick" type="button" aria-pressed={ticked} onClick={tick}><span className="pr-ring" aria-hidden="true"><Ic /></span><span className="pr-tick-t">{ticked ? 'Ticked' : 'Tick this line'}</span></button>
        {typeof s.edits[editKey(day, it.c, it.j, it.n)] !== 'string' && <div className="pr-true" role="group" aria-label="Does this line feel true?">
          <button type="button" aria-pressed={!soft} onClick={() => soft && flip('soft', true)}>Feels true</button>
          <button type="button" aria-pressed={soft} onClick={() => !soft && flip('soft', false)}><Ic d={FEATHER} />Not yet</button>
        </div>}
        <div className="pr-extra">
          <button className="pr-pill fav" type="button" aria-pressed={fav} onClick={() => flip('fav', fav)}><Ic d={HEART} /><span>{fav ? 'Favourite' : 'Add to favourites'}</span></button>
        </div>
      </div>
      <div className="pr-actions">
        <button className="pr-nav" type="button" disabled={i === 0} onClick={() => step(-1)}>Back</button>
        <button className="pr-main" type="button" ref={next} onClick={said}>{i < items.length - 1 ? 'Next' : s.days[day][time] ? 'Finish' : `Mark ${SLOTS[time].label.toLowerCase()} as said`}</button>
        {speechOK && <button className="pr-nav" type="button" onClick={() => { stopSpeech(); speak([text]); }}>Listen</button>}
      </div>
    </div>
  );
}

/** Keeps the Tab key inside a dialog */
export function trapTab(e: KeyboardEvent, box: HTMLElement) {
  const f = box.querySelectorAll<HTMLButtonElement>('button:not([disabled])');
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
