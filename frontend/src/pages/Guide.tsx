// How to practise: when, what to do, what not to do, and answers about thoughts and fear.
import { Link } from 'react-router';
import { general, targeted } from '@shared/affirmations';
import { programs, programSlugs } from '@shared/config';
import { Page } from '../components/Page';
import './guide.css';

const SLOTS = [['Morning', '🌅'], ['Afternoon', '☀️'], ['Night', '🌙']];
const TIMES = [
  { when: 'After you wake up, before you check your phone.', how: ['Sit or stand up straight and take 3 slow breaths.', 'Say each morning line aloud, slowly.', 'Stay with the good feeling for one breath.'], avoid: 'Do not read them in a rush while scrolling.' },
  { when: 'Around lunch, or in a short break between 12 and 5.', how: ['Stop what you are doing for 2 minutes.', 'Say your afternoon lines, aloud or quietly.', 'Take one slow breath before you go on.'], avoid: 'Do not skip the whole day because you missed the morning.' },
  { when: 'Before you sleep, when your work is finished.', how: ['Put your phone on silent after reading.', 'Say your night lines softly.', 'Write one good thing you did today.'], avoid: 'Do not go over your mistakes or check old messages.' },
];
const DO = [
  'Practise at about the same time every day.',
  'Speak slowly, and mean one line rather than rush all of them.',
  'If a line feels hard to believe, tap ⋯ and make it softer.',
  'Tick a line only after you have said it.',
  'Take one small action. Words work best with action.',
  'If you miss a day, continue from where you are.',
];
const DONT = [
  'Do not practise while driving or using machines.',
  'Do not force a feeling. Calm and honest is enough.',
  'Do not keep checking whether it has worked.',
  'Do not use the lines to control or chase another person.',
  'Do not stop medicine or therapy because of this practice.',
  'Do not be harsh with yourself if you skip.',
];

const SELF: [string, string][] = [
  ['“I always delay.”', '“I am calm when I begin.”'],
  ['“I am not good enough.”', '“I am enough, and I am still learning.”'],
  ['“Money is always a problem.”', '“I am calm when I look at my money.”'],
  ['“I will be left again.”', '“I am worth loving, and I am on my own side.”'],
  ['Waits to feel ready.', 'Feels calm, and begins as they are.'],
];

const QUESTIONS: [string, string[]][] = [
  ['What is my old self and my new self?', [
    'Your old self is the habit of thinking and acting you have repeated for a long time. Your new self is the person you are choosing to practise being.',
    'You do not have to hate the old self. It was trying to protect you. Each day, notice it, thank it, and choose the new action.']],
  ['What should I feel while manifesting?', [
    'Aim for calm and honest. You do not need to feel excited or sure all the time.',
    'A small feeling of “this is possible for me” is enough. If you feel nothing, still read slowly. Showing up counts.']],
  ['I do not believe my lines. What do I do?', [
    'In practice, tap “Not yet” and the line becomes softer. In the list, tap ⋯ and “Make it softer”. You can also edit it in your own words. “I am learning to trust myself” can feel truer than “I fully trust myself”.']],
  ['A negative thought keeps coming. How do I handle it?', [
    '1. Name it: “This is a worry, not a fact.”',
    '2. Breathe in for 4 and out for 6, three times.',
    '3. Ask: “What is true right now?”',
    '4. Say one new line, then do one small thing.']],
  ['Will a negative thought spoil my manifestation?', [
    'No. Everyone has negative thoughts. One thought does not cancel your practice. What matters is what you return to and what you do next.']],
  ['I feel fear. What should I do?', [
    'Do not fight it. Put a hand on your heart and say, “I feel afraid, and I am safe in this moment.”',
    'Then make the step smaller until you can do it, such as two minutes or one message. Courage is doing it while afraid.']],
  ['How do I stop overthinking about the result?', [
    'Write the worry down once. Then ask what is in your control today, and do only that. Put the rest aside until tomorrow.']],
  ['Why do I feel worse on some days?', [
    'Change is not a straight line. Tiredness, news or old memories can bring the old self back. Use Quick mode, read a few lines, and rest. Start again at the next time of day.']],
  ['How will I know I am changing?', [
    'Look for small signs: you return to calm sooner, you start tasks earlier, you speak to yourself more kindly. Write them in My wins.']],
  ['When should I ask for help?', [
    'If fear or sad thoughts stop you from sleeping, eating or working, or you think of harming yourself, talk to a doctor, a counsellor or someone you trust. In India, call Tele-MANAS on 14416. Affirmations do not replace that help.']],
];

export function Guide() {
  return (
    <Page title="Guide" className="narrow guide">
      <h1>How to <em>practise</em></h1>
      <p className="lead">When to practise, what to do, and how to meet the hard moments. <Link to="/my-plan">Back to my plan</Link></p>

      <h2><span aria-hidden="true">🌱 </span>Affirmations for everyone</h2>
      <p>Start with <b>Basic</b>. When those lines feel easy to say, move to <b>Intermediate</b>.</p>
      {general.map((g) => (
        <div key={g.topic}>
          <h3>{g.topic}</h3>
          <div className="levels">
            {([['Basic', g.basic], ['Intermediate', g.intermediate]] as const).map(([level, lines]) => (
              <section className="guide-card" key={level}><h4>{level}</h4>{SLOTS.map(([time, icon], j) => (
                <div key={time}><h5><span aria-hidden="true">{icon} </span>{time}</h5><ul>{lines[j].map((t) => <li key={t}>{t}</li>)}</ul></div>
              ))}</section>
            ))}
          </div>
        </div>
      ))}

      <h2><span aria-hidden="true">🎯 </span>Lines for you</h2>
      <p>Pick what is closest to you.</p>
      <div className="guide-card for-you">{programSlugs.map((slug) => (
        <details key={slug}>
          <summary>{programs[slug].name}</summary>
          <ul>{targeted[slug].map((t, i) => <li key={t}><span aria-hidden="true">{SLOTS[i][1]} </span>{t}</li>)}</ul>
          <p><Link to={`/programs/${slug}`}>Get a full 30-day plan</Link></p>
        </details>
      ))}</div>

      <h2><span aria-hidden="true">✨ </span>My Dream</h2>
      <p>In your tracker, open <b>My Dream</b>. Write your dream and why it matters. Each week, write one wish, what may stop you, what you will do if that happens, and one small action. Add your wins, and see your report on day 30. Writing a dream does not make it sure to happen: it helps you see it, plan it and notice your progress.</p>

      <h2><span aria-hidden="true">🖼️ </span>Pictures, voice and community</h2>
      <p><b>Vision board:</b> in My Dream, add up to 6 pictures of what you want. Tap a picture to see it big and write a few words on it. Only your sign-in can open them in the app.</p>
      <p><b>Your voice:</b> on Today, record yourself reading the lines and play it back. The recording stays on your phone. Without a recording, the phone reads the lines.</p>
      <p><b>Community chat:</b> ask your doubts and talk with others without names. Messages show at once; tap one to report it. <br /><b>Dreams and wins:</b> share a dream or a win without your name, and tap “I believe in you” on other people’s posts. Every post is checked before others see it. Do not write names or private things.</p>

      <h2>When to do it</h2>
      {SLOTS.map(([name, icon], j) => (
        <section className="guide-card" key={name}>
          <h3><span aria-hidden="true">{icon}</span>{name}</h3>
          <p><b>When:</b> {TIMES[j].when}</p>
          <ol>{TIMES[j].how.map((t) => <li key={t}>{t}</li>)}</ol>
          <p className="avoid"><span aria-hidden="true">🚫</span>{TIMES[j].avoid}</p>
        </section>
      ))}

      <div className="guide-lists">
        <section className="guide-card do"><h3><span aria-hidden="true">✅</span>Do</h3><ul>{DO.map((t) => <li key={t}>{t}</li>)}</ul></section>
        <section className="guide-card dont"><h3><span aria-hidden="true">❌</span>Do not</h3><ul>{DONT.map((t) => <li key={t}>{t}</li>)}</ul></section>
      </div>

      <h2><span aria-hidden="true">🦋 </span>Old self and new self</h2>
      <div className="selves" role="table" aria-label="Old self and new self">
        <div role="row"><h3 role="columnheader">Old self</h3><h3 role="columnheader">New self</h3></div>
        {SELF.map(([old, next]) => <div role="row" key={old}><p role="cell" className="old">{old}</p><p role="cell" className="new">{next}</p></div>)}
      </div>
      <p className="note">Tonight, ask yourself: when did my old self show up today, and what did my new self do?</p>

      <h2><span aria-hidden="true">❓ </span>Feelings, negative thoughts and fear</h2>
      {QUESTIONS.map(([question, answer]) => (
        <details className="guide-card qa" key={question}>
          <summary>{question}</summary>
          {answer.map((a) => <p key={a}>{a}</p>)}
        </details>
      ))}
      <p className="note">This is a daily practice, not therapy, medical care or financial advice. It does not promise a result. If you feel unsafe or very low, talk to someone now. In India, call Tele-MANAS on <a href="tel:14416">14416</a>.</p>
    </Page>
  );
}
