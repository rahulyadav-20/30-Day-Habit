// Puts the site on the phone's home screen. Android and computers offer a button; iPhone only has the Share menu.
import { useSyncExternalStore } from 'react';

type Offer = Event & { prompt: () => Promise<unknown> };
let offer: Offer | null = null;
const watchers = new Set<() => void>();
const set = (next: Offer | null) => { offer = next; watchers.forEach((f) => f()); };
// The browser makes its offer once, often before this page is opened, so it is kept from the start.
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as Offer); });
window.addEventListener('appinstalled', () => set(null));
const subscribe = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };

export function InstallApp() {
  const ready = useSyncExternalStore(subscribe, () => offer);
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  // an iPad says it is a Mac, but a Mac has no touch screen
  const apple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (installed || (!ready && !apple)) return null;
  return (
    <section className="panel install">
      <h2>Keep it on your phone</h2>
      {ready ? <>
        <p>Add Thirty Days to your home screen and open it like an app.</p>
        <button className="btn" onClick={async () => { await ready.prompt(); set(null); }}>Add to home screen</button>
      </> : <p>Tap the <b>Share</b> button of your browser, then <b>Add to Home Screen</b>. Sign in once inside the app, and it stays signed in.</p>}
    </section>
  );
}
