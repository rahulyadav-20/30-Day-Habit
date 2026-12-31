import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { serviceClient } from './supabase';

// Customers sign in with their email. One who has only a user ID gets an address that exists
// inside the database and never receives mail (so they cannot reset their password themselves).
const DOMAIN = '@clients.local';
// An email address, so that they can reset a forgotten password themselves. A plain user ID also works.
export const userIdSchema = z.string().trim().toLowerCase().max(100)
  .refine((v) => /^[a-z0-9._-]{3,30}$/.test(v) || (z.email().safeParse(v).success && !v.endsWith(DOMAIN)), 'Enter their email, or a user ID of 3 to 30 letters and numbers.');
export const passwordSchema = z.string().min(8, 'Use at least 8 characters.').max(72, 'Use at most 72 characters.');
export const toEmail = (userIdOrEmail: string) => {
  const id = userIdOrEmail.trim().toLowerCase();
  return id.includes('@') ? id : id + DOMAIN;
};
export const toUserId = (email: string) => (email.endsWith(DOMAIN) ? email.slice(0, -DOMAIN.length) : email);

// No look-alike characters, so it can be read out or typed from a message.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newPassword = () => Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join('');

export async function findAccount(email: string) {
  const admin = serviceClient().auth.admin;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((u) => u.email === email);
    if (user || data.users.length < 1000) return user ?? null;
  }
}

/** Creates the account, or gives an existing one this password. */
export async function setPassword(email: string, password: string) {
  const admin = serviceClient().auth.admin;
  const user = await findAccount(email);
  const { error } = user ? await admin.updateUserById(user.id, { password }) : await admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
}
