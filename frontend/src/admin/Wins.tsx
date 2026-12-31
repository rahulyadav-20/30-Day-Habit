// Dreams and wins that customers posted to the community. Each one is read here before others can see it.
import { useState } from 'react';
import { api, useLoad } from '../api';
import { Loading, Page } from '../components/Page';
import { when } from './shared';

type Win = { id: string; kind: 'dream' | 'win'; text: string; created_at: string; approved_at: string | null };

type Said = { id: string; text: string; created_at: string; coach: boolean; reports: number };

function Chat() {
  const { data, error, reload } = useLoad<{ messages: Said[] }>('/admin/chat');
  const [text, setText] = useState('');
  if (!data) return <Loading error={error} />;
  const list = [...data.messages].sort((a, b) => b.reports - a.reports);
  return (
    <>
      <h2>Chat</h2>
      <p className="sub">Chat messages show to customers at once. Reply here as “Coach”, and remove anything that should not be there.</p>
      <form className="card" onSubmit={async (e) => { e.preventDefault(); await api('/admin/chat', 'POST', { text }); setText(''); await reload(); }}>
        <label htmlFor="coach">Your reply</label>
        <textarea id="coach" rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="actions"><button className="btn small" disabled={!text.trim()}>Send as Coach</button> <button type="button" className="btn small quiet" onClick={() => void reload()}>Check for new messages</button></div>
      </form>
      {list.map((m) => (
        <article className="card message chat-row" key={m.id}>
          <p className="text">{m.text}</p>
          <p className="price">{m.coach ? 'You (Coach) · ' : ''}{when(m.created_at)}{m.reports > 0 && <b> · Reported {m.reports}×</b>}</p>
          <div className="actions"><button className="btn small danger" onClick={async () => { if (window.confirm('Remove this message?')) { await api(`/admin/chat/${m.id}`, 'DELETE'); await reload(); } }}>Remove</button></div>
        </article>
      ))}
      {!list.length && <p className="card">No messages yet.</p>}
    </>
  );
}

export function Wins() {
  const { data, error, reload } = useLoad<{ wins: Win[] }>('/admin/wins');
  if (!data) return <Loading error={error} />;
  const waiting = data.wins.filter((w) => !w.approved_at), shown = data.wins.filter((w) => w.approved_at);
  const act = async (path: string, method: string) => { await api(path, method); await reload(); };
  const card = (w: Win) => (
    <article className="card message" key={w.id}>
      <p className="text">{w.text}</p>
      <p className="price">{w.kind === 'dream' ? 'Dream' : 'Win'} · {when(w.created_at)}</p>
      <div className="actions">
        {!w.approved_at && <button className="btn small" onClick={() => act(`/admin/wins/${w.id}/approve`, 'POST')}>Show to everyone</button>}
        <button className="btn small danger" onClick={() => { if (window.confirm('Remove this post?')) void act(`/admin/wins/${w.id}`, 'DELETE'); }}>Remove</button>
      </div>
    </article>
  );
  return (
    <Page title="Community">
      <h1>Community</h1>
      <Chat />
      <h2>Posts</h2>
      <p className="sub">Customers see only the posts you allow, without any name. Remove anything with names or private details.</p>
      <h2>Waiting for you ({waiting.length})</h2>
      {waiting.length ? waiting.map(card) : <p className="card">Nothing is waiting.</p>}
      <h2>Shown ({shown.length})</h2>
      {shown.length ? shown.map(card) : <p className="card">Nothing is shown yet.</p>}
    </Page>
  );
}
