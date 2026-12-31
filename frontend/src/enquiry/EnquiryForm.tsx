import { useState } from 'react';
import { business } from '@shared/config';
import { enquiryText, forms, genders, generalForm, programName, whatsappLink, type Gender } from '@shared/forms';
import type { ProgramSlug } from '@shared/config';
import { hinglishReady, languages } from '@shared/languages';
import { api } from '../api';
import './enquiry.css';

/** The questions for one program. The answers can go by WhatsApp or to the admin panel. */
export function EnquiryForm({ slug }: { slug: ProgramSlug | '' }) {
  const form = slug ? forms[slug] : generalForm;
  const [name, setName] = useState(''), [contact, setContact] = useState('');
  // answers are kept per program, so switching between programs loses nothing
  const [all, setAll] = useState<Record<string, string>>({});
  const [gender, setGender] = useState<Gender>('');
  const [language, setLanguage] = useState<string>(languages.en);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  const [problem, setProblem] = useState('');
  const answers = form.questions.map((_, i) => all[`${slug}.${i}`] ?? '');
  const text = enquiryText(slug, name, answers, hinglishReady ? language : undefined, gender);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setProblem('');
    const how = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    if (how === 'whatsapp') {
      window.open(whatsappLink(business.whatsapp, text), '_blank', 'noopener');
      return setSent('WhatsApp is opening with your message ready. Press send there.');
    }
    if (contact.trim().length < 5) return setProblem('Please add your phone number or email, so I can reply.');
    setBusy(true);
    try {
      await api('/messages', 'POST', { name, contact, program: slug, message: text });
      setSent('Message sent. I will reply on the contact you gave.');
    } catch (err) { setProblem((err as Error).message); }
    setBusy(false);
  }

  if (sent) return (
    <div className="enquiry done" role="status"><h2>Thank you</h2><p>{sent}</p><button className="link" onClick={() => setSent('')}>Back to the form</button></div>
  );
  return (
    <form className="enquiry" onSubmit={send}>
      <header><small>{programName(slug)}</small><h2>{form.title}</h2></header>
      <label className="field"><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} name="name" required maxLength={60} autoComplete="name" /></label>
      <fieldset className="field">
        <legend><span>Gender</span></legend>
        <div className="choices">{Object.entries(genders).map(([k, label]) => <label key={k}><input type="radio" name="gender" value={k} checked={gender === k} required onChange={() => setGender(k as Gender)} /><span>{label}</span></label>)}</div>
      </fieldset>
      {form.questions.map((q, i) => {
        const id = `${slug}.${i}`, value = answers[i], set = (v: string) => setAll((a) => ({ ...a, [id]: v }));
        const title = <span>{q.label}{q.optional && <em> (optional)</em>}</span>;
        return q.choices ? (
          <fieldset key={id} className="field">
            <legend>{title}</legend>
            <div className="choices">{q.choices.map((c) => (
              <label key={c}><input type="radio" name={`a${i}`} value={c} checked={value === c} required={!q.optional} onChange={() => set(c)} /><span>{c}</span></label>
            ))}</div>
          </fieldset>
        ) : (
          <label key={id} className="field">{title}
            {q.long
              ? <textarea name={`a${i}`} value={value} onChange={(e) => set(e.target.value)} required={!q.optional} rows={3} maxLength={400} placeholder={q.hint} />
              : <input name={`a${i}`} value={value} onChange={(e) => set(e.target.value)} required={!q.optional} maxLength={150} placeholder={q.hint} />}
          </label>
        );
      })}
      {hinglishReady && <fieldset className="field">
        <legend><span>Language of your lines</span></legend>
        <div className="choices">{Object.values(languages).map((l) => <label key={l}><input type="radio" name="language" value={l} checked={language === l} onChange={() => setLanguage(l)} /><span>{l}</span></label>)}</div>
      </fieldset>}
      <label className="field"><span>Your phone or email <em>(needed for “Send message”)</em></span><input value={contact} onChange={(e) => setContact(e.target.value)} name="contact" maxLength={120} /></label>
      <label className="check"><input type="checkbox" name="adult" required /><span>I am 18 or older</span></label>
      <details className="preview"><summary>See your message</summary><p>{text}</p></details>
      {problem && <p className="alert" role="alert">{problem}</p>}
      <div className="send">
        {business.whatsapp && <button className="btn whatsapp" value="whatsapp">Send on WhatsApp</button>}
        <button className="btn quiet" value="message" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
      </div>
      <p className="help">This is not watched day and night. If you need help now, in India call Tele-MANAS on <a href="tel:14416">14416</a>, or see <a href="https://findahelpline.com">findahelpline.com</a>.</p>
    </form>
  );
}
