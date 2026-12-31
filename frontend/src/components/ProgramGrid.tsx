import { Link } from 'react-router';
import { programs, type ProgramSlug } from '@shared/config';
import { Icon, programIcons } from './Icon';

export function ProgramGrid({ slugs }: { slugs: readonly ProgramSlug[] }) {
  return (
    <ul className="programs">{slugs.map((s, i) => { const p = programs[s]; return (
      <li key={s} className="reveal" style={{ '--c': p.color, '--d': `${(i % 4) * 70}ms` } as React.CSSProperties}><Link to={`/programs/${s}`}>
        <span className="art" aria-hidden="true"><Icon name={programIcons[s]} /></span>
        <small>{p.group}</small><h3>{p.name}</h3><p>{p.headline}.</p>
        <span className="more">View program<Icon name="arrow" /></span>
      </Link></li>); })}</ul>
  );
}
