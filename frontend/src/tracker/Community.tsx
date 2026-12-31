// Community: dreams and wins from customers, without names. A post shows to others after the admin allows it.
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { Card } from './Dream';
import { Ic } from './ui';

type Kind = 'dream' | 'win';
type Wall = {
  shared: { id: string; kind: Kind; text: string; cheers: number; cheered: boolean; yours: boolean }[];
  mine: { id: string; kind: Kind; text: string; shown: boolean }[];
};
const KINDS = { dream: ['✨', 'My dream'], win: ['🌟', 'My win'] } as const;

function Posts({ planId, active, dream }: { planId: string; active: boolean; dream: string }) {
  const [wall, setWall] = useState<Wall | null>(null);
  const [kind, setKind] = useState<Kind>('dream'), [text, setText] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const send = (request: Promise<Wall>) => request.then((w) => { setWall(w); setNote(''); return true; }, (e) => { setNote(e.message); return false; });
  useEffect(() => { if (active) void send(api(`/wall/${planId}`)); }, [active, planId]);

  return (
    <div className="community">
      <div className="wall"><Card id="cmShare" icon="✨" title="Share with others">
        <form onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          void send(api(`/wall/${planId}`, 'POST', { kind, text })).then((ok) => { setBusy(false); if (ok) setText(''); });
        }}>
          <div className="cm-kind" role="group" aria-label="What are you sharing?">
            {(['dream', 'win'] as const).map((k) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}><Ic d={KINDS[k][0]} />{KINDS[k][1]}</button>)}
          </div>
          <label className="dr-field" htmlFor="wallText"><span>{kind === 'dream' ? 'I am manifesting…' : 'Something good that happened…'}</span>
            <textarea id="wallText" rows={2} maxLength={140} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          {kind === 'dream' && !text && !!dream.trim() && <button type="button" className="x-btn" onClick={() => setText(dream.trim().slice(0, 140))}>Use my dream</button>}
          <p>Others will read your words. Do not write names or private things. It is checked before it shows.</p>
          <button type="submit" className="x-btn" disabled={busy || !text.trim()}>Share</button>
        </form>
        {note && <p className="x-note" role="alert">{note}</p>}
        {!!wall?.mine.length && <>
          <h4>Shared by you</h4>
          <ul className="wall-mine">{wall.mine.map((w) => (
            <li key={w.id}><span><Ic d={KINDS[w.kind][0]} />{w.text}<small>{w.shown ? 'Everyone can see it' : 'Waiting to be checked'}</small></span>
              <button type="button" onClick={() => void send(api(`/wall/${planId}/${w.id}`, 'DELETE'))}>Remove</button></li>
          ))}</ul>
        </>}
      </Card></div>

      {wall && (wall.shared.length ? <ul className="wall-list">{wall.shared.map((w) => (
        <li key={w.id}>
          <small><Ic d={KINDS[w.kind][0]} />{w.kind === 'dream' ? 'A dream' : 'A win'}{w.yours && ' · yours'}</small>
          <p>{w.text}</p>
          {w.yours ? <span className="cm-count"><Ic d="🤍" />{w.cheers} believe in you</span>
            : <button type="button" className="cm-cheer" aria-pressed={w.cheered} onClick={() => void send(api(`/wall/${planId}/${w.id}/cheer`, 'POST', { on: !w.cheered }))}><Ic d={w.cheered ? '❤️' : '🤍'} />I believe in you{w.cheers > 0 && ` · ${w.cheers}`}</button>}
        </li>
      ))}</ul> : <p className="foot">The first post can be yours.</p>)}
    </div>
  );
}

type Message = { id: string; text: string; at: string; coach: boolean; yours: boolean; from: string };

/** Questions and answers. It looks for new messages every few seconds while it is open. */
function Chat({ planId, active }: { planId: string; active: boolean }) {
  const [list, setList] = useState<Message[] | null>(null);
  const [text, setText] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [picked, setPicked] = useState('');
  const box = useRef<HTMLUListElement>(null);
  const send = (request: Promise<{ messages: Message[] }>) => request.then((r) => { setList(r.messages); return true; }, (e) => { setNote(e.message); return false; });
  useEffect(() => {
    if (!active) return;
    const look = () => { if (document.visibilityState === 'visible') void send(api(`/chat/${planId}`)); };
    look();
    const timer = setInterval(look, 6000);
    return () => clearInterval(timer);
  }, [active, planId]);
  // stay at the newest message
  const last = list?.[list.length - 1]?.id;
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [last, active]);

  return (
    <section className="dr-card chat" aria-label="Community chat">
      <ul className="chat-list" ref={box}>
        {list?.map((m) => (
          <li key={m.id} className={m.yours ? 'mine' : m.coach ? 'coach' : ''}>
            <button type="button" className="chat-msg" aria-expanded={picked === m.id} onClick={() => setPicked(picked === m.id ? '' : m.id)}>
              <small>{m.yours ? 'You' : m.from} · {new Date(m.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small>{m.text}
            </button>
            {picked === m.id && !m.coach && (m.yours
              ? <button type="button" className="chat-act" onClick={() => void send(api(`/chat/${planId}/${m.id}`, 'DELETE'))}>Delete</button>
              : <button type="button" className="chat-act" onClick={() => { setNote('Reported. You will not see that message again.'); void send(api(`/chat/${planId}/${m.id}/report`, 'POST')); }}>Report</button>)}
          </li>
        ))}
        {list && !list.length && <li className="chat-empty">No messages yet. Ask your first doubt.</li>}
      </ul>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true); setNote('');
        void send(api(`/chat/${planId}`, 'POST', { text })).then((ok) => { setBusy(false); if (ok) setText(''); });
      }}>
        <input id="chatText" aria-label="Your message" placeholder="Ask a doubt or say something…" maxLength={300} autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={busy || !text.trim()}>Send</button>
      </form>
      {note && <p className="x-note" role="alert">{note}</p>}
      <p>Everyone here can read this. No names are shown. Tap a message to report it.</p>
    </section>
  );
}

export function Community({ planId, active, dream }: { planId: string; active: boolean; dream: string }) {
  const [view, setView] = useState<'chat' | 'posts'>('chat');
  return (
    <div className="community">
      <section className="dm-hero">
        <h3>Manifestation community</h3>
        <p>Ask your doubts, share your dream, and cheer someone on. No names are shown.</p>
      </section>
      <div className="cm-kind cm-view" role="group" aria-label="Community">
        <button type="button" aria-pressed={view === 'chat'} onClick={() => setView('chat')}><Ic d="💬" />Chat</button>
        <button type="button" aria-pressed={view === 'posts'} onClick={() => setView('posts')}><Ic d="✨" />Dreams and wins</button>
      </div>
      {view === 'chat' ? <Chat planId={planId} active={active} /> : <Posts planId={planId} active={active} dream={dream} />}
    </div>
  );
}
