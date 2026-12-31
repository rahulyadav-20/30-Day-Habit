import { useParams } from 'react-router';
import { targeted } from '@shared/affirmations';
import { business, formatPrice, isProgram, prices, programs } from '@shared/config';
import { Icon, programIcons } from '../components/Icon';
import { Page } from '../components/Page';
import { Sample } from '../components/Sample';
import { EnquiryForm } from '../enquiry/EnquiryForm';
import { NotFound } from './Contact';


export function Program() {
  const { slug = '' } = useParams();
  if (!isProgram(slug)) return <NotFound />;
  const p = programs[slug];
  const buy = <><a className="btn" href="#start">Start my plan</a><p className="price">{formatPrice(prices.INR, 'INR')} or {formatPrice(prices.USD, 'USD')}. Ready within {business.deliveryHours} hours.</p></>;
  return (
    <Page title={p.name} className="wide" style={{ '--c': p.color } as React.CSSProperties}>
      <section className="intro">
        <span className="tile large"><Icon name={programIcons[slug]} /></span><p className="tag">{p.name}</p><h1>{p.headline}</h1><p className="lead">{p.intro}</p>{buy}
      </section>
      <section className="two">
        <div className="card"><h2>This is for you if</h2><ul className="checks">{p.forYou.map((t) => <li key={t}>{t}</li>)}</ul></div>
        <div className="card"><h2>What you get</h2><ul className="checks">
          <li>Personal lines from your story, mixed with simple lines for your topic</li>
          <li>A private tracker with reminders, a journal and a full-screen practice mode</li>
          <li>A My Dream page with a weekly plan, your wins and a 30-day report</li>
          <li>A vision board, your own voice reading your lines, and a manifestation community</li>
        </ul></div>
      </section>
      <section className="try"><h2>3 lines to try today</h2><ul>{targeted[slug].map((t, i) => <li className="card" key={t}><small>{['🌅 Morning', '☀️ Afternoon', '🌙 Night'][i]}</small>{t}</li>)}</ul></section>
      <section><h2>Sample days</h2><Sample days={p.sample} /></section>
      <section className="start" id="start"><EnquiryForm key={slug} slug={slug} /></section>
      <section className="closing"><p><b>Good to know.</b> {p.notThis}</p>{buy}</section>
    </Page>
  );
}
