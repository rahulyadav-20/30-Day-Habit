// How the customer feels on days 1, 15 and 30. Private: it is sent only if they choose to.
import { business } from '@shared/config';
import { whatsappLink } from '@shared/forms';
import { CHECK_DAYS, CHECK_QUESTIONS, checkChange, checkFor, checksDone } from './model';
import type { Store } from './state';

export function Check({ store, day }: { store: Store; day: number }) {
  const at = checkFor(store.state, day);
  if (at === null) return null;
  const now = store.state.check[at] ?? [0, 0, 0], done = now.every((v) => v > 0);
  const set = (q: number, v: number) => store.update((n) => { n.check[at] = (n.check[at] ?? [0, 0, 0]).map((x, i) => (i === q ? v : x)); });
  return (
    <section className="feel" aria-label="How do I feel?">
      <b>How do I feel today?</b>
      <p>{done ? 'Saved. You can see your change in Journal, Summary.' : 'Choose 1 (a little) to 5 (a lot). Only you can see this.'}</p>
      {CHECK_QUESTIONS.map((q, i) => (
        <div className="feel-q" key={q} role="group" aria-label={q}><span>{q}</span>
          <div>{[1, 2, 3, 4, 5].map((v) => <button type="button" key={v} aria-label={`${v} of 5`} aria-pressed={now[i] === v} onClick={() => set(i, v)}>{v}</button>)}</div>
        </div>
      ))}
    </section>
  );
}

/** The first check beside the latest one. After only one check, the next column is still empty. */
export function CheckChange({ store, share = true }: { store: Store; share?: boolean }) {
  const s = store.state, first = checksDone(s)[0], c = checkChange(s);
  if (first === undefined) return <div className="sheet-empty">Answer “How do I feel today?” on day 1, 15 and 30. Your change shows here.</div>;
  const last = c?.last ?? CHECK_DAYS.find((d) => d > first);
  const rows = CHECK_QUESTIONS.map((q, i) => ({ q, from: s.check[first][i], to: c ? s.check[c.last][i] : '–' }));
  const text = c && `Hi, this is how I feel after my plan (1 to 5).\n${rows.map((r) => `• ${r.q} Day ${c.first + 1}: ${r.from}. Day ${c.last + 1}: ${r.to}.`).join('\n')}`;
  return (
    <>
      <table className="feel-table"><thead><tr><th scope="col">1 to 5</th><th scope="col">Day {first + 1}</th>{last !== undefined && <th scope="col">Day {last + 1}</th>}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.q}><th scope="row">{r.q}</th><td>{r.from}</td>{last !== undefined && <td>{r.to}</td>}</tr>)}</tbody></table>
      {share && business.whatsapp && text && <a className="nx-btn feel-send" href={whatsappLink(business.whatsapp, text)} target="_blank" rel="noreferrer">Share this on WhatsApp</a>}
    </>
  );
}
