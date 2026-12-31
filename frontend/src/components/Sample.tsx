import type { SampleDay } from '@shared/config';

export function Sample({ days }: { days: SampleDay[] }) {
  return <ol className="sample">{days.map((d) => (
    <li key={d.day}><h3>Day {d.day} <small>{d.title}</small></h3>
      <dl>{(['Morning', 'Afternoon', 'Night'] as const).map((s, i) => <div key={s}><dt>{s}</dt><dd>{d.lines[i]}</dd></div>)}</dl></li>
  ))}</ol>;
}
