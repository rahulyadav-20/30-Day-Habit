import { Ic } from './ui';
// The streak numbers, the 30 day rings and the weeks.
import { WEEKS, weekOf } from './content';
import { count, dayDate, isFull, posOf, posTotal, streak, summaryStats, todayIndex, touchedDays } from './model';
import { DAYS, type State } from './state';

const point = (a: number) => { const r = ((a - 90) * Math.PI) / 180; return `${(22 + 17.5 * Math.cos(r)).toFixed(2)} ${(22 + 17.5 * Math.sin(r)).toFixed(2)}`; };
const arc = (j: number) => `M${point(j * 120 + 14)} A17.5 17.5 0 0 1 ${point((j + 1) * 120 - 14)}`;

export function Calendar({ s, day, pick }: { s: State; day: number; pick: (i: number) => void }) {
  const stats = summaryStats(s), today = todayIndex(s), touched = touchedDays(s);
  const run = streak(s), pct = Math.round((stats.sessions / (DAYS * 3)) * 100), week = weekOf(day);
  return (
    <>
      <section className="stats" aria-label="Progress summary">
        <div className="stat"><span className="caption">🔥 Streak</span><b>{run} <small>{run === 1 ? 'day' : 'days'}</small></b><span className="stat-sub">Best {stats.best} {stats.best === 1 ? 'day' : 'days'}</span></div>
        <div className="stat"><span className="caption"><Ic d="📅" />Days</span><b>{stats.full}<small>/{DAYS}</small></b></div>
        <div className="stat"><span className="caption">✅ Check-ins</span><b>{stats.sessions}<small>/{DAYS * 3}</small></b></div>
        <div className="stat"><span className="caption"><Ic d="🏆" />Wins</span><b>{posTotal(s)}</b><span className="stat-sub">{today >= 0 && today < DAYS ? `Today ${posOf(s, today).length}` : ''}</span></div>
      </section>
      <section className="card cal-card" aria-label="30 day plan">
        <div className="cal-head"><h2>Your 30 days</h2><output>{pct}%</output></div>
        <div className="bar" role="progressbar" aria-label="Overall progress" aria-valuemin={0} aria-valuemax={DAYS * 3} aria-valuenow={stats.sessions}><i style={{ width: `${pct}%` }} /></div>
        <div className={`banner${stats.full === DAYS ? ' show' : ''}`} role="status">All 30 days complete. You showed up every day.</div>
        <div className="cal">
          {s.days.map((times, i) => {
            const k = count(s, i), good = posOf(s, i).length;
            const cls = ['cell', i === day && 'sel', i === today && 'today', k === 3 && 'full', k < 3 && touched[i] && 'part', good && 'has-pos'].filter(Boolean).join(' ');
            return (
              <button type="button" className={cls} key={i} aria-current={i === today ? 'date' : undefined} onClick={() => pick(i)}
                aria-label={`Day ${i + 1}, ${dayDate(s, i).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}, ${k} of 3 check-ins${good ? `, ${good} wins` : ''}${i === day ? ', selected' : ''}`}>
                <svg viewBox="0 0 44 44" aria-hidden="true">{[0, 1, 2].map((j) => <path key={j} d={arc(j)} className={times[j] ? 'on' : ''} />)}</svg><span className="num">{i + 1}</span>
              </button>
            );
          })}
        </div>
        <div className="plan">
          {WEEKS.map(([name, from, to], w) => (
            <button type="button" className={`plan-row${w === week ? ' cur' : ''}`} key={w} onClick={() => pick(from)}>
              <span className="name">Week {w + 1} · {name}</span>
              <span className="range">Days {from + 1}–{to + 1} · {Array.from({ length: to - from + 1 }, (_, d) => isFull(s, from + d)).filter(Boolean).length}/{to - from + 1}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
