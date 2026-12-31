// Who needs a message today: customers who have not started, or stopped for three days.
import { useState } from 'react';
import { Link } from 'react-router';
import { programs, type ProgramSlug } from '@shared/config';
import { useLoad } from '../api';
import { SendWhatsApp } from './shared';

type Person = { id: string; userId: string; name: string | null; phone: string | null; program: ProgramSlug; since: string | null; ended?: boolean };
const ago = (s: string | null) => {
  const n = s ? Math.floor((Date.now() - Date.parse(s)) / 864e5) : 0;
  return n < 1 ? 'today' : `${n} ${n === 1 ? 'day' : 'days'} ago`;
};

function List({ title, people, note, text }: { title: string; people: Person[]; note: (p: Person) => string; text: (name: string) => string }) {
  const [show, setShow] = useState(10);
  return (
    <section className="card">
      <h2>{title} <small>{people.length}</small></h2>
      {!people.length && <p className="price">Nobody. Well done.</p>}
      {people.length > 0 && <ul className="today">{people.slice(0, show).map((p) => (
        <li key={p.id}>
          <span><Link to={`/admin/${p.id}`}>{p.name ?? p.userId}</Link><small>{programs[p.program].name} · {note(p)}</small></span>
          <SendWhatsApp phone={p.phone} label="Message" text={text(p.name ?? '')} />
        </li>
      ))}</ul>}
      {people.length > show && <button type="button" className="link" onClick={() => setShow(show + 20)}>Show more</button>}
    </section>
  );
}

export function Today() {
  const { data, error } = useLoad<{ notStarted: Person[]; stopped: Person[]; due: Person[] }>('/admin/today');
  if (!data) return error ? <p className="alert" role="alert">{error}</p> : null;
  return (
    <>
      <h2>Today</h2>
      <div className="two">
        <List title="Next month due" people={data.due} note={(p) => `${p.ended ? 'ended' : 'ends'} ${new Date(p.since!).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`}
          text={(n) => `Hi ${n}, your monthly plan is finishing. Do you want to continue for next month? Everything you wrote is saved.`} />
        <List title="Not started" people={data.notStarted} note={(p) => `ready ${ago(p.since)}`}
          text={(n) => `Hi ${n}, your 30-day plan is ready. Open ${location.origin}/login and begin with your first morning line. Tell me if you need help.`} />
        <List title="Stopped for 3 days" people={data.stopped} note={(p) => `last opened ${ago(p.since)}`}
          text={(n) => `Hi ${n}, how are you? Your plan is waiting where you left it. One line today is enough. ${location.origin}/login`} />
      </div>
    </>
  );
}
