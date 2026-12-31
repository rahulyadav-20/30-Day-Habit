import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { programs } from '@shared/config';
import { Scenery } from './Scenery';

const day = programs.selflove.sample[0];
const TIMES = [['Morning', '7:00'], ['Afternoon', '1:00'], ['Night', '10:00']] as const;

/** The opening scene: scrolling moves the sun across the sky, from morning to night. */
export function DayScene() {
  const ref = useRef<HTMLElement>(null);
  const [time, setTime] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const room = el.offsetHeight - window.innerHeight;
      const p = room > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / room)) : 0;
      el.style.setProperty('--p', p.toFixed(4));
      setTime(p < 0.34 ? 0 : p < 0.7 ? 1 : 2);
    };
    const onScroll = () => { frame ||= requestAnimationFrame(update); };
    update();
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section className="day" ref={ref} data-time={time}>
      <div className="day-view">
        <div className="sky noon" /><div className="sky night" />
        <Scenery />

        <div className="day-content wide">
          <div className="day-text">
            <p className="kicker">A personal 30-day plan</p>
            <h1>Affirmations for your <em>whole day</em>, written around your story</h1>
            <p className="lead">Tell me what you are going through. I write your plan, for morning, afternoon and night.</p>
            <div className="cta"><Link className="btn" to="/contact">Message me</Link><Link className="btn ghost" to="/programs">Explore programs</Link></div>
          </div>
          <div className="day-card" aria-live="polite">
            <p className="clock">{TIMES[time][1]}</p>
            <p className="when">{TIMES[time][0]}, day 1</p>
            <blockquote key={time}>“{day.lines[time]}”</blockquote>
            <a className="month" href="#tracker" aria-label="Day 1 of 30. Try the tracker">{Array.from({ length: 30 }, (_, i) => <i key={i} className={i === 0 ? 'on' : ''} />)}</a>
            <div className="dots" aria-hidden="true">{TIMES.map(([t], i) => <i key={t} className={i <= time ? 'on' : ''} />)}</div>
          </div>
        </div>
        <p className="hint" aria-hidden="true">Scroll: morning, afternoon, night</p>
      </div>
    </section>
  );
}
