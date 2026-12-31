import { Link } from 'react-router';
import { About } from '../components/About';
import { WhatsAppMe } from '../components/WhatsApp';
import { business, formatPrice, prices, programSlugs, type ProgramSlug } from '@shared/config';
import { useLoad } from '../api';
import { DayScene } from '../components/DayScene';
import { Page } from '../components/Page';
import { PostList, type PostSummary } from '../components/PostList';
import { ProgramGrid } from '../components/ProgramGrid';
import { TrackerDemo } from '../components/TrackerDemo';
import { useReveal } from '../components/useReveal';

const featured: ProgramSlug[] = ['sp', 'money', 'breakup', 'calm'];

const steps = [
  ['💬', 'Message me', 'Tell me what is happening, what you hope for, and what is hardest.'],
  ['✍️', 'I write your plan', `A plan about your life, with every day checked. Ready within ${business.deliveryHours} hours.`],
  ['✅', 'You practise', 'I send you a user ID and password. Say your lines three times a day for 30 days.'],
] as const;

const questions = [
  ['Will this bring my person back, or bring me money?', 'I cannot promise that, and nobody honestly can. This is a daily practice for how you think, feel and act.'],
  ['How do I get my plan?', 'Message me. When your plan is ready, I send you a user ID and password.'],
  ['What is in the tracker?', 'Your lines for morning, afternoon and night, a title for each day, five closing lines, reminders, a journal and practice mode.'],
  ['Can I change a line I do not like?', 'Yes. You can edit any line in your tracker, or choose a softer version of it.'],
  ['What if I miss a day?', 'Nothing is lost. The tracker lets you continue from where you stopped.'],
] as const;

export function Home() {
  const blog = useLoad<{ posts: PostSummary[] }>('/posts');
  useReveal(blog.data);
  return (
    <Page className="home">
      <DayScene />

      <section className="wide anchor" id="how">
        <header className="heading reveal"><h2>How it works, <em>in 3 steps</em></h2></header>
        <ol className="steps">{steps.map(([icon, title, text], i) => <li key={title} className="reveal" style={{ '--d': `${i * 120}ms` } as React.CSSProperties}><span className="step-pic" aria-hidden="true">{icon}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
        <div className="offer reveal">
          <p className="cost">One-time price: <b>{formatPrice(prices.INR, 'INR')}</b> or <b>{formatPrice(prices.USD, 'USD')}</b></p>
          <WhatsAppMe />
        </div>
      </section>

      <section className="wide anchor" id="tracker">
        <header className="heading reveal"><h2>Your <em>30-day tracker</em></h2><p>Try it here. Pick a day, say your line for morning, afternoon and night, and tick it off. This preview saves nothing.</p></header>
        <div className="reveal"><TrackerDemo /></div>
      </section>

      <section className="wide anchor" id="programs">
        <header className="heading reveal"><h2>What do you want to <em>work on?</em></h2><p>{programSlugs.length} focused plans. Each one is written for your own situation.</p></header>
        <ProgramGrid slugs={featured} />
        <p className="after"><Link className="btn quiet" to="/programs">See all {programSlugs.length} programs</Link></p>
      </section>

      {!!blog.data?.posts.length && <section className="wide">
        <header className="heading reveal"><h2>From the <em>blog</em></h2><p>How manifestation works, in plain words.</p></header>
        <PostList posts={blog.data.posts.slice(0, 2)} />
        <p className="after"><Link className="btn quiet" to="/blog">Read all articles</Link></p>
      </section>}

      <About />

      <section className="wide faq">
        <header className="heading reveal"><h2>Good to <em>know</em></h2></header>
        <div className="card reveal">{questions.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>

      <section className="wide">
        <div className="band reveal"><h2>Tomorrow morning can start <em>differently</em></h2><p>Tell me what you want to work on, and I will take it from there.</p><Link className="btn" to="/contact">Message me</Link></div>
      </section>
    </Page>
  );
}
