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

type Data = { userId: string; hasCode: boolean; orders: { id: string; program: ProgramSlug; status: string; planId: string | null }[] };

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
              : o.planId ? <><p>Your 30 days are ready.</p><a className="btn" href={`/my-plan/${o.planId}`}>Open my tracker</a></>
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
      <RecoveryCode has={data.hasCode} />
      <button className="link" onClick={async () => { await api('/auth/logout', 'POST'); clearPlanCopies(false); go('/'); }}>Sign out</button>
    </Page>
  );
}

/** The code that opens "Forgot password?" later. It is shown once, when it is made. */
function RecoveryCode({ has }: { has: boolean }) {
  const [code, setCode] = useState(''), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  async function make(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setProblem('');
    const form = e.currentTarget;
    try { setCode((await api('/auth/recovery-code', 'POST', { password: new FormData(form).get('password') })).code); form.reset(); }
    catch (err) { setProblem((err as Error).message); }
    setBusy(false);
  }
  return (
    <section className="panel recovery-box">
      <h2>Forgot password help</h2>
      {code ? <><p>Save this code somewhere safe, such as your notes. It is shown only once.</p><pre className="recovery">{code}</pre></> : <>
        <p>{has ? 'You have a recovery code. If you lost it, make a new one. The old one then stops working.' : 'Make a recovery code now. If you forget your password, this code lets you set a new one.'}</p>
        <details open={!has}><summary>{has ? 'Make a new code' : 'Make my code'}</summary>
          {problem && <p className="alert" role="alert">{problem}</p>}
          <form onSubmit={make} className="form">
            <label className="field"><span>Your password</span><input type="password" name="password" required autoComplete="current-password" /></label>
            <button className="btn" disabled={busy}>Show my recovery code</button>
          </form>
        </details>
      </>}
    </section>
  );
}
