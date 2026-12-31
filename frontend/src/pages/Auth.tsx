import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';

export function Login() {
  const go = useNavigate();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [forgot, setForgot] = useState(false);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setProblem('');
    const f = new FormData(e.currentTarget);
    try { go((await api('/auth/login', 'POST', { userId: f.get('userId'), password: f.get('password') })).to, { replace: true }); }
    catch (err) { setProblem((err as Error).message); setBusy(false); }
  }
  if (forgot) return <Reset back={() => { setForgot(false); setProblem(''); }} />;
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
      <p><button type="button" className="btn small quiet forgot" onClick={() => setForgot(true)}>Forgot password?</button></p>
      <p className="price">Do not have a user ID yet? <Link to="/contact">Message me</Link>.</p>
      </div>
    </Page>
  );
}

function Reset({ back }: { back: () => void }) {
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), [code, setCode] = useState('');
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setProblem('');
    const f = new FormData(e.currentTarget);
    if (f.get('password') !== f.get('again')) return setProblem('The two passwords are not the same.');
    setBusy(true);
    try { setCode((await api('/auth/reset', 'POST', { userId: f.get('userId'), code: f.get('code'), password: f.get('password') })).code); }
    catch (err) { setProblem((err as Error).message); }
    setBusy(false);
  }
  return (
    <Page title="New password" className="auth">
      <div className="card">
      <span className="tile large"><Icon name="lock" /></span>
      {code ? <>
        <h1>Password changed</h1>
        <p className="lead">Your old recovery code is used up. Save this new one now. It is shown only once.</p>
        <pre className="recovery">{code}</pre>
        <button type="button" className="btn" onClick={back}>I saved it. Sign in</button>
      </> : <>
        <h1>New password</h1>
        <p className="lead">Type your user ID and the recovery code you saved.</p>
        {problem && <p className="alert" role="alert">{problem}</p>}
        <form onSubmit={send} className="form">
          <label className="field"><span>User ID</span><input name="userId" required autoComplete="username" autoCapitalize="none" spellCheck={false} /></label>
          <label className="field"><span>Recovery code</span><input name="code" required autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
          <label className="field"><span>New password (8 or more)</span><input type="password" name="password" required minLength={8} autoComplete="new-password" /></label>
          <label className="field"><span>New password again</span><input type="password" name="again" required minLength={8} autoComplete="new-password" /></label>
          <button className="btn" disabled={busy}>Save new password</button>
        </form>
        <p className="price">No recovery code? Only I can give you a new password. <Link to="/contact">Contact me</Link>.</p>
        <button type="button" className="link" onClick={back}>Back to sign in</button>
      </>}
      </div>
    </Page>
  );
}
