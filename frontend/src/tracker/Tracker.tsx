// The tracker screen: five tabs — Today, My 30 days, My Dream, Journal and Community — and Settings at the top.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { Calendar } from './Calendar';
import { Check } from './Check';
import { Dream, DreamToday } from './Dream';
import { MILES, REFRESH, SLOTS, THEMES, WEEKS, weekOf } from './content';
import { Lines } from './Lines';
import {
  autoCheckIn, count, dayDate, defaultText, editKey, isFull, lineNumbers, nowIdx, posOf, posTotal, resumeDay, todayIndex,
} from './model';
import { Positive } from './Positive';
import { Story } from './Story';
import { TodaysPractice } from './Practice3D';
import { Voice } from './Voice';
import { Community } from './Community';
import { Practice } from './Practice';
import { Print } from './Print';
import { Settings } from './Settings';
import { Sheet, type SheetKind } from './Sheet';
import { DAYS, clamp, createStore, dateStr, fresh, type Plan, type State } from './state';
import { Ic, buzz, longDate, reduceMotion, speak, PLAY, stopSpeech, useStored } from './ui';

const TABS = [['today', '🏠', 'Today'], ['month', '📅', 'My 30 days'], ['dream', '✨', 'My Dream'], ['journal', '📔', 'Journal'], ['community', '🤝', 'Community']] as const;
type Tab = (typeof TABS)[number][0] | 'settings'; // Settings is the gear at the top

type Toast = { msg: string; label?: string; run?: () => void; show: boolean };

export function Tracker({ plan }: { plan: Plan }) {
  const [store] = useState(() => createStore(plan));
  useSyncExternalStore(store.subscribe, () => store.version);
  const s = store.state, today = todayIndex(s);

  const [day, setDay] = useState(() => clamp(todayIndex(store.state)));
  const [tab, setTab] = useState<Tab>('today');
  const [time, setTime] = useState(nowIdx);
  const [wholeDay, setWholeDay] = useStored('tracker-whole-day');
  const [editing, setEditing] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [practice, setPractice] = useState<number | null>(null);
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [missDismissed, setMissDismissed] = useState(false);
  const [toastState, setToast] = useState<Toast>({ msg: '', show: false });
  const [confetti, setConfetti] = useState(0);
  const toastTimer = useRef<number>(undefined);
  store.hold = editing || practice !== null;

  const toast = (msg: string, label?: string, run?: () => void) => {
    setToast({ msg, label, run, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast((t) => ({ ...t, show: false })), label ? 7000 : 2800);
  };

  useEffect(() => { store.onSignedOut = () => toast('You are signed out. Changes are kept on this device.', 'Sign in', () => location.assign('/login')); return store.start(); }, [store]);

  // Appearance, text size and the time of day being shown are set on the whole page
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const theme = s.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : s.theme;
      document.documentElement.setAttribute('data-theme', theme);
      document.documentElement.setAttribute('data-size', String(s.size));
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
    };
    apply();
    dark.addEventListener('change', apply);
    return () => dark.removeEventListener('change', apply);
  }, [s.theme, s.size]);
  useEffect(() => { document.documentElement.setAttribute('data-time', wholeDay ? 'all' : String(time)); }, [wholeDay, time]);

  // Leaving edit mode drops changes that are empty or the same as the original
  function finishEdit() {
    if (!editing) return;
    setEditing(false);
    store.update((n) => {
      for (const c of plan.topics.map((t) => t.key)) for (let j = 0; j < 3; j++) for (const k of lineNumbers(n)) {
        const key = editKey(day, c, j, k), v = n.edits[key];
        if (typeof v === 'string' && (!v.trim() || v === defaultText(plan, n, day, c, j, k))) delete n.edits[key];
      }
    });
  }
  const quiet = () => { stopSpeech(); setSpeaking(false); };
  function pick(i: number, scroll = true) {
    finishEdit(); quiet(); setOpenKey(null);
    setDay(clamp(i));
    if (scroll) window.scrollTo({ top: 0 });
  }
  function openTab(t: Tab) { finishEdit(); quiet(); setOpenKey(null); setTab(t); window.scrollTo({ top: 0 }); }
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (practice !== null || sheet || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === 'ArrowLeft') pick(day - 1, false); else if (e.key === 'ArrowRight') pick(day + 1, false);
    };
    document.addEventListener('keydown', keys);
    return () => document.removeEventListener('keydown', keys);
  });

  // ---- milestones: days 7, 14, 21 and 30
  const booted = useRef(false);
  const burst = () => { if (!reduceMotion()) setConfetti((n) => n + 1); };
  useEffect(() => { if (!confetti) return; const t = setTimeout(() => setConfetti(0), 2800); return () => clearTimeout(t); }, [confetti]);
  useEffect(() => {
    for (const i of Object.keys(MILES).map(Number)) {
      if (!isFull(s, i) || s.cele[i]) continue;
      // days already complete when the page opens are only noted, not celebrated
      if (!booted.current) { s.cele[i] = true; continue; }
      store.update((n) => { n.cele[i] = true; });
      burst(); buzz([12, 40, 12]); toast(`${MILES[i][0]} complete`);
      if (i === DAYS - 1 && !s.sumShown) { store.update((n) => { n.sumShown = true; }); setTimeout(() => setSheet((v) => v ?? 'summary'), 1400); }
    }
    booted.current = true;
  });

  const toggle = (map: 'fav' | 'soft', k: string) => store.update((n) => { if (n[map][k]) delete n[map][k]; else n[map][k] = true; });
  const actions = {
    toggleTick: (k: string) => {
      if (editing) return;
      const on = !s.ticks[k];
      store.update((n) => { if (!on) delete n.ticks[k]; else { n.ticks[k] = true; autoCheckIn(plan, n, day, Number(k.split(':')[2])); } });
      buzz(on ? 8 : 4);
    },
    toggleFav: (k: string) => { toggle('fav', k); buzz(6); },
    toggleSoft: (k: string) => toggle('soft', k),
    toggleSaid: (j: number) => { store.update((n) => { n.days[day][j] = !n.days[day][j]; }); buzz(8); },
    practise: (j: number) => { finishEdit(); quiet(); setPractice(j); },
    edit: (k: string, text: string) => store.update((n) => { n.edits[k] = text; }),
    open: setOpenKey,
  };

  function listen() {
    if (speaking) return quiet();
    stopSpeech();
    speak([...document.querySelectorAll<HTMLElement>('#affs li p, #affs li textarea')].filter((el) => el.offsetParent).map((el) => (el as HTMLTextAreaElement).value ?? el.textContent ?? ''), () => setSpeaking(false));
    setSpeaking(true);
  }
  function startDate(value: string) { store.update((n) => { n.start = value; }); setMissDismissed(false); pick(todayIndex(store.state), false); }
  function shiftPlan() {
    const r = resumeDay(s), d = new Date();
    d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - r);
    store.update((n) => { n.start = dateStr(d); });
    pick(todayIndex(store.state));
    toast(`Plan shifted. Today is Day ${r + 1}.`);
  }
  const clear = (n: State) => { const f = fresh(plan); n.days = f.days; n.start = f.start; n.ticks = {}; n.reflect = {}; n.cele = {}; n.check = {}; n.sumShown = false; n.dream = f.dream; n.future = {}; n.weeks = {}; n.close = {}; n.mood = {}; };
  function reset() { finishEdit(); store.update((n) => { clear(n); n.round = 1; n.rounds = []; }); setMissDismissed(false); pick(0, false); }
  function nextRound() {
    store.update((n) => {
      let sessions = 0, full = 0;
      for (let i = 0; i < DAYS; i++) { sessions += count(n, i); if (isFull(n, i)) full++; }
      n.rounds = [...n.rounds, { round: n.round, start: n.start, days: full, checkins: sessions, lines: Object.keys(n.ticks).length, pos: Object.values(n.pos).reduce((a, l) => a + l.length, 0) }].slice(-20);
      n.round++;
      clear(n);
    });
    setSheet(null); setMissDismissed(false); pick(0);
    toast(`Round ${store.state.round} started. Day 1 is today.`);
  }
  function print() { flushSync(finishEdit); window.print(); }

  // ---- "welcome back" after a break, and "next up" for today
  const resume = resumeDay(s), away = !missDismissed && today >= 1 && day === clamp(today) && resume < DAYS && today > resume;
  const good = posOf(s, day).length;
  const mile = MILES[day], week = weekOf(day), done = count(s, day);
  const hasEdits = Object.keys(s.edits).some((k) => k.startsWith(`d${day}:`));
  const grouped = s.same ? 'topic' : s.view, said = s.days[day][time];

  return (
    <>
      <div className="shell">
        <nav className="nav">
          <FullScreen />
          <span className="nav-title">30-Day Affirmation Guide</span>
          <span className="nav-right">
            <button className="nav-btn" type="button" style={{ visibility: day === clamp(today) ? 'hidden' : 'visible' }} onClick={() => { openTab('today'); pick(today); }}>Today</button>
            <button className="nav-btn gear" type="button" data-tab="settings" aria-label="Settings" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => openTab(tab === 'settings' ? 'today' : 'settings')}><Ic d="⚙️" /></button>
          </span>
        </nav>

        <main className="body">
          <section className="main-in" data-panel="today" hidden={tab !== 'today'}>
            <div className="day-bar">
              <button type="button" className="day-step" aria-label="Previous day" disabled={day === 0} onClick={() => pick(day - 1)}>‹</button>
              <div>
                <h2 className="day-title">{plan.topics.length > 1 ? plan.topics.map((t) => t.name).join(' · ') : plan.topics[0].titles[day]}</h2>
                <p className="day-meta">Day {day + 1} of {DAYS} · {day === today ? 'Today' : longDate(dayDate(s, day))} · Week {week + 1}, {WEEKS[week][0]}{s.round > 1 && ` · Round ${s.round}`}</p>
              </div>
              <button type="button" className="day-step" aria-label="Next day" disabled={day === DAYS - 1} onClick={() => pick(day + 1)}>›</button>
            </div>

            {away && (
              <div className="miss">
                <div className="nx-ic"><Ic d={REFRESH} /></div>
                <div className="nx-t"><b>Welcome back</b><span>{resume === 0 ? `Your plan started ${today} ${today === 1 ? 'day' : 'days'} ago. Begin at Day 1 today.` : `You were away for ${today - resume} ${today - resume === 1 ? 'day' : 'days'}. That is okay. Pick up at Day ${resume + 1}.`}</span></div>
                <div className="nx-b">
                  <button type="button" className="nx-btn primary" onClick={shiftPlan}>Make today Day {resume + 1}</button>
                  <button type="button" className="nx-btn" onClick={() => pick(resume)}>Go to Day {resume + 1}</button>
                  <button type="button" className="nx-btn" onClick={() => setMissDismissed(true)}>Not now</button>
                </div>
              </div>
            )}

            <div className="time-tabs" id="timeTabs" role="group" aria-label="Time of day">
              {SLOTS.map((slot, t) => (
                <button type="button" key={t} data-time={t} aria-pressed={time === t} aria-label={`${slot.label}${s.days[day][t] ? ', done' : ''}`} onClick={() => setTime(t)}>
                  <Ic d={slot.svg} />{slot.label}{s.days[day][t] && <span className="tt-done" aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>

            <Lines store={store} day={day} editing={editing} openKey={openKey} {...actions} />

            <Voice planId={plan.id} day={day} time={time} active={tab === 'today' && practice === null} speaking={speaking} listen={listen} quiet={quiet} />

            {time !== 1 && (
              <section className="final" aria-label="Daily final affirmation">
                <h3>Daily final affirmation</h3>
                <p>Say these every morning and night.</p>
                {plan.topics.map((t) => <div key={t.key}>{plan.topics.length > 1 && <h4 style={{ color: t.color }}>{t.name}</h4>}<ul>{t.final.map((l) => <li key={l}>{l}</li>)}</ul></div>)}
              </section>
            )}

            <div className="controls">
              <div className="ctl-links">
                <button className="link" id="editBtn" type="button" onClick={() => (editing ? finishEdit() : setEditing(true))}>{editing ? 'Done' : 'Edit'}</button>
                {hasEdits && <button className="link" type="button" onClick={() => { setEditing(false); store.update((n) => { for (const k of Object.keys(n.edits)) if (k.startsWith(`d${day}:`)) delete n.edits[k]; }); }}>Restore day</button>}
              </div>
              {grouped === 'topic' && !editing && (
                <button type="button" className="said" aria-pressed={said} onClick={() => actions.toggleSaid(time)}><Ic /><span>{said ? `${SLOTS[time].label} said` : `Mark ${SLOTS[time].label.toLowerCase()} as said`}</span></button>
              )}
            </div>

            {done === 3 && <p className="all-done">All three done. Lovely. <button type="button" className="link" onClick={() => openTab('journal')}>{good ? 'Add another win' : 'Add a win'}</button></p>}

            <DreamToday store={store} day={day} open={() => openTab('dream')} />

            <TodaysPractice day={day} active={tab === 'today'} />

            <Check store={store} day={day} />

            {mile && (
              <section className={`miles${done === 3 ? ' done' : ''}`} aria-label="Milestone">
                <div className="mi-top"><span className="mi-star"><Ic d='<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' /></span>
                  <div><b>{mile[0]}</b><span>{done === 3 ? 'All three check-ins done. Well done.' : 'Finish all three check-ins to celebrate.'}</span></div></div>
                <label className="mi-q" htmlFor="miText">{mile[1]}</label>
                <textarea id="miText" rows={3} maxLength={400} placeholder="Write a few words. This is just for you." value={s.reflect[day] ?? ''}
                  onChange={(e) => { const v = e.target.value; store.update((n) => { if (v.trim()) n.reflect[day] = v; else delete n.reflect[day]; }); }} />
                <div className="mi-actions">
                  {done === 3 && <button type="button" className="nx-btn primary" onClick={() => { burst(); buzz([12, 40, 12]); }}>Celebrate</button>}
                  {day === DAYS - 1 && <button type="button" className="nx-btn" onClick={() => setSheet('summary')}>See my summary</button>}
                </div>
              </section>
            )}

            <button type="button" className="start" onClick={() => actions.practise(time)}><Ic d={PLAY} />Start {SLOTS[time].label.toLowerCase()}</button>
          </section>

          <section data-panel="month" hidden={tab !== 'month'}>
            <Calendar s={s} day={day} pick={(i) => { openTab('today'); pick(i); }} />
          </section>

          <section data-panel="dream" hidden={tab !== 'dream'}>
            <p className="panel-day">Day {day + 1} · {longDate(dayDate(s, day))}</p>
            <Dream store={store} day={day} active={tab === 'dream'} report={() => setSheet('report')} />
          </section>

          <section data-panel="journal" hidden={tab !== 'journal'}>
            <p className="panel-day">Day {day + 1} · {longDate(dayDate(s, day))}</p>
            <Positive kind="thanks" store={store} day={day} toast={toast} />
            <Positive kind="pos" store={store} day={day} toast={toast} />
            <Positive kind="think" store={store} day={day} toast={toast} />
            <Story store={store} day={day} all={() => setSheet('stories')} />
            <div className="group journey">
              <button className="row go" type="button" onClick={() => setSheet('summary')}><span><Ic d="📊" />Summary</span></button>
              <button className="row go" type="button" onClick={() => setSheet('favs')}><span><Ic d="❤️" />Favourite lines</span><span className="val">{Object.keys(s.fav).length}</span></button>
              <button className="row go" type="button" onClick={() => setSheet('journal')}><span><Ic d="🏆" />My wins</span><span className="val">{posTotal(s)}</span></button>
              <button className="row go" type="button" onClick={() => setSheet('thanks')}><span><Ic d="🙏" />My gratitude</span><span className="val">{Object.values(s.thanks).flat().length}</span></button>
              <button className="row go" type="button" onClick={() => setSheet('think')}><span><Ic d="🌱" />My positive thoughts</span><span className="val">{Object.values(s.think).flat().length}</span></button>
              <button className="row go" type="button" onClick={() => setSheet('stories')}><span><Ic d="📜" />My stories</span><span className="val">{Object.keys(s.script).length}</span></button>
            </div>
          </section>

          <section data-panel="community" hidden={tab !== 'community'}>
            <Community planId={plan.id} active={tab === 'community'} dream={s.dream.what} />
          </section>

          <section data-panel="settings" hidden={tab !== 'settings'}>
            <Settings store={store} finishEdit={finishEdit} print={print} toast={toast} onStartDate={startDate} reset={reset} wholeDay={wholeDay} setWholeDay={setWholeDay}
              afterImport={() => { setEditing(false); setDay(clamp(todayIndex(store.state))); }} />
          </section>
        </main>

        <nav className="tabbar" aria-label="Sections">
          {TABS.map(([key, icon, label]) => <button type="button" key={key} data-tab={key} aria-current={tab === key ? 'page' : undefined} onClick={() => openTab(key)}><Ic d={icon} />{label}</button>)}
        </nav>
      </div>

      {practice !== null && <Practice store={store} day={day} startAt={practice} close={() => setPractice(null)} />}
      {sheet && <Sheet store={store} kind={sheet} close={() => setSheet(null)} nextRound={nextRound} />}
      <div className={`toast${toastState.show ? ' show' : ''}`} role="status" aria-live="polite">
        <span>{toastState.msg}</span>
        {toastState.label && <button type="button" onClick={() => { setToast((t) => ({ ...t, show: false })); toastState.run?.(); }}>{toastState.label}</button>}
      </div>
      <div className="confetti" aria-hidden="true">{!!confetti && <Confetti key={confetti} />}</div>
      <Print store={store} day={day} report={sheet === 'report'} />
    </>
  );
}

const COLORS = ['#007aff', '#34c759', '#ff9f0a', '#af52de', '#ff3b30', '#5ac8fa'];
function Confetti() {
  const [bits] = useState(() => Array.from({ length: 34 }, (_, n) => ({
    left: `${(Math.random() * 100).toFixed(1)}%`, background: COLORS[n % COLORS.length], animationDelay: `${(Math.random() * 0.5).toFixed(2)}s`,
    '--dx': `${Math.round(Math.random() * 180 - 90)}px`, '--rot': `${Math.round(Math.random() * 720)}deg`,
  })));
  return <>{bits.map((style, n) => <i key={n} style={style as React.CSSProperties} />)}</>;
}

type FsDoc = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
function FullScreen() {
  const doc = document as FsDoc, root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  const [full, setFull] = useState(false);
  useEffect(() => { const seen = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', seen); return () => document.removeEventListener('fullscreenchange', seen); }, []);
  const can = doc.fullscreenEnabled || doc.webkitFullscreenEnabled;
  return (
    <button className={`nav-btn left${can ? '' : ' off'}`} type="button" aria-label={full ? 'Exit full screen' : 'Full screen'} onClick={() => {
      if (document.fullscreenElement || doc.webkitFullscreenElement) void (document.exitFullscreen ?? doc.webkitExitFullscreen)?.call(document);
      else void (root.requestFullscreen ?? root.webkitRequestFullscreen)?.call(root);
    }}><Ic d='<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>' /></button>
  );
}
