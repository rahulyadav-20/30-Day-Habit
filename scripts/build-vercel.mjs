// Prepares what Vercel serves: the server as one file, and the pictures, styles and scripts as plain files.
// The two HTML pages are left to the server, which adds each page's title and guards the tracker.
import { cpSync, rmSync } from 'node:fs';
import { build } from 'esbuild';

await build({ entryPoints: ['backend/src/vercel.ts'], outfile: 'backend/dist/app.mjs', bundle: true, platform: 'node', format: 'esm', target: 'node22', packages: 'external', logLevel: 'warning' });
rmSync('vercel-static', { recursive: true, force: true });
cpSync('frontend/dist', 'vercel-static', { recursive: true, filter: (from) => !from.endsWith('.html') });
