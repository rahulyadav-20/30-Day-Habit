// The 30-day report: on screen in a sheet, and on paper or PDF.
import { business } from '@shared/config';
import { whatsappLink } from '@shared/forms';
import { Bars } from './Dream';
import { CheckChange } from './Check';
import { MOODS, WEEK_DAYS, posOf, summaryStats } from './model';
import { DAYS, type State, type Store } from './state';

const average = (list: number[]) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0);
/** The most common feeling of each week, as a number from 1 to 5 */
const moodByWeek = (s: State) => WEEK_DAYS.map((from) => average(Array.from({ length: Math.min(7, DAYS - from) }, (_, i) => s.mood[from + i] ?? 0).filter(Boolean)));

/** The short summary the customer may share. Their own writing is left out. */
export function reportText(s: State) {
  const t = summaryStats(s), close = WEEK_DAYS.map((d) => s.close[d]).filter(Boolean), mood = average(Object.values(s.mood));
  return [
    'My 30-day report',
    `• Days completed: ${t.full} of ${DAYS}`,
    `• Lines ticked: ${t.ticks}`,
    `• Wins: ${t.pos}`,
    close.length ? `• Closer to my dream (1 to 5): ${close[0]} at the start, ${close[close.length - 1]} now` : '',
    mood ? `• Usual mood: ${MOODS[mood - 1][1]}` : '',
  ].filter(Boolean).join('\n');
}

export function ReportBody({ store }: { store: Store }) {
  const s = store.state, t = summaryStats(s);
  const wins = Array.from({ length: DAYS }, (_, i) => posOf(s, i).map((e) => ({ i, text: e.text }))).flat().slice(-8).reverse();
  const actions = WEEK_DAYS.map((d, i) => ({ i, w: s.weeks[d] })).filter((x) => x.w?.action.trim());
  const changed = [s.future[29], s.reflect[29]].filter(Boolean);
  const moods = moodByWeek(s), weeks = WEEK_DAYS.map((_, i) => `W${i + 1}`);
  const say = (text: string | undefined, none: string) => (text?.trim() ? <p className="rp-text">{text}</p> : <p className="lead">{none}</p>);
  return (
    <div className="report">
      <h3>My dream</h3>{say(s.dream.what, 'Not written yet. Add it in My Dream.')}{!!s.dream.why.trim() && <p className="lead">{s.dream.why}</p>}
      <h3>My future self</h3>{say(s.future[0], 'Not written yet.')}
      <h3>What I did</h3>
      <ul className="rp-facts"><li>Days completed: <b>{t.full} of {DAYS}</b></li><li>Check-ins: <b>{t.sessions} of {DAYS * 3}</b></li><li>Lines ticked: <b>{t.ticks}</b></li><li>Wins: <b>{t.pos}</b></li></ul>
      {!!actions.length && <><h3>My small actions</h3><ul className="rp-facts">{actions.map(({ i, w }) => <li key={i}>Week {i + 1}: {w.action} <b>{w.done ? '✓ done' : 'not done'}</b></li>)}</ul></>}
      {!!wins.length && <><h3>My latest wins</h3><ul className="rp-facts">{wins.map((w, n) => <li key={n}>Day {w.i + 1}: {w.text}</li>)}</ul></>}
      <h3>How close I feel to my dream</h3><Bars values={WEEK_DAYS.map((d) => s.close[d] ?? 0)} names={weeks} label="Closeness by week" />
      <h3>My mood by week</h3><Bars values={moods} names={weeks} label="Mood by week" />
      <h3>How I feel</h3><CheckChange store={store} share={false} />
      <h3>What changed</h3>{changed.length ? changed.map((c, i) => <p className="rp-text" key={i}>{c}</p>) : <p className="lead">Write this on day 30 in My Dream.</p>}
    </div>
  );
}

export function ReportActions({ store }: { store: Store }) {
  return (
    <>
      <button type="button" className="sheet-btn" onClick={() => window.print()}>Save as PDF or print</button>
      {business.whatsapp && <a className="sheet-btn alt rp-share" href={whatsappLink(business.whatsapp, reportText(store.state))} target="_blank" rel="noreferrer">Share a short summary on WhatsApp</a>}
    </>
  );
}
