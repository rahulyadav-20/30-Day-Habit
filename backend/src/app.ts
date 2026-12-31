import { readFileSync } from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import { distDir, siteUrl } from './lib/env';
import { textFor, withHead } from './lib/html';
import { contentPolicy, pageExists, robots, sitemap } from './lib/seo';
import { accountRoutes, trackerPage } from './routes/account';
import { adminRoutes } from './routes/admin';
import { extraRoutes } from './routes/extras';
import { publicRoutes } from './routes/public';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Number of proxies in front of the server, so that visitors' addresses are read correctly.
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
  // The built React app. In development, Vite serves it instead.
  const dist = distDir();
  const page = (name: string) => readFileSync(path.join(dist, name), 'utf8');
  const policy = dist ? contentPolicy([page('index.html'), page('tracker.html')]) : '';
  app.use(compression()); // pages and data travel several times smaller
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    // Browsers name the site a change comes from. Refuse changes sent by other sites.
    if (policy) res.set('Content-Security-Policy', policy);
    const origin = req.get('origin');
    if (req.method !== 'GET' && req.method !== 'HEAD' && origin && origin !== new URL(siteUrl()).origin) return void res.status(403).json({ error: 'Not allowed' });
    next();
  });

  app.use('/api/admin', adminRoutes);
  app.use('/api', publicRoutes);
  app.use('/api', accountRoutes);
  app.use('/api', extraRoutes);
  app.use('/api', (_req, res) => void res.status(404).json({ error: 'Not found' }));
  app.get('/my-plan/:id', trackerPage);

  app.get('/robots.txt', (_req, res) => void res.type('text/plain').send(robots(siteUrl())));
  app.get('/sitemap.xml', async (_req, res) => void res.type('application/xml').send(await sitemap(siteUrl())));

  if (dist) {
    app.use(express.static(dist, { index: false }));
    const html = page('index.html');
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.status((await pageExists(req.path)) ? 200 : 404).set('Cache-Control', 'no-cache').type('html').send(withHead(html, await textFor(req.path), req.path));
    });
  }
  app.use((err: Error & { status?: number }, req: Request, res: Response, _next: NextFunction) => {
    const status = err.status ?? 500;
    if (status >= 500) console.error('Request failed', req.method, req.path, err.message);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : 'Bad request' });
  });
  return app;
}
