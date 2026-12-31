import { existsSync } from 'node:fs';
import path from 'node:path';
import { createApp } from './app';
import { restartDrafts } from './lib/jobs';

const envFile = path.join(import.meta.dirname, '../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile); // values already set on the host win

const port = Number(process.env.PORT ?? 4000);
createApp().listen(port, () => console.log(`Backend ready on port ${port}`));

const tidy = () => void restartDrafts().catch((e) => console.error('Restarting drafts failed', e instanceof Error ? e.message : e));
setTimeout(tidy, 60_000).unref();
setInterval(tidy, 6 * 3600_000).unref();
