import { existsSync } from 'node:fs';
import path from 'node:path';


export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}
export const siteUrl = () => env('SITE_URL').replace(/\/$/, '');
export const isAdminEmail = (email?: string | null) =>
  !!email && (process.env.ADMIN_EMAILS ?? '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean).includes(email.toLowerCase());

/** The built website. The server's own folder is at another depth once it is packed into one file (Vercel). */
export const distDir = () => ['../../../frontend/dist', '../../frontend/dist'].map((p) => path.join(import.meta.dirname, p)).find(existsSync) ?? '';
