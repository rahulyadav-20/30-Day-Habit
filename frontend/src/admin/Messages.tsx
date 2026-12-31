import { Link } from 'react-router';
import { programs, type ProgramSlug } from '@shared/config';
import { whatsappNumber } from '@shared/forms';
import { api, useLoad } from '../api';
import { Loading, Page } from '../components/Page';
import { SendWhatsApp, when } from './shared';

export type Message = { id: string; created_at: string; name: string; contact: string; program: ProgramSlug | null; message: string };

export function Messages() {
  const { data, error, reload } = useLoad<{ messages: Message[] }>('/admin/messages');
  if (!data) return <Loading error={error} />;
  return (
    <Page title="Messages">
      <h1>Messages</h1>
      <p className="sub">Sent from the Contact me page. Messages sent on WhatsApp arrive on your phone instead.</p>
      {!data.messages.length && <p className="card">No messages yet.</p>}
      {data.messages.map((m) => {
        const phone = whatsappNumber(m.contact);
        return (
          <article className="card message" key={m.id}>
            <h2>{m.name}</h2>
            <p><b>{m.contact}</b></p>
            <p className="price">{when(m.created_at)}{m.program && ` · ${programs[m.program].name}`}</p>
            <p className="text">{m.message}</p>
            <div className="actions">
              {phone && <SendWhatsApp phone={phone} label="Reply on WhatsApp" text={`Hi ${m.name}, thank you for your message. `} />}
              {m.contact.includes('@') && <a className="btn small" href={`mailto:${m.contact}`}>Reply by email</a>}
              <Link className="btn small quiet" to="/admin/new" state={{ from: m }}>Create customer</Link>
              <button className="btn small danger" onClick={async () => { if (window.confirm('Delete this message?')) { await api(`/admin/messages/${m.id}`, 'DELETE'); await reload(); } }}>Delete message</button>
            </div>
          </article>
        );
      })}
    </Page>
  );
}
