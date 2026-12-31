import { business } from '@shared/config';
import { whatsappLink } from '@shared/forms';

export const HELLO = 'Hi, I would like a 30-day affirmation plan.';

/** The button that opens a chat with the business. Nothing is shown if no number is set. */
export function WhatsAppMe({ label = 'Message me on WhatsApp', text = HELLO }: { label?: string; text?: string }) {
  if (!business.whatsapp) return null;
  return <a className="btn whatsapp" href={whatsappLink(business.whatsapp, text)} target="_blank" rel="noreferrer">💬 {label}</a>;
}
