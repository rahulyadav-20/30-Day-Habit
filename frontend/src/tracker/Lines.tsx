// The affirmations, grouped by topic or by time of day.
import { useLayoutEffect, useRef } from 'react';
import { DOTS, FEATHER, HEART, SLOTS } from './content';
import { activeCats, editKey, labelOf, lineNumbers, lineText, nowIdx, tickKey, todayIndex, topicOf } from './model';
import type { Store } from './state';
import { Ic } from './ui';

export type LineActions = {
  toggleTick: (key: string) => void; toggleFav: (key: string) => void; toggleSoft: (key: string) => void;
  toggleSaid: (time: number) => void; practise: (time: number) => void; edit: (key: string, text: string) => void; open: (key: string | null) => void;
};
type Props = LineActions & { store: Store; day: number; editing: boolean; openKey: string | null };

function AutoText({ value, label, onChange }: { value: string; label: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => { const t = ref.current!; t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; }, [value]);
  return <textarea ref={ref} rows={2} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />;
}

/** One affirmation: a tick circle, the line (or a text box while editing) and a "more" button. */
function Row({ c, j, n, ...p }: Props & { c: string; j: number; n: number }) {
  const { plan, state: s } = p.store;
  const k = tickKey(p.day, c, j, n), text = lineText(plan, s, p.day, c, j, n);
  if (p.editing) return (
    <div className="ln edit"><AutoText value={text} label={`${labelOf(plan, s, c)}, ${SLOTS[j].label.toLowerCase()}, affirmation ${n + 1}`} onChange={(v) => p.edit(editKey(p.day, c, j, n), v)} /></div>
  );
  const on = !!s.ticks[k], fav = !!s.fav[k], soft = !!s.soft[k], open = p.openKey === k;
  const edited = typeof s.edits[editKey(p.day, c, j, n)] === 'string';
  return (
    <div className={`ln${on ? ' ticked' : ''}${fav ? ' fav' : ''}${open ? ' open' : ''}`} data-k={k} onClick={() => p.toggleTick(k)}>
      <button type="button" className="tick" aria-pressed={on} aria-label={`Tick: ${text}`} onClick={(e) => { e.stopPropagation(); p.toggleTick(k); }}><Ic /></button>
      <div className="ln-main">
        <p>{text}</p>
        <div className="ln-acts" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="la fav" aria-pressed={fav} onClick={() => p.toggleFav(k)}><Ic d={HEART} /><span>{fav ? 'Favourite' : 'Add to favourites'}</span></button>
          {!edited && <button type="button" className="la soft" aria-pressed={soft} onClick={() => p.toggleSoft(k)}><Ic d={FEATHER} /><span>{soft ? 'Original wording' : 'Make it softer'}</span></button>}
        </div>
      </div>
      <button type="button" className="more" aria-expanded={open} aria-label="More for this line" onClick={(e) => { e.stopPropagation(); p.open(open ? null : k); }}><Ic d={DOTS} /></button>
    </div>
  );
}

/** How many of these lines are ticked */
function Counter({ keys, ticks }: { keys: string[]; ticks: Record<string, boolean> }) {
  const done = keys.filter((k) => ticks[k]).length;
  return keys.length ? <span className={`cnt${done === keys.length ? ' full' : ''}`}>{done}/{keys.length}</span> : null;
}

export function Lines(p: Props) {
  const { plan, state: s } = p.store;
  const cats = activeCats(plan, s);
  const view = s.same ? 'topic' : s.view;
  // while editing there are no ticks, so there is nothing to count
  const keys = (c: string, j: number) => (p.editing ? [] : lineNumbers(s).map((n) => tickKey(p.day, c, j, n)));
  const rows = (c: string, j: number) => <div className="stack">{lineNumbers(s).map((n) => <Row key={tickKey(p.day, c, j, n)} {...p} c={c} j={j} n={n} />)}</div>;
  const color = (c: string) => ({ '--c': topicOf(plan, c).color }) as React.CSSProperties;

  if (view === 'time') return (
    <div className="affs by-time" id="affs">
      {SLOTS.map((slot, j) => (
        <article className="group-card time" key={j}>
          <h3><Ic d={slot.svg} />{slot.label}
            {p.day === todayIndex(s) && j === nowIdx() && <span className="now-tag">Now</span>}
            <small>{slot.hint}</small><Counter keys={cats.flatMap((c) => keys(c, j))} ticks={s.ticks} />
            <button type="button" className="card-play" aria-label={`Practice ${slot.label.toLowerCase()}`} onClick={() => p.practise(j)}><Ic d='<polygon points="7 4 20 12 7 20 7 4"/>' /></button>
          </h3>
          <ul>{cats.map((c) => (
            <li className="part" style={color(c)} key={c}>
              <div className="part-head"><span className="tag">{labelOf(plan, s, c)}{cats.length > 1 && ` · ${topicOf(plan, c).titles[p.day]}`}</span><Counter keys={keys(c, j)} ticks={s.ticks} /></div>
              {rows(c, j)}
            </li>
          ))}</ul>
          <button type="button" className="said" aria-pressed={s.days[p.day][j]} aria-label={`${slot.label}${s.days[p.day][j] ? ', said' : ', mark as said'}`} onClick={() => p.toggleSaid(j)}>
            <Ic /><span>{s.days[p.day][j] ? 'Said' : 'Mark as said'}</span>
          </button>
        </article>
      ))}
    </div>
  );
  return (
    <div className="affs by-topic" id="affs">
      {cats.map((c) => (
        <article className="group-card topic" style={color(c)} key={c}>
          <h3><span className="dot" />{labelOf(plan, s, c)}{cats.length > 1 && ` · ${topicOf(plan, c).titles[p.day]}`}<Counter keys={[0, 1, 2].flatMap((j) => keys(c, j))} ticks={s.ticks} /></h3>
          <ul>{[0, 1, 2].map((j) => (
            <li className="part" key={j}>
              {!s.same && (
                <div className="part-head">
                  <span className={`when${s.days[p.day][j] ? ' done' : ''}`} title={SLOTS[j].label}><Ic d={SLOTS[j].svg} /><Ic cls="ck-ic" /></span>
                  <b>{SLOTS[j].label}</b><Counter keys={keys(c, j)} ticks={s.ticks} />
                </div>
              )}
              {rows(c, j)}
            </li>
          ))}</ul>
        </article>
      ))}
    </div>
  );
}

