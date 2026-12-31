import { useState } from 'react';
import demo from '../../../backend/content/demo.json';

// The first line of each time of day from the self-concept plan, so these are real lines.
const lines = demo.days.map((d) => d.map((t) => t[0]));
const themes = demo.parts[0].titles;
const TIMES = ['Morning', 'Afternoon', 'Night'] as const;

const arc = (i: number) => {
  const point = (deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(22 + 18 * Math.cos(a)).toFixed(2)} ${(22 + 18 * Math.sin(a)).toFixed(2)}`; };
  return `M${point(i * 120 + 12)}A18 18 0 0 1 ${point(i * 120 + 108)}`;
};

/** A working preview of the 30-day tracker. Nothing is saved. */
export function TrackerDemo() {
  const [day, setDay] = useState(0);
  const [time, setTime] = useState(0);
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const key = day * 3 + time, isDone = done.has(key);

  function toggle() {
    const next = new Set(done);
    if (isDone) next.delete(key);
    else {
      next.add(key);
      // on to the next part of the day, so the sky moves with you
      const open = [1, 2].map((n) => (time + n) % 3).find((t) => !next.has(day * 3 + t));
      if (open !== undefined) setTimeout(() => setTime(open), 450);
    }
    setDone(next);
  }

  return (
    <div className="tracker">
      <div className="tracker-days">
        <p><b>{done.size}</b> of 90 done</p>
        <div className="bar"><i style={{ width: `${(done.size / 90) * 100}%` }} /></div>
        <ul>{lines.map((_, d) => {
          const count = [0, 1, 2].filter((t) => done.has(d * 3 + t)).length;
          return (
            <li key={d}><button aria-label={`Day ${d + 1}, ${count} of 3 done`} aria-pressed={d === day} className={count === 3 ? 'full' : ''} onClick={() => { setDay(d); setTime(0); }}>
              <svg viewBox="0 0 44 44" aria-hidden="true">{[0, 1, 2].map((t) => <path key={t} d={arc(t)} className={done.has(d * 3 + t) ? 'on' : ''} />)}<text x="22" y="26.5">{d + 1}</text></svg>
            </button></li>
          );
        })}</ul>
      </div>

      <div className="tracker-now" data-time={time}>
        <i className="tracker-orb" aria-hidden="true" />
        <p className="tracker-day">Day {day + 1} of 30 · {themes[day]}</p>
        <div className="tracker-tabs" role="group" aria-label="Time of day">
          {TIMES.map((t, i) => <button key={t} aria-pressed={time === i} onClick={() => setTime(i)}>{done.has(day * 3 + i) ? '✓ ' : ''}{t}</button>)}
        </div>
        <blockquote key={key} aria-live="polite">“{lines[day][time]}”</blockquote>
        <button className="btn" onClick={toggle}>{isDone ? 'Done ✓ Undo' : 'I said it'}</button>
      </div>
    </div>
  );
}
