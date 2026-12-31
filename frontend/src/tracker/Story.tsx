// "My story": the dream written like a script, as if it is already happening. One page for each day.
import { dayDate } from './model';
import { ALL_STORIES, STORY, dateStr, type Store } from './state';
import { Ic } from './ui';

const STARTS = ['Today I am so happy because ', 'I wake up and ', 'Thank you, because now ', 'It feels so natural that '];

export function Story({ store, day, all }: { store: Store; day: number; all: () => void }) {
  const s = store.state, key = dateStr(dayDate(s, day)), text = s.script[key] ?? '';
  const future = dayDate(s, day).getTime() > Date.now();
  const count = Object.keys(s.script).length;
  const room = ALL_STORIES - Object.entries(s.script).reduce((n, [d, v]) => n + (d === key ? 0 : v.length), 0);
  const max = Math.max(text.length, Math.min(STORY, room));
  const save = (v: string) => store.update((n) => { if (v.trim()) n.script[key] = v.slice(0, max); else delete n.script[key]; });
  return (
    <section className="pos story" id="story" aria-label="My story">
      <div className="pos-head dm-head"><i aria-hidden="true"><Ic d="📜" /></i><h3>My story</h3><span className="pos-count">{text ? 'Saved' : 'Not written yet'}</span></div>
      <p className="hint">{future ? 'This day has not started yet. Come back on the day.' : 'Write your dream like a story that is happening now. Say what you see, what you do and how you feel.'}</p>
      {!future && (max === 0 ? <p className="hint">Your story book is full. Delete an old story to write a new one.</p> : <>
        <textarea id="storyInput" rows={7} maxLength={max} placeholder="Today I am so happy because…" aria-label="My story" value={text} onChange={(e) => save(e.target.value)} />
        {!text && <div className="pos-ideas">{STARTS.map((x) => <button type="button" className="idea" key={x} onClick={() => { save(x); document.getElementById('storyInput')?.focus(); }}>{x.trim()}…</button>)}</div>}
      </>)}
      {count > 0 && <button type="button" className="link" onClick={all}>Read my stories ({count})</button>}
    </section>
  );
}
