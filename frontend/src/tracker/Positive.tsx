// "Positive work": good things noted through the day.
import { useEffect, useRef, useState } from 'react';
import { IDEAS, SLOTS } from './content';
import { dayDate, nowIdx, posOf, todayIndex } from './model';
import { dateStr, type Store } from './state';
import { Ic, buzz } from './ui';

export function Positive({ store, day, toast }: { store: Store; day: number; toast: (m: string) => void }) {
  const s = store.state, list = posOf(s, day), key = dateStr(dayDate(s, day));
  const future = dayDate(s, day).getTime() > Date.now();
  const [text, setText] = useState(''), [slot, setSlot] = useState(nowIdx), [added, setAdded] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (day === todayIndex(store.state)) setSlot(nowIdx()); setAdded(0); }, [day, store]);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || future) return input.current?.focus();
    const first = !list.length, at = Date.now();
    store.update((n) => { (n.pos[key] ??= []).push({ t: slot, text: value.slice(0, 140), at }); });
    setText(''); setAdded(at);
    buzz(first ? [10, 30, 10] : 8);
    toast(first ? 'First one for today. Lovely.' : 'Added. Nice work.');
    input.current?.focus({ preventScroll: true });
  }

  return (
    <section className="pos" id="pos" aria-label="My wins">
      <div className="pos-head dm-head"><i aria-hidden="true"><Ic d="🏆" /></i><h3>My wins</h3><span className="pos-count">{list.length ? `${list.length} added` : 'None yet'}</span></div>
      <p className="hint">{future ? 'This day has not started yet. Come back on the day to add a win.' : 'What moved you closer today? One thing you did or noticed. Small things count.'}</p>
      {!future && <>
        <form className="pos-form" autoComplete="off" onSubmit={add}>
          <div className="pos-when" role="group" aria-label="Time of day">
            {SLOTS.map((x, j) => <button type="button" key={j} aria-pressed={slot === j} onClick={() => setSlot(j)}><Ic d={x.svg} /><span>{x.label}</span></button>)}
          </div>
          <div className="pos-in">
            <input ref={input} type="text" id="posInput" maxLength={140} placeholder="One win today…" aria-label="My wins" value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" disabled={!text.trim()}>Add</button>
          </div>
        </form>
        <div className="pos-ideas">
          {[0, 1, 2, 3].map((k) => { const idea = IDEAS[(day * 4 + k) % IDEAS.length]; return <button type="button" className="idea" key={k} onClick={() => { setText(idea); input.current?.focus(); }}>{idea}</button>; })}
        </div>
      </>}
      <ul className="pos-list">
        {list.map((e, n) => (
          <li key={`${e.at}-${n}`} className={`pos-item${e.at === added ? ' new' : ''}`}>
            <span className="pos-ic" title={SLOTS[e.t].label}><Ic d={SLOTS[e.t].svg} /></span><span className="pos-tx">{e.text}</span>
            {!!e.at && <span className="pos-tm">{new Date(e.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}
            <button type="button" className="pos-del" aria-label={`Remove: ${e.text}`} onClick={() => store.update((st) => { st.pos[key].splice(n, 1); if (!st.pos[key].length) delete st.pos[key]; })}>×</button>
          </li>
        )).reverse()}
        {!list.length && !future && <li className="pos-empty">Nothing yet. What is one win today?</li>}
      </ul>
    </section>
  );
}
