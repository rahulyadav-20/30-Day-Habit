// Creates your admin sign-in, or gives it a new password. Usage: npm run admin -- you@example.com
import { existsSync } from 'node:fs';
import path from 'node:path';
import { newPassword, setPassword } from '../src/lib/accounts';
import { isAdminEmail } from '../src/lib/env';

const envFile = path.join(import.meta.dirname, '../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const email = (process.argv[2] ?? '').trim().toLowerCase();
if (!isAdminEmail(email)) {
  console.error('Give an email address that is listed in ADMIN_EMAILS in backend/.env, for example: npm run admin -- you@example.com');
  process.exit(1);
}
const password = newPassword();
await setPassword(email, password);
console.log(`\nAdmin sign-in\n  User ID:  ${email}\n  Password: ${password}\n\nKeep it safe. Run this again to get a new password.`);
