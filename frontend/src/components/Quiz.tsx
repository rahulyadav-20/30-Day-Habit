import { useState } from 'react';
import { Link } from 'react-router';
import { programs, type ProgramSlug } from '@shared/config';
import { Icon, programIcons } from './Icon';

// Two questions lead to one program.
const QUESTIONS: { area: string; ask: string; choices: [string, ProgramSlug][] }[] = [
  { area: 'Love', ask: 'What is closest to you?', choices: [['I think about one special person', 'sp'], ['I want to meet someone new', 'attract'], ['I am getting over a breakup', 'breakup'], ['I want to feel easier about intimacy', 'intimacy']] },
  { area: 'Money and work', ask: 'What do you want most?', choices: [['To feel better with money', 'money'], ['A job or a better role', 'career']] },
  { area: 'Healing', ask: 'What is hardest now?', choices: [['A breakup', 'breakup'], ['Stress, tiredness or an old hurt', 'healing'], ['My mind does not stop', 'calm']] },
  { area: 'Myself', ask: 'What would help most?', choices: [['To believe in myself', 'selflove'], ['To feel calm', 'calm']] },
  { area: 'More than one of these', ask: 'What should your plan cover?', choices: [['Love, money and how I see myself', 'complete']] },
];

export function Quiz() {
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<number | null>(null);
  const [pick, setPick] = useState<ProgramSlug | null>(null);
  const again = () => { setArea(null); setPick(null); };

  if (!open) return <p className="quiz-open"><button type="button" className="btn" onClick={() => setOpen(true)}>Not sure? Answer 2 questions</button></p>;
  const q = area === null ? null : QUESTIONS[area];
  return (
    <section className="quiz card" aria-live="polite">
      {pick ? <>
        <p className="step">Your best fit</p>
        <h2 style={{ '--c': programs[pick].color } as React.CSSProperties}><Icon name={programIcons[pick]} /> {programs[pick].name}</h2>
        <p>{programs[pick].headline}.</p>
        <div className="choices-row"><Link className="btn" to={`/programs/${pick}`}>See this program</Link><button type="button" className="btn quiet" onClick={again}>Start again</button></div>
      </> : <>
        <p className="step">Question {q ? 2 : 1} of 2</p>
        <h2>{q ? q.ask : 'What do you want to work on?'}</h2>
        <div className="choices-row">
          {q ? q.choices.map(([label, slug]) => <button type="button" className="btn quiet" key={slug} onClick={() => setPick(slug)}>{label}</button>)
            : QUESTIONS.map((x, i) => <button type="button" className="btn quiet" key={x.area} onClick={() => setArea(i)}>{x.area}</button>)}
        </div>
        {q && <button type="button" className="link" onClick={again}>Back</button>}
      </>}
    </section>
  );
}
