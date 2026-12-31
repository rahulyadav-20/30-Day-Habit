import { writeDays } from './ai';
import { answersSchema } from './answers';
import type { ProgramSlug } from '../shared/config';
import { WEEKS, weekDays, type Days } from './lines';
import { serviceClient } from './supabase';

export const MAX_ATTEMPTS = 6;
const LEASE_SECONDS = 320; // renewed before each week; one week takes at most two tries of 120 s

/**
 * Writes whatever is still missing from a paid order, one week at a time. Safe to call again at any time:
 * finished weeks are kept and only one run can work on an order.
 */
export async function runDraft(orderId: string): Promise<void> {
  const db = serviceClient();
  const { data: claimed, error } = await db.rpc('claim_draft', { p_order: orderId, p_seconds: LEASE_SECONDS, p_max_attempts: MAX_ATTEMPTS });
  if (error) throw error;
  if (!claimed) return;

  const release = (patch: Record<string, unknown>) =>
    db.from('orders').update({ draft_lease: null, ...patch }).eq('id', orderId).eq('status', 'drafting').select('id');
  try {
    const { data: order, error: e1 } = await db.from('orders').select('program, answers, plans(days)').eq('id', orderId).single();
    if (e1) throw e1;
    const program = order.program as ProgramSlug;
    const answers = answersSchema.parse(order.answers);
    const plan = (Array.isArray(order.plans) ? order.plans[0] : order.plans) as { days: Days };
    const days: Days = { ...plan.days };

    // Weeks run in small groups: later weeks see the earlier ones, so lines do not repeat.
    for (let w = 0; w < WEEKS.length; w++) {
      const missing = weekDays(w).filter((d) => !days[String(d)]);
      if (!missing.length) continue;
      const { error: e0 } = await db.from('orders').update({ draft_lease: new Date(Date.now() + LEASE_SECONDS * 1000).toISOString() }).eq('id', orderId).eq('status', 'drafting');
      if (e0) throw e0;
      const written = await writeDays(program, answers, missing, days);
      const { error: e2 } = await db.rpc('save_days', { p_order: orderId, p_days: written });
      if (e2) throw e2;
      Object.assign(days, written);
    }

    const { error: e3 } = await release({ status: 'review' });
    if (e3) throw e3;
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error('Draft failed', orderId, message);
    await release({ draft_error: message.slice(0, 500) });
  }
}
