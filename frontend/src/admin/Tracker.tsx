import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { programs, type ProgramSlug } from '@shared/config';
import { api } from '../api';
import { Loading, Page } from '../components/Page';
import { when } from './shared';

type Customer = { id: string; userId: string; name: string | null; program: ProgramSlug; lastSeen: string | null; days: number[]; done: number; lines: number };

export function Tracker() {
  const [search, setSearch] = useState(''), [show, setShow] = useState(50);
  const [data, setData] = useState<{ customers: Customer[]; total: number } | null>(null);
  const [error, setError] = useState('');
  const go = useNavigate();
  // The old list stays on screen while the next one loads, so typing is never interrupted.
  useEffect(() => {
    let current = true;
    const wait = setTimeout(() => api<NonNullable<typeof data>>(`/admin/progress?show=${show}&q=${encodeURIComponent(search.trim())}`).then(
      (d) => { if (current) { setData(d); setError(''); } },
      (e) => { if (e.status === 401) go('/login'); else if (current) setError(e.message); },
    ), search ? 300 : 0);
    return () => { current = false; clearTimeout(wait); };
  }, [search, show, go]);
  if (!data) return <Loading error={error} />;
  const shown = data.customers;
  return (
    <Page title="Customer tracker">
      <h1>Customer tracker</h1>
      <p className="sub">Each customer’s own 30 days. You see what they ticked, not their journal.</p>
      <input type="search" placeholder="Search name or user ID" aria-label="Search name or user ID" value={search} onChange={(e) => { setSearch(e.target.value); setShow(50); }} />
      {error && <p className="alert" role="alert">{error}</p>}
      {!shown.length && <p className="card">{search.trim() ? 'No one matches.' : 'No delivered plans yet.'}</p>}
      {shown.map((c) => (
        <article className="card progress-card" key={c.id} style={{ '--c': programs[c.program].color } as React.CSSProperties}>
          <header>
            <div><h2><Link to={`/admin/${c.id}`}>{c.name ?? 'Deleted customer'}</Link></h2><small>{c.userId} · {programs[c.program].name}</small></div>
            <p><b>{c.done}</b> of 90<small>{c.lastSeen ? `Last active ${when(c.lastSeen)}` : 'Not started yet'}</small></p>
          </header>
          <ol className="month-grid">{c.days.map((n, d) => <li key={d} data-n={n} title={`Day ${d + 1}: ${n} of 3`} aria-label={`Day ${d + 1}: ${n} of 3 done`}>{d + 1}</li>)}</ol>
        </article>
      ))}
      {data.total > shown.length && (show < 1000
        ? <button className="btn quiet" onClick={() => setShow(show + 50)}>Show more ({shown.length} of {data.total})</button>
        : <p className="card">Showing {shown.length} of {data.total}. Search to find the others.</p>)}
    </Page>
  );
}
