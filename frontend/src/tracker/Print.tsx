// The paper version of one day. It is shown only when printing.
import { SLOTS, THEMES, WEEKS, weekOf } from './content';
import { ReportBody } from './Report';
import { dayDate, labelOf, activeCats, lineNumbers, lineText, posOf } from './model';
import type { Store } from './state';
import { longDate } from './ui';

export function Print({ store, day, report }: { store: Store; day: number; report: boolean }) {
  const { plan, state: s } = store, cats = activeCats(plan, s), good = posOf(s, day);
  const li = (c: string, j: number, n: number) => <li key={`${j}-${n}`}><span className="pa-box" /><span>{lineText(plan, s, day, c, j, n)}</span></li>;
  if (report) return <div id="printArea" aria-hidden="true"><h1>My 30-day report</h1><ReportBody store={store} /></div>;
  return (
    <div id="printArea" aria-hidden="true">
      <h1>Day {day + 1} · {THEMES[day][0]}</h1>
      <p className="pa-meta">{longDate(dayDate(s, day))} · Week {weekOf(day) + 1} · {WEEKS[weekOf(day)][0]}</p>
      <p className="pa-tip"><b>Today’s practice.</b> {THEMES[day][1]}</p>
      {s.same ? <>
        <h2>Say at every time of day <small>morning, afternoon and night</small></h2>
        {cats.map((c) => <div key={c}><h3>{labelOf(plan, s, c)}</h3><ul>{[0, 1, 2].flatMap((j) => lineNumbers(s).map((n) => li(c, j, n)))}</ul></div>)}
        <div className="pa-row">Said: <span className="pa-box" /> Morning <span className="pa-box" /> Afternoon <span className="pa-box" /> Night</div>
      </> : SLOTS.map((slot, j) => (
        <div key={j}>
          <h2>{slot.label} <small>{slot.hint}</small></h2>
          {cats.map((c) => <div key={c}><h3>{labelOf(plan, s, c)}</h3><ul>{lineNumbers(s).map((n) => li(c, j, n))}</ul></div>)}
        </div>
      ))}
      <h2>My wins <small>one good thing, or more</small></h2>
      {!!good.length && <ul>{good.map((e, n) => <li key={n}><span className="pa-box" /><span>{e.text}</span></li>)}</ul>}
      <div className="pa-line" /><div className="pa-line" /><div className="pa-line" />
    </div>
  );
}
