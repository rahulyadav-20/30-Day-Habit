import { useState } from 'react';
import { Link } from 'react-router';
import { programGroups, programs, programSlugs } from '@shared/config';
import { Page } from '../components/Page';
import { ProgramGrid } from '../components/ProgramGrid';
import { Quiz } from '../components/Quiz';
import { useReveal } from '../components/useReveal';

export function Programs() {
  const [group, setGroup] = useState<string>('All');
  useReveal(group);
  return (
    <Page title="Programs" className="wide">
      <header className="heading"><h1>Choose what you want to <em>work on</em></h1><p>{programSlugs.length} focused 30-day plans. Each one is written for your own situation.</p></header>
      <Quiz />
      <div className="segmented center" role="group" aria-label="Filter programs">
        {['All', ...programGroups].map((g) => <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}
      </div>
      <ProgramGrid slugs={programSlugs.filter((s) => group === 'All' || programs[s].group === group)} />
      <p className="after">Still not sure? <Link to="/contact">Contact me</Link> and we will choose together.</p>
    </Page>
  );
}
