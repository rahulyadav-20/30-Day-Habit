// Every ready-made line, program by program, so the owner can read them.
import { useState } from 'react';
import { programs, type ProgramSlug } from '@shared/config';
import { useLoad } from '../api';
import { Loading, Page } from '../components/Page';

type Ready = { slug: ProgramSlug; parts: { name?: string; titles: string[]; final: string[] }[]; days: string[][][] };
const TIMES = ['Morning', 'Afternoon', 'Night'];

export function Affirmations() {
  const { data, error } = useLoad<{ plans: Ready[] }>('/admin/lines');
  const [slug, setSlug] = useState<ProgramSlug>('complete');
  if (!data) return <Loading error={error} />;
  const p = data.plans.find((x) => x.slug === slug) ?? data.plans[0];
  return (
    <Page title="Affirmations">
      <h1>Affirmations</h1>
      <p className="sub">{data.plans.length} programs, 30 days each. Each part has 9 lines a day.</p>
      <div className="actions"><label>Program <select name="program" value={p.slug} onChange={(e) => setSlug(e.target.value as ProgramSlug)}>{data.plans.map((x) => <option key={x.slug} value={x.slug}>{programs[x.slug].name}</option>)}</select></label></div>
      {p.parts.map((part, n) => (
        <div key={`${p.slug}-${n}`}>
          {part.name && <h2>{part.name}</h2>}
          <section className="card line-list-final"><h2>Daily final affirmation</h2><ol>{part.final.map((l) => <li key={l}>{l}</li>)}</ol></section>
          {p.days.map((day, d) => (
            <section className="card" key={d}>
              <h2>Day {d + 1} <small>{part.titles[d]}</small></h2>
              <div className="line-list">{TIMES.map((time, j) => <div key={time}><h3>{time}</h3><ol>{day[j].slice(n * 3, n * 3 + 3).map((l) => <li key={l}>{l}</li>)}</ol></div>)}</div>
            </section>
          ))}
        </div>
      ))}
    </Page>
  );
}
