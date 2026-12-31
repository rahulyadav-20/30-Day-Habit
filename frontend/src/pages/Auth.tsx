import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';

export function Login() {
  const go = useNavigate();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [forgot, setForgot] = useState(false);
  // Someone already signed in on this device goes straight to their page.
  useEffect(() => {
    let here = true;
    api('/auth/me').then((me) => { if (here && me.signedIn) go(me.admin ? '/admin' : '/my-plan', { replace: true }); }, () => {});
    return () => { here = false; };
  }, [go]);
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
      <p className="lead">Use the email and password I sent you.</p>
      {problem && <p className="alert" role="alert">{problem}</p>}
      <form onSubmit={send} className="form">
        <label className="field"><span>Email or user ID</span><input name="userId" required autoComplete="username" autoCapitalize="none" spellCheck={false} /></label>
        <label className="field"><span>Password</span><input type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn" disabled={busy}>Sign in</button>
      </form>
      <p><button type="button" className="btn small quiet forgot" onClick={() => setForgot(true)}>Forgot password?</button></p>
      </div>
    </Page>
  );
}

function Reset({ back }: { back: () => void }) {
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email'), [email, setEmail] = useState('');
  async function run(work: () => Promise<void>) {
    setBusy(true); setProblem('');
    try { await work(); } catch (err) { setProblem((err as Error).message); }
    setBusy(false);
  }
  function ask(e: React.FormEvent) {
    e.preventDefault();
    void run(async () => { await api('/auth/forgot', 'POST', { email }); setStep('code'); });
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get('password') !== f.get('again')) return setProblem('The two passwords are not the same.');
    void run(async () => { await api('/auth/reset', 'POST', { email, code: f.get('code'), password: f.get('password') }); setStep('done'); });
  }
  return (
    <Page title="New password" className="auth">
      <div className="card">
      <span className="tile large"><Icon name="lock" /></span>
      <h1>{step === 'done' ? 'Password changed' : 'New password'}</h1>
      {problem && <p className="alert" role="alert">{problem}</p>}
      {step === 'email' && <>
        <p className="lead">Type your email. We will send you a code.</p>
        <form onSubmit={ask} className="form">
          <label className="field"><span>Email</span><input type="email" name="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button className="btn" disabled={busy}>Send me a code</button>
        </form>
      </>}
      {step === 'code' && <>
        <p className="lead">If {email} has an account, a code is on its way. Look in spam too.</p>
        <form onSubmit={save} className="form">
          <label className="field"><span>Code from the email</span><input name="code" required inputMode="numeric" autoComplete="one-time-code" /></label>
          <label className="field"><span>New password (8 or more)</span><input type="password" name="password" required minLength={8} autoComplete="new-password" /></label>
          <label className="field"><span>New password again</span><input type="password" name="again" required minLength={8} autoComplete="new-password" /></label>
          <button className="btn" disabled={busy}>Save new password</button>
        </form>
        <p><button type="button" className="link" onClick={() => setStep('email')}>Send a new code</button></p>
      </>}
      {step === 'done' && <p className="lead">Sign in with your new password.</p>}
      <button type="button" className="link" onClick={back}>Back to sign in</button>
      </div>
    </Page>
  );
}
