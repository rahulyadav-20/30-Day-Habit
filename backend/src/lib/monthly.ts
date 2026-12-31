// A plan is paid by the month. It works for 35 days from the day it is approved or renewed
// (30 days of practice and 5 spare ones). After that it is switched off. Nothing is deleted.
import { isAdminEmail } from './env';
import { serviceClient } from './supabase';

export const PLAN_DAYS = 35;
const LASTS = PLAN_DAYS * 864e5;

/** When a delivered plan stops, or null when it has no end (not delivered yet, or the owner's own). */
export function planEnds(email: string, deliveredAt: string | null | undefined): string | null {
  return !deliveredAt || isAdminEmail(email) ? null : new Date(Date.parse(deliveredAt) + LASTS).toISOString();
}
export const hasEnded = (ends: string | null, now = Date.now()) => !!ends && Date.parse(ends) <= now;

/** The new start date after a payment. Renewing early keeps the days that are still left. */
export function renewedFrom(deliveredAt: string | null, now = Date.now()) {
  const end = deliveredAt ? Date.parse(deliveredAt) + LASTS : 0;
  return new Date(end > now ? end : now).toISOString();
}

/** Whether this plan is still running. The caller has already checked who is asking. */
export async function isRunning(planId: string): Promise<boolean> {
  const { data, error } = await serviceClient().from('plans').select('orders(email, delivered_at)').eq('id', planId).maybeSingle();
  if (error) throw error;
  const found = data?.orders as unknown as { email: string; delivered_at: string | null } | { email: string; delivered_at: string | null }[] | undefined;
  const order = Array.isArray(found) ? found[0] : found;
  return !!order && !hasEnded(planEnds(order.email, order.delivered_at));
}
