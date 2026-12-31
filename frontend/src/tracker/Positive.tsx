// The daily journal: gratitude, wins and positive thoughts. Each is written once a day, at any time.
import { useEffect, useRef, useState } from 'react';
import { IDEAS } from './content';
import { dayDate, nowIdx } from './model';
import { dateStr, type Store } from './state';
import { Ic, buzz } from './ui';

export const LISTS = {
  thanks: { icon: '🙏', title: 'Gratitude', ask: 'What are you thankful for today?', hint: 'I am thankful for…', ideas: ['My health', 'My family', 'A good meal', 'A kind word', 'A safe home', 'A quiet moment', 'Work I can do', 'A friend who listens'] },
  pos: { icon: '🏆', title: 'My wins', ask: 'What moved you closer today? One thing you did or noticed. Small things count.', hint: 'One win today…', ideas: IDEAS },
  think: { icon: '🌱', title: 'Positive thoughts', ask: 'Take one worry and write it as a kinder, hopeful thought.', hint: 'One good thought…', ideas: ['I am learning as I go', 'I can take one small step', 'This feeling will pass', 'I have handled hard days before', 'Good things can happen to me', 'I do not need to be perfect', 'I am allowed to go slowly', 'Today I choose to be calm'] },
};
export type ListKind = keyof typeof LISTS;

export function Positive({ kind, store, day, toast }: { kind: ListKind; store: Store; day: number; toast: (m: string) => void }) {
  const s = store.state, c = LISTS[kind], key = dateStr(dayDate(s, day)), list = s[kind][key] ?? [];
  const future = dayDate(s, day).getTime() > Date.now();
  const [text, setText] = useState(''), [added, setAdded] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { setText(''); setAdded(0); }, [day]);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || future) return input.current?.focus();
    const first = !list.length, at = Date.now();
    store.update((n) => { (n[kind][key] ??= []).push({ t: nowIdx(), text: value.slice(0, 140), at }); });
    setText(''); setAdded(at);
    buzz(first ? [10, 30, 10] : 8);
    toast(first ? 'First one for today. Lovely.' : 'Added. Nice work.');
    input.current?.focus({ preventScroll: true });
  }

  return (
    <section className="pos" id={kind} aria-label={c.title}>
      <div className="pos-head dm-head"><i aria-hidden="true"><Ic d={c.icon} /></i><h3>{c.title}</h3><span className="pos-count">{list.length ? `${list.length} added` : 'None yet'}</span></div>
      <p className="hint">{future ? 'This day has not started yet. Come back on the day.' : c.ask}</p>
      {!future && <>
        <form className="pos-form" autoComplete="off" onSubmit={add}>
          <div className="pos-in">
            <input ref={input} type="text" id={`${kind}Input`} maxLength={140} placeholder={c.hint} aria-label={c.title} value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" disabled={!text.trim()}>Add</button>
          </div>
        </form>
        <div className="pos-ideas">
          {[0, 1, 2, 3].map((k) => { const idea = c.ideas[(day * 4 + k) % c.ideas.length]; return <button type="button" className="idea" key={k} onClick={() => { setText(idea); input.current?.focus(); }}>{idea}</button>; })}
        </div>
      </>}
      <ul className="pos-list">
        {list.map((e, n) => (
          <li key={`${e.at}-${n}`} className={`pos-item${e.at === added ? ' new' : ''}`}>
            <span className="pos-ic" aria-hidden="true"><Ic d={c.icon} /></span><span className="pos-tx">{e.text}</span>
            {!!e.at && <span className="pos-tm">{new Date(e.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}
            <button type="button" className="pos-del" aria-label={`Remove: ${e.text}`} onClick={() => store.update((st) => { st[kind][key].splice(n, 1); if (!st[kind][key].length) delete st[kind][key]; })}>×</button>
          </li>
        )).reverse()}
      </ul>
    </section>
  );
}
