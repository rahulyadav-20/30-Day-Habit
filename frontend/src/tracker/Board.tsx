// Vision board: a few pictures of the dream, each with a few words. Saved with the customer's account and seen only by them.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../api';
import { trapTab } from './Practice';
import { Ic, PLUS } from './ui';

type Photo = { id: string; data: string; caption: string };
const MAX = 6;

/** Makes the picture small before it leaves the phone. Redrawing it also drops the place and date stored inside. */
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  for (const [side, quality] of [[900, 0.8], [800, 0.7], [640, 0.6]]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/jpeg', quality);
    if (data.length <= 390000) return data;
  }
  throw new Error('too big');
}

export function Board({ planId, active, count }: { planId: string; active: boolean; count: (n: number) => void }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), [open, setOpen] = useState<number | null>(null);
  const send = (request: Promise<{ photos: Photo[] }>) => request.then((r) => { setPhotos(r.photos); setNote(''); }, (e) => setNote(e.message));
  useEffect(() => { if (active) void send(api(`/board/${planId}`)); else setOpen(null); }, [active, planId]);

  async function add(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setBusy(true);
    const data = await shrink(file).catch(() => '');
    if (data) await send(api(`/board/${planId}`, 'POST', { data })); else setNote('That picture could not be read. Try another one.');
    setBusy(false);
  }

  const list = photos ?? [];
  useEffect(() => count(list.length), [list.length]);
  return (
    <section className="dr-card" id="dmBoard">
      <header className="dm-head"><i aria-hidden="true"><Ic d="🖼️" /></i><div><h3>My vision board</h3><p>Up to {MAX} pictures. Tap one to see it big. Only you see them.</p></div></header>
      {!!list.length && <ul className="vb-grid">{list.map((p, i) => (
        <li key={p.id}>
          <button type="button" aria-label={`Open picture ${i + 1}${p.caption ? `: ${p.caption}` : ''}`} onClick={() => setOpen(i)}>
            <img src={p.data} alt="" />{p.caption && <span>{p.caption}</span>}
          </button>
        </li>
      ))}</ul>}
      {list.length < MAX && <label className="x-btn vb-add">{busy ? 'Adding…' : <><Ic d={PLUS} />Add a picture</>}<input type="file" accept="image/*" disabled={busy} onChange={(e) => void add(e.target)} /></label>}
      {note && <p className="x-note" role="alert">{note}</p>}
      {open !== null && !!list.length && <Viewer list={list} at={Math.min(open, list.length - 1)} go={setOpen} close={() => setOpen(null)}
        caption={(id, words) => void send(api(`/board/${planId}/${id}`, 'PUT', { caption: words }))}
        remove={(id) => { setOpen(null); void send(api(`/board/${planId}/${id}`, 'DELETE')); }} />}
    </section>
  );
}

function Viewer({ list, at, go, close, caption, remove }: { list: Photo[]; at: number; go: (i: number) => void; close: () => void; caption: (id: string, words: string) => void; remove: (id: string) => void }) {
  const photo = list[at];
  const [words, setWords] = useState(photo.caption), [armed, setArmed] = useState(false);
  const root = useRef<HTMLDivElement>(null), x = useRef<HTMLButtonElement>(null);
  const keep = () => { if (words.trim() !== photo.caption) caption(photo.id, words); };
  const move = (i: number) => { keep(); go(i); };
  useEffect(() => { setWords(photo.caption); setArmed(false); }, [photo.id]);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    x.current?.focus();
    return () => { document.body.style.overflow = ''; opener?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); keep(); close(); } else if (e.key === 'Tab') trapTab(e, root.current!);
    };
    document.addEventListener('keydown', keys);
    return () => document.removeEventListener('keydown', keys);
  });
  return createPortal(
    <div className="vb-view" ref={root} role="dialog" aria-modal="true" aria-label="My vision board">
      <div className="vb-row"><span>{at + 1} of {list.length}</span><button type="button" ref={x} className="vb-close" onClick={() => { keep(); close(); }}>Close</button></div>
      <img src={photo.data} alt={photo.caption || `My picture ${at + 1}`} />
      <div className="vb-row"><input aria-label="A few words for this picture" placeholder="A few words, like: My new home" maxLength={60} value={words} onChange={(e) => setWords(e.target.value)} onBlur={keep} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></div>
      <div className="vb-row">
        <button type="button" disabled={at === 0} onClick={() => move(at - 1)}>‹ Back</button>
        <button type="button" className={armed ? 'armed' : ''} onClick={() => (armed ? remove(photo.id) : setArmed(true))}>{armed ? 'Tap again to remove' : 'Remove'}</button>
        <button type="button" disabled={at === list.length - 1} onClick={() => move(at + 1)}>Next ›</button>
      </div>
    </div>,
    document.body,
  );
}
