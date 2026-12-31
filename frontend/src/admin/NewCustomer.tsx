import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { prices, programs, programSlugs, type Currency, type ProgramSlug } from '@shared/config';
import { genders, parseEnquiry, whatsappNumber, type Gender } from '@shared/forms';
import { tones } from '@shared/tones';
import { api, useLoad } from '../api';
import { Loading, Page } from '../components/Page';
import type { Message } from './Messages';
import { SendWhatsApp, loginText } from './shared';

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const suggest = () => Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => LETTERS[n % LETTERS.length]).join('');

type Draft = { name: string; userId: string; phone: string; personName: string; situation: string; goal: string; struggle: string; gender: Gender; };
const EMPTY: Draft = { name: '', userId: '', phone: '', personName: '', situation: '', goal: '', struggle: '', gender: '' };

/** What the form starts with, read from a message so nothing is typed twice. */
function fromMessage(text: string, name = '', contact = '') {
  const p = parseEnquiry(text), who = name || p.name;
  const id = who.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
  const draft: Draft = {
    name: who.slice(0, 40), userId: id && `${id}${10 + (crypto.getRandomValues(new Uint8Array(1))[0] % 90)}`,
    phone: whatsappNumber(contact) ?? p.phone, personName: p.person.slice(0, 40),
    situation: (p.details || text.trim()).slice(0, 1500), goal: p.goal.slice(0, 500), struggle: p.struggle.slice(0, 500),
    gender: p.gender,
  };
  return { draft, program: p.slug };
}

export function NewCustomer() {
  const me = useLoad<{ admin: boolean }>('/auth/me');
  const go = useNavigate();
  const from = (useLocation().state as { from?: Message } | null)?.from;
  const [start] = useState(() => (from ? fromMessage(from.message, from.name, from.contact) : null));
  const [draft, setDraft] = useState<Draft>(start?.draft ?? EMPTY);
  const [filled, setFilled] = useState(0); // a new number makes the form take the new draft
  const [pasted, setPasted] = useState('');
  const [program, setProgram] = useState<ProgramSlug>(start?.program ?? from?.program ?? 'sp');
  const [currency, setCurrency] = useState<Currency>('INR');
  const [password, setPassword] = useState(suggest);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [login, setLogin] = useState<{ id: string; userId: string; password: string; phone: string | null } | null>(null);
  if (!me.data) return <Loading error={me.error} />;
  if (!me.data.admin) return <Page className="narrow"><p className="alert">Please <Link to="/login">sign in as admin</Link>.</p></Page>;
  const p = programs[program];

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '');
    setBusy(true); setError(''); setFields({});
    try {
      const userId = v('userId').trim().toLowerCase();
      const { id } = await api('/admin/customers', 'POST', {
        userId, password, program, currency, amount: Math.round(Number(v('amount')) * 100), adult: f.has('adult'), phone: v('phone'),
        answers: { name: v('name'), personName: v('personName'), situation: v('situation'), goal: v('goal'), struggle: v('struggle'), tone: v('tone'), gender: v('gender') },
      });
      setLogin({ id, userId, password, phone: whatsappNumber(v('phone')) });
    } catch (err) { setError((err as Error).message); setFields((err as { fields?: Record<string, string> }).fields ?? {}); }
    setBusy(false);
  }

  if (login) return (
    <Page title="Customer added">
      <h1>Customer added</h1>
      <section className="panel">
        {login.password ? <>
          <p>Send these to your customer. The password is shown only now.</p>
          <pre className="login">{`Sign in: ${location.origin}/login\n${login.userId.includes('@') ? 'Email' : 'User ID'}: ${login.userId}\nPassword: ${login.password}`}</pre>
          <p><SendWhatsApp phone={login.phone} text={loginText(login.userId, login.password)} label="Send on WhatsApp" /></p>
        </> : <p>A new plan was added for <b>{login.userId}</b>. Their password has not changed.</p>}
        <button className="btn" onClick={() => go(`/admin/${login.id}`)}>Write their plan</button>
      </section>
    </Page>
  );

  const bad = (k: string) => (fields[k] ? { 'aria-invalid': true as const } : {});
  const err = (k: string) => fields[k] && <small className="bad">{fields[k]}</small>;
  const text = (name: string, label: string, rows: number, min: number, max: number, hint?: string) =>
    <label className="field"><span>{label}</span>{hint && <small>{hint}</small>}<textarea name={name} defaultValue={draft[name as 'situation' | 'goal' | 'struggle']} required minLength={min} maxLength={max} rows={rows} {...bad(name)} />{err(name)}</label>;
  return (
    <Page title="New customer">
      <h1>New customer</h1>
      <p className="sub">Create their sign-in and record what they told you.</p>
      <details className="card paste">
        <summary>Paste a WhatsApp message to fill the form</summary>
        <textarea aria-label="WhatsApp message" rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)} />
        <button type="button" className="btn small" disabled={!pasted.trim()} onClick={() => {
          const r = fromMessage(pasted);
          setDraft(r.draft); if (r.program) setProgram(r.program); setFilled((n) => n + 1);
        }}>Fill the form</button>
      </details>
      {(from || filled > 0) && <p className="sub" role="status">Filled from the message. Please check every box before you create the customer.</p>}
      <form className="form wide-form" key={filled} onSubmit={save}>
        <fieldset className="card"><legend>1. Sign-in</legend>
        <label className="field"><span>Email</span><small>They sign in with it, and can reset a forgotten password themselves. Without an email you can type a user ID like asha01, but then only you can reset it.</small><input name="userId" defaultValue={draft.userId} required minLength={3} maxLength={100} autoComplete="off" autoCapitalize="none" spellCheck={false} {...bad('userId')} />{err('userId')}</label>
        <label className="field"><span>Password</span><small>Change it if you like. Leave it empty to add a plan for a customer who already has an account.</small><input name="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" spellCheck={false} {...bad('password')} />{err('password')}</label>
        <label className="field"><span>WhatsApp number</span><small>To send the sign-in and follow up. You can leave it empty.</small><input name="phone" type="tel" inputMode="tel" maxLength={30} defaultValue={draft.phone} {...bad('phone')} />{err('phone')}</label>
        </fieldset>
        <fieldset className="card"><legend>2. Their story</legend>
        <label className="field"><span>Program</span><select name="program" value={program} onChange={(e) => setProgram(e.target.value as ProgramSlug)}>{programSlugs.map((s) => <option key={s} value={s}>{programs[s].name}</option>)}</select></label>
        <label className="field"><span>Customer’s first name</span><input name="name" defaultValue={draft.name} required maxLength={40} {...bad('name')} />{err('name')}</label>
        <label className="field"><span>Gender</span><select name="gender" defaultValue={draft.gender} required><option value="" disabled>Choose…</option>{Object.entries(genders).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select></label>
        {program === 'sp' && <label className="field"><span>Their person’s first name</span><input name="personName" defaultValue={draft.personName} required maxLength={40} {...bad('personName')} />{err('personName')}</label>}
        {text('situation', p.situationLabel, 5, 20, 1500, p.situationHint)}
        {text('goal', 'How do they want to feel after 30 days?', 2, 5, 500)}
        {text('struggle', 'What is hardest for them right now?', 2, 5, 500)}
        <label className="field"><span>How should the lines sound?</span><select name="tone">{Object.entries(tones).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
        </fieldset>
        <fieldset className="card"><legend>3. Payment</legend>
        <div className="pay">
          <label className="field"><span>Currency</span><select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}><option>INR</option><option>USD</option></select></label>
          <label className="field"><span>Amount received</span><input key={currency} name="amount" type="number" required min="0.01" step="0.01" defaultValue={prices[currency] / 100} {...bad('amount')} />{err('amount')}</label>
        </div>
        <label className="check"><input type="checkbox" className="switch" name="adult" required /><span>This customer is 18 or older.</span></label>
        </fieldset>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Create customer'}</button>
      </form>
    </Page>
  );
}
