import { waitUntil } from '@vercel/functions';
import { MAX_ATTEMPTS, runDraft } from './draft';
import { serviceClient } from './supabase';

/** Writes a draft in the background, without holding up the request that asked for it. */
// On Vercel, waitUntil keeps the server awake until the writing is done. Elsewhere it does nothing.
export const startDraft = (orderId: string) => waitUntil(runDraft(orderId).catch((e) => console.error('Draft failed', orderId, e instanceof Error ? e.message : e)));

/** Restarts AI writing that stopped part way. Plans that were never started are left for the admin. */
export async function restartDrafts() {
  const db = serviceClient();
  await db.from('rate_limits').delete().lt('window_start', new Date(Date.now() - 864e5).toISOString());
  const { data, error } = await db.from('orders').select('id').eq('status', 'drafting').lt('draft_attempts', MAX_ATTEMPTS).limit(50);
  if (error) console.error('Could not look for stopped drafts', error.message);
  for (const o of data ?? []) startDraft(o.id);
}
