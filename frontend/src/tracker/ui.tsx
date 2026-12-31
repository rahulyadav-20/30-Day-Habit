import { useState } from 'react';
// Small pieces used across the tracker.
import { CHECK } from './content';

export const PLAY = '<path d="M8 5v14l11-7z"/>';
export const STOP = '<rect x="6" y="6" width="12" height="12" rx="2"/>';
export const PLUS = '<path d="M12 5v14M5 12h14"/>';

/** A real-world picture icon (🏠, ☀️), or a simple drawn shape such as a tick */
export const Ic = ({ d = CHECK, cls }: { d?: string; cls?: string }) =>
  !d.startsWith('<') ? <span className={cls ? `emoji ${cls}` : 'emoji'} aria-hidden="true">{d}</span> :
  <svg className={cls ? `i ${cls}` : 'i'} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;

export const longDate = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const speechOK = 'speechSynthesis' in window;
export const stopSpeech = () => { if (speechOK) speechSynthesis.cancel(); };
export function speak(texts: string[], done?: () => void) {
  if (!speechOK || !texts.length) return;
  speechSynthesis.cancel();
  texts.forEach((t, i) => {
    const u = new SpeechSynthesisUtterance(t);
    u.rate = 0.9;
    if (done && i === texts.length - 1) u.onend = done;
    speechSynthesis.speak(u);
  });
}
export const buzz = (pattern: number | number[]) => { navigator.vibrate?.(pattern); };

/** An on/off choice about this screen, remembered on this device. */
export function useStored(key: string): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } });
  return [on, (value: boolean) => { setOn(value); try { localStorage.setItem(key, value ? '1' : '0'); } catch { /* private mode */ } }];
}
