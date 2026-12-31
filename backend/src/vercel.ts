// The same server, for Vercel: it is called for each request instead of listening on a port.
import { createApp } from './app';

// Vercel knows the site's main address, so it need not be typed in by hand.
if (!process.env.SITE_URL && process.env.VERCEL_PROJECT_PRODUCTION_URL) process.env.SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;

export default createApp();
