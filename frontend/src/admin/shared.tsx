import { Link } from 'react-router';
import { formatPrice, programs, type Currency, type ProgramSlug } from '@shared/config';
import { whatsappLink } from '@shared/forms';

export type Order = { id: string; userId: string; name: string | null; program: ProgramSlug; status: string; paid_at: string | null; amount: number; currency: Currency; draft_error: string | null; ended?: boolean };
export const statusLabel: Record<string, string> = { review: 'Ready to review', paid: 'Not written yet', drafting: 'Being written', delivered: 'Delivered' };
export const when = (s: string) => new Date(s).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export function OrderList({ orders }: { orders: Order[] }) {
  return (
    <ul className="list orders">{orders.map((o) => (
      <li key={o.id} style={{ '--c': programs[o.program].color } as React.CSSProperties}><Link to={`/admin/${o.id}`}>
        <span className="tile letter">{(o.name ?? '?')[0].toUpperCase()}</span>
        <span><b>{o.name ?? 'Deleted customer'}</b><small>{o.userId}</small></span>
        <span>{programs[o.program].name}<small>{formatPrice(o.amount, o.currency)}{o.paid_at && ` · ${when(o.paid_at)}`}</small></span>
        <span className={`badge ${o.status}`}>{o.ended ? 'Ended' : statusLabel[o.status]}</span>
        <span className="chevron" aria-hidden="true">›</span>
        {(o.draft_error && o.status !== 'review') && <small className="bad">Stopped: needs a look</small>}
      </Link></li>
    ))}</ul>
  );
}

/** Opens WhatsApp with the message ready. Without a number, WhatsApp asks who to send it to. */
export function SendWhatsApp({ phone, text, label, quiet }: { phone?: string | null; text: string; label: string; quiet?: boolean }) {
  return <a className={`btn small ${quiet ? 'quiet' : 'whatsapp'}`} href={whatsappLink(phone ?? '', text)} target="_blank" rel="noreferrer">💬 {label}</a>;
}
/** Asks a customer to pay for another month, before or after the plan closes. */
export function renewText(name: string | null | undefined, program: ProgramSlug, endsAt: string, ended?: boolean) {
  const day = new Date(endsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  return `Hi ${name ?? ''}, your ${programs[program].name} plan ${ended ? 'ended' : 'ends'} on ${day}. Would you like to continue for next month? Everything you wrote is saved.`;
}
export const loginText = (userId: string, password: string) => `Your 30-day plan sign-in\n\nOpen: ${location.origin}/login\n${userId.includes('@') ? 'Email' : 'User ID'}: ${userId}\nPassword: ${password}\n\nPlease keep this private.`;
