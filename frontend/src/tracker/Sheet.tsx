// The pop-up sheets: summary, favourite lines, positive work journal.
import { useEffect, useRef, useState } from 'react';
import { HEART, REFRESH, SLOTS } from './content';
import { CheckChange } from './Check';
import { LISTS } from './Positive';
import { ReportActions, ReportBody } from './Report';
import { favList, labelOf, lineText, posOf, summaryStats } from './model';
import { trapTab } from './Practice';
import { DAYS, parseDate, type Store } from './state';
import { Ic, longDate, speak, speechOK, stopSpeech } from './ui';

export type SheetKind = 'summary' | 'favs' | 'journal' | 'thanks' | 'think' | 'stories' | 'report';

export function Sheet({ store, kind, close, nextRound }: { store: Store; kind: SheetKind; close: () => void; nextRound: () => void }) {
  const { plan, state: s } = store, stats = summaryStats(s), favs = favList(plan, s);
  const [armed, setArmed] = useState(false);
  const root = useRef<HTMLDivElement>(null), x = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    x.current?.focus();
    return () => { document.body.style.overflow = ''; stopSpeech(); opener?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') trapTab(e, root.current!);
    };
    document.addEventListener('keydown', keys);
    return () => document.removeEventListener('keydown', keys);
  });

  const favRows = (list: typeof favs, removable: boolean) => (
    <ul className="sheet-list">{list.map((f) => (
      <li key={f.k}>
        <div className="sl-main"><p>{lineText(plan, s, f.i, f.c, f.j, f.n)}</p><small>Day {f.i + 1} · {labelOf(plan, s, f.c)} · {SLOTS[f.j].label}</small></div>
        {removable && <button type="button" className="sl-x" aria-label="Remove from favourites" onClick={() => store.update((n) => { delete n.fav[f.k]; })}><Ic d={HEART} /></button>}
      </li>
    ))}</ul>
  );
  const tile = (value: React.ReactNode, label: string) => <div className="sm-t"><b>{value}</b><span>{label}</span></div>;
  const reflections = Object.keys(s.reflect).map(Number).sort((a, b) => a - b);
  const latest = Array.from({ length: DAYS }, (_, i) => posOf(s, i).map((e) => ({ i, e }))).flat().slice(-5).reverse();
  const listKind = kind === 'journal' ? 'pos' : kind === 'thanks' || kind === 'think' ? kind : null;
  const entries = listKind ? s[listKind] : {};
  const dates = Object.keys(entries).sort().reverse(), total = dates.reduce((n, d) => n + entries[d].length, 0);
  const stories = Object.keys(s.script).sort().reverse();
  const title = { summary: stats.done ? 'Your 30 days' : 'Your journey', favs: 'Favourite lines', journal: 'My wins', thanks: 'My gratitude', think: 'My positive thoughts', stories: 'My stories', report: 'My 30-day report' }[kind];

  return (
    <div className="sheet" id="sheet" ref={root} role="dialog" aria-modal="true" aria-labelledby="sheetTitle" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="sheet-card">
        <div className="sheet-top"><h2 id="sheetTitle">{title}</h2><button className="sheet-x" ref={x} type="button" aria-label="Close" onClick={close}>×</button></div>
        <div className="sheet-body">
          {kind === 'report' && <><ReportBody store={store} /><ReportActions store={store} /></>}
          {kind === 'summary' && <>
            <p className="lead">{stats.done ? 'You finished your 30 days. Here is what you built.' : 'Here is how it is going so far.'}</p>
            <div className="sm-grid">
              {tile(<>{stats.full}<small>/{DAYS}</small></>, 'Days completed')}{tile(<>{stats.best}<small> {stats.best === 1 ? 'day' : 'days'}</small></>, 'Best streak')}
              {tile(<>{stats.sessions}<small>/{DAYS * 3}</small></>, 'Check-ins')}{tile(stats.ticks, 'Lines ticked')}{tile(stats.pos, 'Wins')}{tile(stats.favs, 'Favourite lines')}
            </div>
            <h3>How I feel</h3>
            <CheckChange store={store} />
            <h3>My favourite lines</h3>
            {favs.length ? <>{favRows(favs.slice(0, 10), false)}{favs.length > 10 && <p className="lead">+ {favs.length - 10} more in Favourite lines.</p>}</>
              : <div className="sheet-empty">Tap ⋯ on any line, then Add to favourites. The lines you love collect here.</div>}
            <h3>My wins</h3>
            {latest.length ? <ul className="sheet-list">{latest.map(({ i, e }, n) => <li key={n}><span className="pos-ic"><Ic d="🏆" /></span><div className="sl-main"><p>{e.text}</p><small>Day {i + 1}</small></div></li>)}</ul>
              : <div className="sheet-empty">Add one win each day. The latest ones show here.</div>}
            {!!reflections.length && <><h3>My reflections</h3><ul className="sheet-list">{reflections.map((i) => <li key={i}><div className="sl-main"><p>{s.reflect[i]}</p><small>Day {i + 1}</small></div></li>)}</ul></>}
            {!!s.rounds.length && <><h3>Earlier rounds</h3><ul className="sheet-list">{s.rounds.map((r, n) => <li key={n}><div className="sl-main"><p>Round {r.round}</p><small>{r.days}/{DAYS} days · {r.checkins} check-ins · {r.pos} wins</small></div></li>)}</ul></>}
            {stats.done && <>
              <button type="button" className="sheet-btn" onClick={() => (armed ? nextRound() : setArmed(true))}><Ic d={REFRESH} /><span>{armed ? `Tap again to start round ${s.round + 1}` : `Keep going: start round ${s.round + 1}`}</span></button>
              <p className="lead">A new 30 days, starting today. Your favourites, edits and wins stay.</p>
            </>}
          </>}
          {kind === 'favs' && (favs.length ? <>
            <p className="lead">{favs.length}{favs.length === 1 ? ' line' : ' lines'} you love.</p>
            {favRows(favs, true)}
            {speechOK && <button type="button" className="sheet-btn alt" onClick={() => { stopSpeech(); speak(favs.map((f) => lineText(plan, s, f.i, f.c, f.j, f.n))); }}>Listen to my favourites</button>}
          </> : <div className="sheet-empty">No favourites yet. Tap ⋯ on any line, then Add to favourites.</div>)}
          {listKind && (total ? <>
            <p className="lead">{total} written on {dates.length}{dates.length === 1 ? ' day.' : ' days.'}</p>
            {dates.map((d) => <div key={d}><div className="j-date">{longDate(parseDate(d))}</div><ul className="sheet-list">{entries[d].map((e, n) => <li key={n}><span className="pos-ic"><Ic d={LISTS[listKind].icon} /></span><div className="sl-main"><p>{e.text}</p></div></li>).reverse()}</ul></div>)}
          </> : <div className="sheet-empty">Nothing here yet. What you write each day collects here.</div>)}
          {kind === 'stories' && (stories.length ? stories.map((d) => <div key={d}>
            <div className="j-date">{longDate(parseDate(d))}</div>
            <p className="story-text">{s.script[d]}</p>
            <button type="button" className="link" onClick={() => { if (window.confirm('Delete this story? This cannot be undone.')) store.update((n) => { delete n.script[d]; }); }}>Delete</button>
          </div>) : <div className="sheet-empty">No stories yet. Write your first one in the Journal.</div>)}
        </div>
      </div>
    </div>
  );
}
