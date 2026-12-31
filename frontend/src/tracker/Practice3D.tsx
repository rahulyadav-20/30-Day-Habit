// "Today's practice": the animated how-to at the top of each day. It can be closed.
import { lazy, Suspense, useState } from 'react';
import { HOW, SCENES, THEMES } from './content';
import { Ic, useStored } from './ui';

// The 3D library is large, so it is fetched after the lines are already on screen.
const Stage3D = lazy(() => import('./stage/Stage3D'));

export function TodaysPractice({ day, active }: { day: number; active: boolean }) {
  const [open, setOpen] = useStored('tracker-practice-open');
  const [paused, setPaused] = useState(false), [step, setStep] = useState(0), [flat, setFlat] = useState(false);
  const [scene, variant] = HOW[day][0].split(':');
  // the flat drawing is used while 3D loads, and on devices that cannot show 3D
  const drawing = <div className="how-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<svg viewBox="0 0 240 150" focusable="false">${SCENES[scene](variant)}</svg>` }} />;
  if (!open) return (
    <button type="button" className="tip-open" onClick={() => setOpen(true)}><span>Today's practice</span><b>Show</b></button>
  );
  return (
    <div className={`tip${paused ? ' paused' : ''}`}>
      <div className="how">
        <div role="img" aria-label={`Animation: ${HOW[day][1].join(', then ')}`}>
          {/* not drawn while another tab is open, to save battery */}
          {!active ? null : flat ? drawing : <Suspense fallback={drawing}><Stage3D key={day} scene={scene} variant={variant} paused={paused} onStep={setStep} onFail={() => setFlat(true)} /></Suspense>}
        </div>
        <button className="how-pause" type="button" aria-pressed={paused} aria-label={paused ? 'Play animation' : 'Pause animation'} onClick={() => setPaused(!paused)}>
          <Ic cls="pausei" d='<rect x="6" y="5" width="4.5" height="14" rx="1.5"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5"/>' />
          <Ic cls="play" d='<path d="M8 5.5v13l11-6.5z"/>' />
        </button>
        <button className="how-close" type="button" aria-label="Close the animation" onClick={() => setOpen(false)}>×</button>
        <ol className="steps" aria-label="How to do it">{HOW[day][1].map((text, k) => <li className={k === step ? 'on' : ''} key={k}><i>{k + 1}</i><span>{text}</span></li>)}</ol>
      </div>
      <p><span className="caption">Today's practice</span> {THEMES[day][1]}</p>
    </div>
  );
}
