import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';

export function Login() {
  const go = useNavigate();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setProblem('');
    const f = new FormData(e.currentTarget);
    try { go((await api('/auth/login', 'POST', { userId: f.get('userId'), password: f.get('password') })).to, { replace: true }); }
    catch (err) { setProblem((err as Error).message); setBusy(false); }
  }
  return (
    <Page title="Sign in" className="auth">
      <div className="card">
      <span className="tile large"><Icon name="lock" /></span>
      <h1>Sign in</h1>
      <p className="lead">Use the user ID and password I sent you.</p>
      {problem && <p className="alert" role="alert">{problem}</p>}
      <form onSubmit={send} className="form">
        <label className="field"><span>User ID</span><input name="userId" required autoComplete="username" autoCapitalize="none" spellCheck={false} /></label>
        <label className="field"><span>Password</span><input type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn" disabled={busy}>Sign in</button>
      </form>
      <p className="price">Forgot your password, or do not have one yet? <Link to="/contact">Message me</Link>.</p>
      </div>
    </Page>
  );
}
