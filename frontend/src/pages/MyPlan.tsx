import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { programs, type ProgramSlug } from '@shared/config';
import { api, useLoad } from '../api';
import { Loading, Page } from '../components/Page';

/** Removes plan copies kept in this browser. On sign-out, changes that have not reached the account yet are kept. */
function clearPlanCopies(everything: boolean) {
  try {
    for (const k of Object.keys(localStorage).filter((k) => k.startsWith('plan-') && !k.endsWith(':sync'))) {
      const unsent = JSON.parse(localStorage.getItem(k + ':sync') ?? '{}').dirty;
      if (everything || !unsent) { localStorage.removeItem(k); localStorage.removeItem(k + ':sync'); }
    }
  } catch { /* storage is blocked, so nothing was kept */ }
}

type Data = { userId: string; orders: { id: string; program: ProgramSlug; status: string; planId: string | null; endsAt: string | null; ended: boolean }[] };
const date = (s: string) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export function MyPlan() {
  const { data, error, reload } = useLoad<Data>('/account/orders');
  const me = useLoad<{ admin: boolean }>('/auth/me');
  const [problem, setProblem] = useState('');
  const go = useNavigate();
  if (!data) return <Loading error={error} />;

  async function remove(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    try { await api(`/account/orders/${id}`, 'DELETE', { sure: true }); clearPlanCopies(true); await reload(); }
    catch (err) { setProblem((err as Error).message); }
  }
  return (
    <Page title="My plan" className="narrow">
      <h1>My plan</h1>
      <p><Link to="/guide">How to practise: the guide</Link></p>
      {me.data?.admin && <p><Link to="/admin">Open the admin panel</Link></p>}
      {problem && <p className="alert" role="alert">{problem}</p>}
      {!data.orders.length && <p className="lead">There is no plan for {data.userId} yet. <Link to="/contact">Message me</Link>.</p>}
      {data.orders.map((o) => {
        const p = programs[o.program];
        return (
          <section className="panel" key={o.id} style={{ '--c': p.color } as React.CSSProperties}>
            <h2><i className="dot" />{p.name}</h2>
            {o.status === 'refunded' ? <p>This order was refunded.</p>
              : o.status !== 'delivered' ? <p>Your plan is being prepared. I will tell you when it is ready.</p>
              : o.planId && o.ended ? <><p>This plan ended on {date(o.endsAt!)}. Your writing and progress are saved.</p><Link className="btn" to="/contact">Message me to renew</Link></>
              : o.planId ? <><p>Your 30 days are ready.{o.endsAt && ` Open until ${date(o.endsAt)}.`}</p><a className="btn" href={`/my-plan/${o.planId}`}>Open my tracker</a></>
              : <p>You deleted this plan and your answers.</p>}
            {(o.planId || o.status === 'refunded') && (
              <details><summary>Delete my data</summary>
                <form onSubmit={(e) => remove(e, o.id)} className="form">
                  <label className="check"><input type="checkbox" className="switch" name="sure" required /><span>Permanently delete my answers, my plan and my progress. This cannot be undone.</span></label>
                  <button className="btn danger">Delete</button>
                </form>
              </details>)}
          </section>
        );
      })}
      <button className="link" onClick={async () => { await api('/auth/logout', 'POST'); clearPlanCopies(false); go('/'); }}>Sign out</button>
    </Page>
  );
}
