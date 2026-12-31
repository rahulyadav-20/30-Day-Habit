// Voice affirmations: the customer's own recording of a day's lines, or else the phone's voice.
// Recordings stay in this browser and are never uploaded.
import { useEffect, useRef, useState } from 'react';
import { SLOTS } from './content';
import { Ic, PLAY, STOP, speechOK } from './ui';

const canRecord = !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window;

function box<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return new Promise((done) => {
    try {
      const open = indexedDB.open('voice', 1);
      open.onupgradeneeded = () => { open.result.createObjectStore('clips'); };
      open.onerror = () => done(undefined);
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction('clips', mode), r = run(tx.objectStore('clips'));
        tx.oncomplete = () => { db.close(); done(r.result); };
        tx.onerror = tx.onabort = () => { db.close(); done(undefined); };
      };
    } catch { done(undefined); } // storage is blocked
  });
}

export function Voice({ planId, day, time, active, speaking, listen, quiet }: { planId: string; day: number; time: number; active: boolean; speaking: boolean; listen: () => void; quiet: () => void }) {
  const key = `${planId}:${day}:${time}`;
  const [clip, setClip] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false), [playing, setPlaying] = useState(false), [note, setNote] = useState('');
  const recorder = useRef<MediaRecorder | null>(null), audio = useRef<HTMLAudioElement | null>(null), asked = useRef(0);

  const stopPlaying = () => { if (audio.current) { audio.current.pause(); URL.revokeObjectURL(audio.current.src); audio.current = null; } setPlaying(false); };
  const stopRecording = () => { asked.current++; if (recorder.current?.state === 'recording') recorder.current.stop(); recorder.current = null; setRecording(false); };

  // Another day or time: finish what is running, then look for that one's recording
  useEffect(() => {
    let current = true;
    setClip(null); setNote('');
    void box<Blob>('readonly', (s) => s.get(key)).then((b) => { if (current) setClip(b ?? null); });
    return () => { current = false; stopRecording(); stopPlaying(); };
  }, [key]);
  useEffect(() => { if (!active) { stopRecording(); stopPlaying(); } }, [active]);

  async function record() {
    quiet(); stopPlaying(); setNote('');
    const mine = ++asked.current;
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return setNote('Please allow the microphone to record.'); }
    if (mine !== asked.current) return stream.getTracks().forEach((t) => t.stop()); // left this screen while being asked
    const r = new MediaRecorder(stream), parts: Blob[] = [];
    const limit = setTimeout(() => stopRecording(), 5 * 60000);
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      clearTimeout(limit);
      stream.getTracks().forEach((t) => t.stop());
      const made = new Blob(parts, { type: r.mimeType });
      if (!made.size) return;
      // saved under the day and time it was started for, even if the screen has moved on
      void box('readwrite', (s) => s.put(made, key)).then((ok) => { if (ok === undefined) setNote('This browser could not keep the recording.'); });
      setClip(made);
    };
    recorder.current = r;
    r.start();
    setRecording(true);
  }
  function play() {
    if (playing) return stopPlaying();
    quiet();
    const a = new Audio(URL.createObjectURL(clip!));
    a.onended = stopPlaying;
    audio.current = a;
    setPlaying(true);
    a.play().catch(() => { stopPlaying(); setNote('The recording could not be played.'); });
  }

  if (!canRecord && !speechOK) return null;
  return (
    <section className="voice" aria-label="Voice affirmations">
      <b>Hear my {SLOTS[time].label.toLowerCase()} lines</b>
      <div>
        {recording ? <button type="button" className="vo-main rec" onClick={stopRecording}><Ic d={STOP} />Stop recording</button> : <>
          {clip ? <button type="button" className="vo-main" onClick={play}><Ic d={playing ? STOP : PLAY} />{playing ? 'Stop' : 'My voice'}</button>
            : speechOK && <button type="button" className="vo-main" onClick={listen}><Ic d={speaking ? STOP : PLAY} />{speaking ? 'Stop' : 'Phone voice'}</button>}
          {canRecord && <button type="button" onClick={() => void record()}><Ic d="🎙" />{clip ? 'Record again' : 'Record my voice'}</button>}
          {clip && <button type="button" onClick={() => { stopPlaying(); setClip(null); void box('readwrite', (s) => s.delete(key)); }}>Delete</button>}
        </>}
      </div>
      <small role="status">{note || (recording ? 'Read your lines aloud, slowly. Press stop when you finish.' : 'Your recording stays on this phone only.')}</small>
    </section>
  );
}
