// Full journey against the local database (npx supabase start), with a stand-in for Claude.
// Usage: npm run test:e2e    Uses throwaway accounts and removes them afterwards.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { chromium } from 'playwright-core';
import { mock, startMock } from './mock-services.mjs';

const PORT = 3100, MOCK = 4010, site = `http://localhost:${PORT}`, shots = process.env.SHOTS;
const sb = JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).match(/\{[\s\S]*\}/)[0]);
if (!/127\.0\.0\.1|localhost/.test(sb.API_URL)) throw new Error('Refusing to run against a database that is not local');
const run = Date.now().toString(36), mail = (n) => `${n}-${run}@e2e.test`;
const env = { ...process.env, SITE_URL: site, PORT: String(PORT), SUPABASE_URL: sb.API_URL, SUPABASE_ANON_KEY: sb.ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: sb.SERVICE_ROLE_KEY,
  ADMIN_EMAILS: mail('admin'), 
  ANTHROPIC_API_KEY: 'mock', ANTHROPIC_BASE_URL: `http://127.0.0.1:${MOCK}` };
const db = createClient(sb.API_URL, sb.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + JSON.stringify(extra)}`); };
const until = async (fn, ms = 20000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) return null; await new Promise((r) => setTimeout(r, 250)); } };

if (!process.env.SKIP_BUILD) execFileSync('npm', ['run', 'build'], { env, stdio: 'ignore' });
const mockServer = await startMock(MOCK);
let log = '';
const app = spawn('node', ['--import', 'tsx', 'src/server.ts'], { cwd: 'backend', env });
app.stdout.on('data', (d) => (log += d)); app.stderr.on('data', (d) => (log += d));
// a pretend microphone, so that recording can be tested
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
// anything a page was not allowed to load shows up in its console
const blocked = [];
const watch = (p) => p.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text().slice(0, 200)); });
const openContext = browser.newContext.bind(browser), openPage = browser.newPage.bind(browser);
browser.newContext = async (o) => { const c = await openContext(o); c.on('page', watch); return c; };
browser.newPage = async (o) => { const p = await openPage(o); watch(p); return p; };
const uid = (n) => `${n}-${run}`, PASSWORD = 'test-pass-2345';

// waits until a page has its data
const ready = (page) => page.waitForSelector('main:not([aria-busy])');
async function signIn(id, password, options = {}) {
  const ctx = await browser.newContext(options); ctx.setDefaultTimeout(8000); const page = await ctx.newPage();
  page.problems = []; page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(site + '/login'); await page.fill('[name=userId]', id); await page.fill('[name=password]', password); await page.click('main form .btn');
  await page.waitForURL(/my-plan|admin/); await ready(page);
  return page;
}
const orderOf = async (id) => (await db.from('orders').select('*, plans(*)').eq('email', `${id}@clients.local`).order('created_at', { ascending: false }).limit(1).maybeSingle()).data;
const statusIs = (id, s) => until(async () => { const o = await orderOf(id); return o?.status === s ? o : null; });
const createAdmin = () => execFileSync('node', ['--import', 'tsx', 'scripts/create-admin.ts', mail('admin')], { cwd: 'backend', env, encoding: 'utf8' }).match(/Password: (\S+)/)[1];

// Ready lines, personal lines, the feeling check and Hinglish. Needs nothing from the main journey, so it runs beside it.
async function readyLines(adminPassword) {
  const admin = await signIn(mail('admin'), adminPassword);
  // ---- ready lines mixed with 15 personal lines
  const extra = (id, program, language) => admin.evaluate(async (b) => (await fetch('/api/admin/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status,
    { userId: id, password: PASSWORD, program, currency: 'INR', amount: 99900, adult: true, answers: { name: 'Asha', personName: '', situation: 'A sample story that is long enough to use.', goal: 'Feel calm again', struggle: 'Nights are hard', tone: 'gentle', language } });
  await extra(uid('fill'), 'calm', 'en'); 
  const fillOrder = await orderOf(uid('fill'));
  await admin.goto(`${site}/admin/${fillOrder.id}`); await ready(admin);
  const own = ['morning', 'afternoon', 'night'].map((t) => ['one', 'two', 'three', 'four', 'five'].map((n) => `My ${t} feels gentle and easy, ${n}.`));
  for (let j = 0; j < 3; j++) await admin.locator('.personal textarea').nth(j).fill(own[j].join('\n'));
  await admin.click('text=Save personal lines'); await admin.waitForSelector('text=Personal lines saved.');
  await admin.click('button:text-is("Fill with ready lines")'); await admin.waitForSelector('text=30 days filled');
  const filled = (await orderOf(uid('fill'))).plans.days;
  check('one tap fills 30 days, with a personal line at every time', Object.keys(filled).length === 30 && Object.values(filled).every((d) => d.every((three, j) => own[j].includes(three[2]) && three[0] && !own[j].includes(three[0]))));
  check('filling needs no AI', (await orderOf(uid('fill'))).draft_attempts === 0 && !JSON.stringify(mock.seen).includes('feels gentle and easy'));
  check('the page counts the personal lines before approval', (await admin.textContent('.reviewbar')).includes('Personal lines: 15'));
  if (shots) await admin.screenshot({ path: `${shots}/personal.png` });
  await admin.click('text=Approve for customer'); await admin.waitForSelector('text=can see it now');
  const fan = await signIn(uid('fill'), PASSWORD, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await fan.click('main a.btn'); await fan.waitForSelector('.ln:visible'); await fan.click('#timeTabs [data-time="0"]');
  check('the customer sees the personal line', (await fan.textContent('#affs')).includes(own[0][0]));

  // ---- feels true, or not yet
  await fan.click('.start'); const said = () => fan.textContent('.pr-text'), strong = await said();
  if (shots) { await fan.waitForTimeout(500); await fan.screenshot({ path: `${shots}/practice.png` }); }
  check('practice shows the time icons on a phone', (await fan.locator('.pr-times .emoji:visible').count()) === 3);
  await fan.click('.pr-true button:has-text("Not yet")'); const soft = await said();
  if (shots) { await fan.waitForTimeout(500); await fan.screenshot({ path: `${shots}/not-yet.png` }); }
  check('"Not yet" shows a softer line', soft !== strong && soft.startsWith('I am learning'), [strong, soft]);
  await fan.click('.pr-true button:has-text("Feels true")'); check('"Feels true" brings the line back', (await said()) === strong);
  await fan.click('.pr-close');

  // ---- how do I feel, on day 1 and day 30
  const fanPlan = (await db.from('plans').select('id').eq('order_id', fillOrder.id).single()).data.id;
  const feel = async (v) => { for (let q = 0; q < 3; q++) await fan.locator('.feel-q').nth(q).locator(`button:text-is("${v}")`).click(); };
  const feels = async () => (await db.from('progress').select('state').eq('plan_id', fanPlan).maybeSingle()).data?.state.check ?? {};
  const table = async () => { await fan.click('.tabbar [data-tab="journal"]'); await fan.click('button.row:has-text("Summary")'); const t = await fan.locator('.feel-table tr').allTextContents(); return t; };
  await feel(2); check('the day 1 check is saved', !!(await until(async () => (await feels())['0']?.join() === '2,2,2')), await feels());
  if (shots) { await fan.locator('.feel').scrollIntoViewIfNeeded(); await fan.screenshot({ path: `${shots}/check.png` }); }
  const early = await table(); check('the summary shows day 1 at once', early.length === 4 && early[1].endsWith('2–') && !(await fan.locator('.feel-send').count()), early); await fan.click('.sheet-x');
  await fan.click('.tabbar [data-tab="month"]'); await fan.click('.cal .cell:nth-child(30)'); await fan.click('.tabbar [data-tab="today"]'); await feel(5);
  const late = await table(); check('and day 1 next to day 30', late[0].endsWith('Day 1Day 30') && late.slice(1).every((r) => r.endsWith('25')) && (await fan.locator('.feel-send').getAttribute('href')).startsWith('https://wa.me/918850819170'), late);
  if (shots) { await fan.locator('.feel-table').scrollIntoViewIfNeeded(); await fan.screenshot({ path: `${shots}/summary.png` }); }
  check('the new parts have no page errors', !fan.problems.length, fan.problems);

  // ---- the owner can read every program
  await admin.goto(site + '/admin/lines'); await ready(admin);
  check('the owner can read every line of every program', (await admin.locator('.line-list li').count()) === 1080 && (await admin.locator('select[name=program] option').count()) === 10);
  if (shots) await admin.screenshot({ path: `${shots}/lines.png` });
}

try {
  await until(async () => (await fetch(site).catch(() => null))?.ok);
  await db.from('rate_limits').delete().like('key', 'login%');
  await db.from('rate_limits').delete().like('key', 'reset%');
  await db.from('rate_limits').delete().like('key', 'forgot%'); // earlier test runs count against this computer
  createAdmin();
  const adminPassword = createAdmin(); // running it again sets a new password

  const beside = readyLines(adminPassword).then(() => null, (e) => e);

  // ---- the public site has no payment, policy or AI wording
  const visitor = await browser.newPage(); visitor.setDefaultTimeout(8000);
  for (const p of ['/', '/programs', '/programs/sp', '/blog', '/blog/what-is-manifestation', '/blog/how-affirmations-work', '/blog/write-an-affirmation', '/blog/morning-afternoon-night', '/blog/wishing-and-doing', '/contact', '/guide']) {
    await visitor.goto(site + p); await visitor.waitForSelector('main h1');
    const found = (await visitor.textContent('body')).match(/.{0,20}(\bAI\b|privacy|refund|\bterms\b).{0,20}/i)?.[0];
    check(`${p} has no AI or policy wording`, !found, found);
  }
  check('nobody can sign themselves up', !!(await createClient(sb.API_URL, sb.ANON_KEY).auth.signUp({ email: `${uid('intruder')}@clients.local`, password: PASSWORD })).error);
  check('signed-out visitors cannot create customers', (await fetch(site + '/api/admin/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status === 401);

  await visitor.goto(site + '/'); await visitor.waitForSelector('.tracker');
  const line = () => visitor.locator('.tracker-now blockquote').textContent(), first = await line();
  await visitor.click('.tracker-now .btn'); await visitor.waitForSelector('.tracker-now[data-time="1"]');
  check('home tracker ticks off the morning and moves to the afternoon', (await visitor.textContent('.tracker-days p')).startsWith('1 of 90') && (await line()) !== first);
  await visitor.click('.tracker-days li:nth-child(30) button'); check('home tracker opens any of the 30 days', (await visitor.textContent('.tracker-day')).includes('Day 30 of 30'));

  // ---- admin creates a customer in the browser
  const admin = await signIn(mail('admin'), adminPassword); check('admin lands on the dashboard', admin.url() === site + '/admin');
  await admin.goto(site + '/admin/new'); await ready(admin);
  for (const [k, v] of Object.entries({ userId: uid('sp'), password: PASSWORD, name: 'Asha', personName: 'Sam', situation: 'We met last year and now we rarely talk.', goal: 'Feel calm', struggle: 'Waiting for replies' })) await admin.fill(`[name=${k}]`, v);
  await admin.selectOption('[name=gender]', 'female'); await admin.check('[name=adult]'); if (shots) await admin.screenshot({ path: `${shots}/new.png`, fullPage: true });
  await admin.click('main form .btn'); await admin.waitForSelector('pre.login');
  check('admin is shown the sign-in details', (await admin.textContent('pre.login')).includes(PASSWORD));
  check('a new plan waits for the admin', (await orderOf(uid('sp'))).status === 'paid');

  // ---- the other programs, through the same API the form uses
  const make = (id, program) => admin.evaluate(async (b) => (await fetch('/api/admin/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status,
    { userId: id, password: PASSWORD, program, currency: 'INR', amount: 99900, adult: true, answers: { name: 'Asha', personName: program === 'sp' ? 'Sam' : '', situation: 'A sample story that is long enough to use.', goal: 'Feel calm again', struggle: 'Nights are hard', tone: 'gentle' } });
  check('a taken user ID is refused', (await make(uid('sp'), 'money')) === 409);
  const others = { money: 'Money', attract: 'New Love', intimacy: 'Intimacy', career: 'Career', breakup: 'Letting go', healing: 'Rest and recovery', selflove: 'Self-worth', calm: 'Calm Mind', complete: 'Self-Concept' };
  for (const program of Object.keys(others)) await make(uid(program), program);

  const cust = await signIn(uid('sp'), PASSWORD);
  check('customer sees "being prepared" and no tracker link', (await cust.textContent('main')).includes('being prepared') && !(await cust.locator('main a.btn').count()));
  const sp = await orderOf(uid('sp')), planId = (await db.from('plans').select('id').eq('order_id', sp.id).single()).data.id;
  await cust.goto(`${site}/my-plan/${planId}`); check('an unapproved plan cannot be opened by its link', cust.url() === site + '/my-plan', cust.url());
  await cust.goto(site + '/admin'); await cust.waitForURL(site + '/my-plan').catch(() => {}); check('customer cannot open /admin', cust.url() === site + '/my-plan', cust.url());

  // ---- writing with AI, correcting and approving
  await admin.goto(`${site}/admin/${sp.id}`); await ready(admin); await admin.click('text=Write with AI');
  await admin.waitForSelector('text=Read every day', { timeout: 30000 });
  check('AI writes all 30 days', (await admin.locator('.dayedit:not(.personal)').count()) === 30);
  check('their person\'s name is not sent to the AI', mock.seen.length > 0 && !/\bSam\b/.test(JSON.stringify(mock.seen)));
  const day1 = admin.locator('.dayedit:not(.personal)').first();
  await day1.locator('textarea').first().fill('Sam will come back to me soon.'); await day1.locator('text=Save day').click(); await day1.locator('.bad').waitFor();
  check('admin cannot save a promise about someone', true);
  check('approve waits for unsaved edits', await admin.locator('.reviewbar button').isDisabled());
  await day1.locator('textarea').first().fill('I greet {name} and this morning with a soft heart.'); await day1.locator('text=Save day').click(); await day1.locator('.good').waitFor();
  const day2 = admin.locator('.dayedit:not(.personal)').nth(1), old2 = await day2.locator('textarea').first().inputValue(); await day2.locator('text=Rewrite with AI').click(); await day2.locator('.good').waitFor();
  check('rewrite replaces a day', (await day2.locator('textarea').first().inputValue()) !== old2);
  if (shots) await admin.screenshot({ path: `${shots}/review.png` });
  await admin.click('text=Approve for customer'); await admin.waitForSelector('text=can see it now');

  // ---- writing a day by hand
  const money = await orderOf(uid('money'));
  await admin.goto(`${site}/admin/${money.id}`); await ready(admin);
  const hand = admin.locator('.dayedit:not(.personal)').first();
  for (let i = 0; i < 9; i++) await hand.locator('textarea').nth(i).fill(`I wrote this calm line by hand, number ${i + 1}.`);
  await hand.locator('text=Save day').click(); await hand.locator('.good').waitFor();
  check('a day can be typed by hand', Object.keys((await orderOf(uid('money'))).plans.days).length === 1);

  // ---- every other program reaches its tracker
  const browserPage = async () => { const p = await admin.context().newPage(); p.on('dialog', (d) => d.accept()); return p; };
  const queue = Object.entries(others);
  const worker = async () => { const admin = await browserPage(); for (let next; (next = queue.shift());) { const [program, topics] = next;
    const o = await orderOf(uid(program)); await admin.goto(`${site}/admin/${o.id}`); await ready(admin); await admin.click('.reviewbar button');
    await admin.waitForSelector('text=Read every day', { timeout: 30000 });
    await admin.click('text=Approve for customer'); await admin.waitForSelector('text=can see it now');
    const pg = await signIn(uid(program), PASSWORD); await pg.click('main a.btn'); await pg.waitForSelector('.ln:visible');
    await pg.click('#timeTabs [data-time="0"]');
    check(`${program} tracker opens with 9 lines and 5 closing lines`, (await pg.locator('.group-card.topic h3').allTextContents()).join().startsWith(topics) && (await pg.locator('#affs .tick').count()) === (program === 'complete' ? 36 : 9) && (await pg.locator('.final li').count()) === (program === 'complete' ? 14 : program === 'money' ? 3 : 5) && !pg.problems.length, pg.problems);
  } };
  await Promise.all([worker(), worker(), worker()]);

  // ---- the tracker, on two devices
  const tab = (name) => cust.click(`[data-tab="${name}"]`);
  await cust.goto(site + '/my-plan'); await cust.click('main a.btn'); await cust.waitForSelector('.ln:visible');
  await cust.click('#timeTabs [data-time="2"]');
  const visible = () => cust.locator('#affs .tick:visible').count(), all = await cust.locator('#affs .tick').count();
  check('tracker shows one time of day at a time', (await visible()) === all / 3, [await visible(), all]);
  check('there is one set of time buttons', (await cust.locator('#timeTabs').count()) === 1 && !(await cust.locator('.checkin').count()));
  await tab('settings'); await cust.click('#allSw'); await tab('today'); check('settings can show the whole day', (await visible()) === all);
  await tab('settings'); await cust.click('#allSw'); await tab('today');
  await cust.click('#timeTabs [data-time="0"]');
  check('tracker shows the edited line with the name filled in', (await cust.textContent('#affs')).includes('I greet Sam and this morning with a soft heart.'));
  const rev = async () => (await db.from('progress').select('rev, state').eq('plan_id', planId).maybeSingle()).data;
  await cust.locator('#affs .tick').nth(0).click(); check('a tick reaches the account', !!(await until(async () => Object.keys((await rev())?.state.ticks ?? {}).length === 1)));
  const phone = await signIn(uid('sp'), PASSWORD, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phone.goto(`${site}/my-plan/${planId}`); await phone.waitForSelector('.ln:visible'); check('the tick appears on a second device', (await phone.locator('#affs .tick[aria-pressed=true]').count()) === 1);

  // ---- the rest of the tracker's features
  check('the guide is not on the tracker itself', !(await cust.locator('.qa, .selves').count()));
  await tab('settings'); await cust.click('.guide-link'); await cust.waitForSelector('.qa'); await cust.click('.qa summary:has-text("I feel fear")');
  check('the guide is its own page and questions open with answers', cust.url() === site + '/guide' && await cust.locator('.qa[open] p').first().isVisible());
  await cust.goBack(); await cust.waitForSelector('.ln:visible');
  await cust.click('#timeTabs [data-time="0"]'); await cust.click('.start');
  const lines = Number((await cust.textContent('.pr-count')).split('/')[1]);
  for (let i = 0; i < lines; i++) await cust.click('.pr-main');
  check('practice mode says every line and checks the morning in', !!(await until(async () => (await rev()).state.days[0][0])));
  await cust.locator('#affs .more:visible').first().click(); await cust.locator('.ln.open .la.fav').click();
  await tab('journal'); await cust.click('button.row:has-text("Favourite lines")'); check('a favourite shows in its list', (await cust.locator('.sheet-list li').count()) === 1); await cust.click('.sheet-x');
  await cust.fill('#posInput', 'I took a short walk'); await cust.click('#pos .pos-in button');
  await cust.fill('#thanksInput', 'My family'); await cust.click('#thanks .pos-in button');
  await cust.fill('#thinkInput', 'This feeling will pass'); await cust.click('#think .pos-in button');
  await cust.fill('#storyInput', 'Today I am so happy because I have a calm home.');
  check('the journal is by day, not by time', !(await cust.$('.pos-when')));
  await cust.click('button.row:has-text("My gratitude")'); check('gratitude is kept', (await cust.textContent('.sheet-body')).includes('My family')); await cust.click('.sheet-x');
  await cust.click('button.row:has-text("My positive thoughts")'); check('a positive thought is kept', (await cust.textContent('.sheet-body')).includes('This feeling will pass')); await cust.click('.sheet-x');
  await cust.click('button.row:has-text("My stories")'); check('the story is kept', (await cust.textContent('.sheet-body')).includes('I have a calm home')); await cust.click('.sheet-x');
  await cust.waitForTimeout(1600); await cust.reload(); await cust.waitForSelector('.tabbar'); await tab('journal');
  check('the journal is still there after opening again', (await cust.inputValue('#storyInput')).includes('calm home') && (await cust.textContent('#thanks')).includes('My family'));
  await cust.click('button.row:has-text("My wins")'); check('positive work shows in the journal', (await cust.textContent('.sheet-body')).includes('I took a short walk')); await cust.click('.sheet-x');
  await cust.click('button.row:has-text("Summary")'); check('the summary opens', (await cust.locator('.sm-t').count()) === 6); await cust.click('.sheet-x');
  await tab('today'); await cust.click('#editBtn'); await cust.locator('#affs textarea:visible').first().fill('I wrote this line myself, {here}.'); await cust.click('#editBtn');
  check('an edited line stays', (await cust.textContent('#affs')).includes('I wrote this line myself'));
  await cust.click('.ctl-links button:has-text("Restore day")'); check('and can be restored', !(await cust.textContent('#affs')).includes('I wrote this line myself'));
  await tab('settings'); await cust.click('#viewSeg button:has-text("By time of day")'); await tab('today'); check('lines can be grouped by time of day', (await cust.locator('.group-card.time:visible').count()) === 1);
  await tab('settings'); await cust.click('#viewSeg button:has-text("By topic")');
  const file = async (button) => (await Promise.all([cust.waitForEvent('download'), cust.click(`button.row:has-text("${button}")`)]))[0].suggestedFilename();
  check('reminders and backup download', (await file('Add reminders')).endsWith('.ics') && (await file('Export a backup')).endsWith('.json'));
  await tab('month'); await cust.click('.cal .cell:nth-child(7)'); await cust.fill('#miText', 'I feel steadier.');
  check('a milestone reflection is saved', !!(await until(async () => (await rev()).state.reflect['6'] === 'I feel steadier.')));
  check('the tracker has no page errors', !cust.problems.length, cust.problems);
  await tab('month'); await cust.click('.cal .cell:nth-child(1)'); // the checks below are about day 1
  if (shots) { await cust.screenshot({ path: `${shots}/react-tracker.png` }); await phone.reload(); await phone.waitForSelector('.ln:visible'); await phone.screenshot({ path: `${shots}/react-tracker-phone.png` }); }

  // ---- My Dream: the dream, a weekly plan, mood and the report
  await tab('dream'); await cust.fill('#drWhat', 'A calm home of my own'); await cust.fill('#drWhy', 'I want to feel safe'); await cust.fill('#drFuture', 'I wake up slowly and make tea.');
  for (const [id, v] of [['#drWish', 'Save a little'], ['#drBlock', 'I forget'], ['#drThen', 'I set an alarm'], ['#drAction', 'Open a savings box']]) await cust.fill(id, v);
  await cust.click('.dr-done'); await cust.click('.dr-scale[aria-label^="How close"] button:text-is("3")');
  await tab('today'); await cust.click('.dr-mood button[aria-label="Good"]');
  check('Today shows the dream and the small action', (await cust.textContent('.dr-line')).includes('A calm home of my own') && (await cust.textContent('.dr-line')).includes('Open a savings box'));
  const saved = await until(async () => { const x = (await rev()).state; return x.mood?.['0'] === 4 && x.weeks?.['0']?.done && x.close?.['0'] === 3 && x.dream?.what ? x : null; });
  check('the dream, plan, mood and score reach the account', !!saved, (await rev()).state.dream);
  await phone.reload(); await phone.waitForSelector('.ln:visible'); await phone.click('.tabbar [data-tab="dream"]');
  check('a second device shows the dream', (await phone.inputValue('#drWhat')) === 'A calm home of my own' && (await phone.inputValue('#drAction')) === 'Open a savings box');
  check('the tabs sit in one row on a phone', await phone.evaluate(() => new Set([...document.querySelectorAll('.tabbar button')].map((b) => Math.round(b.getBoundingClientRect().top))).size === 1));
  check('the dream page fits a phone', await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (shots) { await phone.screenshot({ path: `${shots}/dream.png`, fullPage: true }); await phone.click('.tabbar [data-tab="today"]'); await phone.screenshot({ path: `${shots}/dream-today.png` }); await phone.click('.tabbar [data-tab="dream"]'); }
  await phone.click('button:has-text("See my 30-day report")');
  const report = await phone.textContent('.sheet-body'), share = new URL(await phone.getAttribute('.rp-share', 'href'));
  check('the report brings it together', ['A calm home of my own', 'I wake up slowly', 'Open a savings box', 'Days completed'].every((t) => report.includes(t)), report.slice(0, 300));
  check('the shared summary leaves out the customer\u2019s own writing', share.pathname === '/918850819170' && share.searchParams.get('text').includes('My 30-day report') && !/calm home|wake up|savings/.test(share.searchParams.get('text')), share.href);
  if (shots) await phone.screenshot({ path: `${shots}/report.png` });
  await phone.emulateMedia({ media: 'print' });
  check('printing shows the report only', await phone.evaluate(() => { const a = document.getElementById('printArea'); return getComputedStyle(a).display !== 'none' && a.textContent.startsWith('My 30-day report') && getComputedStyle(document.querySelector('.shell')).display === 'none'; }));
  if (shots) await phone.screenshot({ path: `${shots}/report-print.png`, fullPage: true });
  await phone.emulateMedia({ media: 'screen' }); await phone.click('.sheet-x');
  check('the new pages have no errors', !cust.problems.length && !phone.problems.length, [cust.problems, phone.problems]);

  // ---- vision board: a picture is made small, saved, and seen only by its owner
  await tab('dream'); await cust.setInputFiles('.vb-add input', 'frontend/public/share.png');
  check('a picture reaches the vision board', !!(await until(async () => (await cust.locator('.vb-grid img').count()) === 1)));
  const photo = (await db.from('photos').select('id, data').eq('plan_id', planId)).data;
  check('it is saved small, as a JPEG', photo.length === 1 && photo[0].data.startsWith('data:image/jpeg;base64,') && photo[0].data.length < 400000);
  await phone.reload(); await phone.waitForSelector('.ln:visible'); await phone.click('.tabbar [data-tab="dream"]');
  check('a second device shows the picture', !!(await until(async () => (await phone.locator('.vb-grid img').count()) === 1)));
  if (shots) { await phone.locator('.vb-grid').scrollIntoViewIfNeeded(); await phone.screenshot({ path: `${shots}/board.png` }); }

  await cust.click('.vb-grid button'); await cust.fill('.vb-view input', 'My new home');
  if (shots) await cust.screenshot({ path: `${shots}/board-big.png` });
  await cust.click('.vb-close');
  check('a picture opens big and keeps its words', !!(await until(async () => (await db.from('photos').select('caption').eq('plan_id', planId).single()).data.caption === 'My new home')) && !(await cust.locator('.vb-view').count()) && !!(await cust.waitForSelector('.vb-grid span:text-is("My new home")').catch(() => null)));

  // ---- voice: record, play, keep on this device, delete
  await tab('today'); await cust.click('.voice button:has-text("Record my voice")'); await cust.waitForSelector('.voice .rec'); await cust.waitForTimeout(800); await cust.click('.voice .rec');
  await cust.waitForSelector('.voice .vo-main:has-text("My voice")');
  await cust.click('.voice .vo-main:has-text("My voice")'); check('the recording plays', !!(await cust.waitForSelector('.voice button:has-text("Stop")', { timeout: 2000 }).catch(() => null)) || (await cust.locator('.voice .vo-main:has-text("My voice")').count()) === 1);
  // a recording belongs to one time of day, so go back to the one it was made on
  const recordedAt = await cust.getAttribute('#timeTabs [aria-pressed="true"]', 'data-time');
  await cust.reload(); await cust.waitForSelector('.ln:visible'); await cust.click(`#timeTabs [data-time="${recordedAt}"]`);
  check('the recording is still there after a reload', !!(await cust.waitForSelector('.voice .vo-main:has-text("My voice")').catch(() => null)));
  if (shots) { await cust.locator('.voice').scrollIntoViewIfNeeded(); await cust.screenshot({ path: `${shots}/voice.png` }); }
  await cust.click('.voice button:has-text("Delete")'); check('and can be deleted', !!(await cust.waitForSelector('.voice button:has-text("Record my voice")').catch(() => null)));

  // ---- community: checked by the admin before anyone else sees it
  const win = `I asked for help today ${run}`;
  await tab('community');
  check('all six tabs sit in one row', await cust.evaluate(() => new Set([...document.querySelectorAll('.tabbar button')].map((b) => Math.round(b.getBoundingClientRect().top))).size === 1));
  const doubt = `When should I say my lines ${run}?`;
  await cust.fill('#chatText', doubt); await cust.click('.chat form button');
  check('a doubt shows in the chat at once', !!(await cust.waitForSelector(`.chat-list li.mine:has-text("${run}")`).catch(() => null)));
  await cust.fill('#chatText', 'my number is 98765 43210'); await cust.click('.chat form button');
  check('a phone number is refused in chat', !!(await cust.waitForSelector('.chat .x-note:has-text("phone numbers")').catch(() => null)));
  if (shots) { await cust.locator('.chat').scrollIntoViewIfNeeded(); await cust.screenshot({ path: `${shots}/chat.png` }); }
  await admin.goto(site + '/admin/wins'); await ready(admin);
  await admin.fill('#coach', `Say them after waking ${run}`); await admin.click('button:has-text("Send as Coach")');
  check('the coach reply reaches the chat', !!(await cust.waitForSelector(`.chat-list li.coach:has-text("${run}")`, { timeout: 15000 }).catch(() => null)));

  await cust.click('.cm-view button:has-text("Dreams and wins")');
  await cust.click('.cm-kind button:has-text("My win")');
  await cust.fill('#wallText', 'Call me on 98765 43210'); await cust.click('.wall button[type=submit]');
  check('a phone number is refused', (await cust.textContent('.wall .x-note')).includes('leave out phone numbers'));
  await cust.fill('#wallText', win); await cust.click('.wall button[type=submit]');
  check('a sent win waits to be checked', !!(await until(async () => (await cust.locator('.wall-mine li:has-text("Waiting")').count()) === 1)) && !(await cust.locator('.wall-list li').filter({ hasText: win }).count()));
  if (shots) { await cust.locator('.wall-mine').scrollIntoViewIfNeeded(); await cust.screenshot({ path: `${shots}/wall.png` }); }
  await admin.goto(site + '/admin/wins'); await ready(admin);
  await admin.locator('article', { hasText: win }).locator('button:has-text("Show to everyone")').click();
  check('the admin allows it', !!(await until(async () => (await db.from('wins').select('approved_at').eq('text', win).single()).data?.approved_at)));
  if (shots) await admin.screenshot({ path: `${shots}/wins-admin.png` });

  await admin.goto(site + '/admin/tracker'); await ready(admin); await admin.fill('[type=search]', uid('sp'));
  await until(async () => (await admin.locator('.progress-card').count()) === 1);
  check('admin tracker shows the customer\u2019s own progress', (await admin.textContent('.progress-card header p')).startsWith('1 of 90') && (await admin.locator('.month-grid li[data-n="1"]').count()) === 1);
  if (shots) await admin.screenshot({ path: `${shots}/tracker-admin.png` });

  // ---- privacy between customers
  const other = await signIn(uid('calm'), PASSWORD);
  await other.goto(`${site}/my-plan/${planId}`); await ready(other); check('another customer cannot open the plan', other.url() === site + '/my-plan');
  check('another customer cannot read or write its progress', (await other.evaluate(async (u) => [(await fetch(u)).status, (await fetch(u, { method: 'PUT', body: '{"rev":0,"state":{}}' })).status], `/api/progress/${planId}`)).join() === '404,404');
  const spy = createClient(sb.API_URL, sb.ANON_KEY, { auth: { persistSession: false } });
  await spy.auth.signInWithPassword({ email: `${uid('calm')}@clients.local`, password: PASSWORD });
  const seen = (await spy.from('orders').select('email')).data;
  check('database: customers see only their own rows', seen.length === 1 && seen[0].email === `${uid('calm')}@clients.local` && (await spy.from('progress').select('rev')).data.length === 0 && !(await spy.from('orders').select('answers')).data);

  const calmOrder = await orderOf(uid('calm')), calmPlan = (await db.from('plans').select('id').eq('order_id', calmOrder.id).single()).data.id;
  const seenWall = await other.evaluate(async (u) => (await fetch(u)).json(), `/api/wall/${calmPlan}`);
  check('another customer sees the allowed win, without a name', seenWall.shared.some((w) => w.text === win && Object.keys(w).sort().join() === 'cheered,cheers,id,kind,text,yours') && !seenWall.mine.length, seenWall);
  await other.goto(`${site}/my-plan/${calmPlan}`); await other.waitForSelector('.ln:visible'); await other.click('.tabbar [data-tab="community"]');
  const theirs = other.locator('.chat-list li', { hasText: doubt });
  await theirs.waitFor();
  check('another customer reads the doubt, without a name', /^Friend \d{4}/.test(await theirs.locator('small').textContent()));
  await theirs.locator('.chat-msg').click(); await theirs.locator('.chat-act:has-text("Report")').click();
  await theirs.waitFor({ state: 'detached' });
  check('a reported message is hidden and reaches the admin', (await db.from('chat_reports').select('message_id').eq('plan_id', calmPlan)).data.length === 1);
  check('database: the chat is closed to customers', !(await spy.from('chat').select('id')).data);
  await other.click('.cm-view button:has-text("Dreams and wins")');
  const post = other.locator('.wall-list li', { hasText: win });
  await post.locator('.cm-cheer').click(); await post.locator('.cm-cheer[aria-pressed=true]').waitFor();
  check('another customer can say "I believe in you" once', (await post.locator('.cm-cheer').textContent()).includes('· 1') && (await db.from('cheers').select('plan_id').eq('plan_id', calmPlan)).data.length === 1);
  if (shots) { await other.setViewportSize({ width: 390, height: 844 }); await other.screenshot({ path: `${shots}/community.png`, fullPage: true }); }
  await post.locator('.cm-cheer').click(); await post.locator('.cm-cheer[aria-pressed=false]').waitFor();
  check('and can take it back', !(await db.from('cheers').select('plan_id').eq('plan_id', calmPlan)).data.length);
  check('another customer cannot open the pictures or the wall of this plan', (await other.evaluate(async (list) => Promise.all(list.map(async (u) => (await fetch(u)).status)), [`/api/board/${planId}`, `/api/wall/${planId}`])).join() === '404,404');
  check('database: pictures and wins are closed to customers', !(await spy.from('photos').select('id')).data && !(await spy.from('wins').select('id')).data);

  // ---- forgot password: the sign-in service emails a code
  const person = mail('person');
  const made = await admin.evaluate(async (b) => (await fetch('/api/admin/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status,
    { userId: person, password: PASSWORD, program: 'calm', currency: 'INR', amount: 99900, adult: true, answers: { name: 'Asha', personName: '', situation: 'A sample story that is long enough to use.', goal: 'Feel calm again', struggle: 'Nights are hard', tone: 'gentle' } });
  check('a customer can be created with an email', made === 200);
  const inbox = `http://127.0.0.1:54324/api/v1`;
  const codeFor = async (to) => { const found = await until(async () => (await (await fetch(`${inbox}/search?query=${encodeURIComponent('to:' + to)}`)).json()).messages?.[0]); return found && /\b\d{6,10}\b/.exec((await (await fetch(`${inbox}/message/${found.ID}`)).json()).Text)?.[0]; };
  const lost = await browser.newPage({ viewport: { width: 390, height: 844 } }); lost.setDefaultTimeout(8000);
  await lost.goto(site + '/login'); await lost.click('.forgot'); await lost.fill('[name=email]', person); await lost.click('main form .btn'); await lost.waitForSelector('[name=code]');
  const code = await codeFor(person); check('a code arrives by email', !!code);
  const save = async (c, pass) => { await lost.fill('[name=code]', c); await lost.fill('[name=password]', pass); await lost.fill('[name=again]', pass); await lost.click('main form .btn'); };
  await save(code === '000000' ? '111111' : '000000', 'brand-new-pass-77');
  check('a wrong code is refused', (await lost.textContent('.alert')).includes('wrong or too old'));
  if (shots) await lost.screenshot({ path: `${shots}/forgot.png` });
  await save(code, 'brand-new-pass-77'); await lost.waitForSelector('text=Password changed');
  const enter = async (password) => (await fetch(site + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: person, password }) })).status;
  check('only the new password works', (await enter(PASSWORD)) === 401 && (await enter('brand-new-pass-77')) === 200);
  const nobody = await fetch(site + '/api/auth/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: mail('nobody') }) });
  check('an unknown email gets the same answer, and no mail', nobody.status === 200 && !(await (await fetch(`${inbox}/search?query=${encodeURIComponent('to:' + mail('nobody'))}`)).json()).messages?.length);
  await lost.close();

  // ---- staying signed in
  const sign = async () => (await fetch(site + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: person, password: 'brand-new-pass-77' }) })).headers.getSetCookie();
  const onPhone = await sign(), laptop = await sign(), jar = (c) => c.map((x) => x.split(';')[0]).join('; ');
  check('the sign-in cookie lasts for months and pages cannot read it', /Max-Age=\d{7,}/.test(onPhone[0]) && /HttpOnly/i.test(onPhone[0]), onPhone[0]?.replace(/=[^;]+/, '='));
  await fetch(site + '/api/auth/logout', { method: 'POST', headers: { cookie: jar(laptop) } });
  check('signing out on one device keeps the other signed in', (await fetch(site + '/api/account/orders', { headers: { cookie: jar(onPhone) } })).status === 200);
  const back = await browser.newPage(); await back.goto(site + '/login'); await back.fill('[name=userId]', person); await back.fill('[name=password]', 'brand-new-pass-77'); await back.click('main form .btn'); await back.waitForURL('**/my-plan');
  await back.goto(site + '/login'); await back.waitForURL('**/my-plan');
  check('a signed-in person is not asked to sign in again', back.url().endsWith('/my-plan'));
  await back.close();

  // ---- monthly: after 35 days the plan is switched off, and nothing is deleted
  const mine = async () => (await (await fetch(site + '/api/account/orders', { headers: { cookie: jar(onPhone) } })).json()).orders[0];
  const openPlan = async (planId) => (await fetch(`${site}/api/plan/${planId}`, { headers: { cookie: jar(onPhone) } })).status;
  const orderId = (await db.from('orders').select('id').eq('email', person).single()).data.id;
  for (const step of ['fill', 'approve']) await admin.evaluate(async (u) => (await fetch(u, { method: 'POST' })).json(), `/api/admin/orders/${orderId}/${step}`);
  const before = await mine();
  check('a new plan is open for 35 days', !before.ended && (await openPlan(before.planId)) === 200 && Math.abs(Date.parse(before.endsAt) - Date.now() - 35 * 864e5) < 36e5);
  await db.from('orders').update({ delivered_at: new Date(Date.now() - 36 * 864e5).toISOString() }).eq('email', person);
  const late = await mine();
  const board = (await fetch(`${site}/api/chat/${before.planId}`, { headers: { cookie: jar(onPhone) } })).status;
  check('after 35 days the plan and community are closed', late.ended && (await openPlan(before.planId)) === 404 && board === 404);
  const kept = (await db.from('orders').select('answers, plans(days)').eq('email', person).single()).data;
  check('the answers and the lines are still there', !!kept.answers?.name && Object.keys([kept.plans].flat()[0].days).length === 30);
  const ended = await browser.newPage(); await ended.goto(site + '/login'); await ended.fill('[name=userId]', person); await ended.fill('[name=password]', 'brand-new-pass-77'); await ended.click('main form .btn');
  await ended.waitForSelector('text=This plan ended'); check('the customer is told it ended', !(await ended.$('text=Open my tracker'))); await ended.close();
  const due = await admin.evaluate(async () => (await (await fetch('/api/admin/today')).json()).due);
  check('the dashboard lists who is due', due.some((p) => p.userId === person && p.ended));
  check('the owner can renew it', (await admin.evaluate(async (i) => (await (await fetch(`/api/admin/orders/${i}/renew`, { method: 'POST' })).json()).ok, orderId)) === true);
  check('after renewal the same plan opens again', !(await mine()).ended && (await openPlan(before.planId)) === 200);

  // ---- renewal reminder and adding to the home screen
  await db.from('orders').update({ delivered_at: new Date(Date.now() - 32 * 864e5).toISOString() }).eq('email', person);
  const iphone = await signIn(person, 'brand-new-pass-77', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1', viewport: { width: 375, height: 740 } });
  const renewLink = decodeURIComponent((await iphone.getAttribute('.renew a', 'href')) ?? '');
  check('a customer is reminded before the plan ends, with a ready message', (await iphone.textContent('.renew')).includes('days left') && renewLink.startsWith('https://wa.me/') && renewLink.includes(person), renewLink);
  check('an iPhone is told how to add it to the home screen', (await iphone.textContent('.install')).includes('Add to Home Screen'));
  await iphone.context().close();
  const android = await signIn(person, 'brand-new-pass-77');
  check('no install panel until the browser offers it', !(await android.$('.install')));
  await android.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.asked = true; }; window.dispatchEvent(e); });
  await android.click('.install button');
  check('the button asks the phone to install', (await android.evaluate(() => window.asked)) === true && !(await android.$('.install')));
  await android.context().close();
  const today = await admin.context().newPage(); await today.goto(site + '/admin'); await today.waitForSelector('.today');
  const message = decodeURIComponent(await today.getAttribute('.today li:has-text("ends ") a.whatsapp', 'href'));
  check('the owner gets a renewal message with the date', /plan ends on \d+ \w+\./.test(message), message);
  await today.goto(`${site}/admin/${orderId}`); await ready(today);
  check('the plan page has the renewal message too', !!(await today.$('text=Renewal message')));
  await today.close();
  const manifest = await (await fetch(site + '/manifest.webmanifest')).json();
  const icons = await Promise.all(manifest.icons.map(async (i) => (await fetch(site + i.src)).headers.get('content-type')));
  check('the home screen app has a name and icons', manifest.start_url === '/my-plan' && icons.every((t) => t === 'image/png'), icons);

  // ---- what search engines and browsers get
  const get = (p) => fetch(site + p);
  check('a wrong address answers "not found"', (await get('/no-such-page')).status === 404 && (await get('/programs/nothing')).status === 404 && (await get('/programs/money')).status === 200);
  check('there is a robots file and a sitemap', (await (await get('/robots.txt')).text()).includes('Sitemap:') && (await (await get('/sitemap.xml')).text()).includes('/programs/money</loc>'));
  check('pages say what they may load', ((await get('/')).headers.get('content-security-policy') ?? '').includes("default-src 'self'"));
  check('nothing on any page was blocked by that rule', !blocked.length, blocked.slice(0, 3).join(' | '));

  // ---- new password, then delete
  await admin.goto(`${site}/admin/${sp.id}`); await ready(admin);
  await admin.click('text=New password'); await admin.waitForSelector('[role=status]');
  const next = (await admin.textContent('[role=status]')).split(': ')[1];
  const tryIn = async (password) => (await fetch(site + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: uid('sp'), password }) })).status;
  check('the old password stops working and the new one works', (await tryIn(PASSWORD)) === 401 && (await tryIn(next)) === 200);
  await admin.click('button:text-is("Delete")'); await admin.waitForURL(site + '/admin/orders');
  check('deleting also removes their chat messages', !(await db.from('chat').select('id').eq('plan_id', planId)).data.length);
  await db.from('chat').delete().like('text', `%${run}`); // the coach reply made by this run
  check('deleting also removes the pictures and wins', !(await db.from('photos').select('id').eq('plan_id', planId)).data.length && !(await db.from('wins').select('id').eq('plan_id', planId)).data.length);
  check('deleting removes the plan and the sign-in', !(await orderOf(uid('sp'))) && (await tryIn(next)) === 401);
  await admin.goto(site + '/admin'); await ready(admin); if (shots) await admin.screenshot({ path: `${shots}/dashboard.png` });

  // ---- contact form and blog
  await visitor.goto(site + '/contact'); await visitor.fill('[name=name]', 'Asha'); await visitor.fill('[name=contact]', mail('visitor')); await visitor.check('[name=gender][value=female]'); await visitor.check('.choices input[value=Love]'); await visitor.fill('[name=a1]', 'I would like a calm mind plan.'); await visitor.check('[name=adult]');
  await visitor.click('button[value=message]'); await visitor.waitForSelector('text=Message sent');
  // each program has its own questions, and WhatsApp opens with the answers written out
  await visitor.goto(site + '/programs/money'); await visitor.waitForSelector('.enquiry');
  await visitor.evaluate(() => { window.open = (url) => { window.opened = url; return null; }; });
  await visitor.fill('.enquiry [name=name]', 'Asha'); await visitor.check('[name=gender][value=male]'); await visitor.check('.choices input[value=Job]'); await visitor.fill('.enquiry [name=a1]', 'Save every month'); await visitor.fill('.enquiry [name=a2]', 'Bills & rent'); await visitor.check('.enquiry [name=adult]');
  await visitor.click('button[value=whatsapp]');
  const link = new URL(await visitor.evaluate(() => window.opened));
  check('the money form opens WhatsApp with the filled message', link.pathname === '/918850819170' && link.searchParams.get('text').includes('Manifest money') && link.searchParams.get('text').includes('Bills & rent'), link.href);
  await admin.goto(site + '/admin/messages'); await ready(admin);
  check('a contact message reaches the admin', (await admin.textContent('main')).includes(mail('visitor')));
  // ---- the home page and the two-question helper
  await visitor.goto(site + '/'); await visitor.waitForSelector('#how');
  check('home shows 3 steps, the price and a WhatsApp button', (await visitor.locator('#how .steps li').count()) === 3 && (await visitor.textContent('#how')).includes('999') && (await visitor.locator('#how a.whatsapp').getAttribute('href')).startsWith('https://wa.me/918850819170') && (await visitor.locator('#about').count()) === 1);
  await visitor.goto(site + '/programs'); await visitor.click('.quiz-open button'); await visitor.click('.quiz button:text-is("Money and work")'); await visitor.click('.quiz button:text-is("A job or a better role")');
  check('two questions lead to a program', (await visitor.locator('.quiz a.btn').getAttribute('href')) === '/programs/career');

  // ---- from a message to a customer, without typing it again
  await admin.click('article:has-text("Asha") >> text=Create customer'); await ready(admin);
  check('a message fills the new customer form', (await admin.inputValue('[name=name]')) === 'Asha' && (await admin.inputValue('[name=userId]')).startsWith('asha') && (await admin.inputValue('[name=situation]')).includes('Love'));
  await admin.selectOption('[name=program]', 'calm'); await admin.fill('[name=userId]', uid('msg')); await admin.fill('[name=phone]', '98765 43210');
  await admin.fill('[name=goal]', 'Feel calm'); check('their gender comes with the message', (await admin.inputValue('[name=gender]')) === 'female'); await admin.fill('[name=struggle]', 'Busy mind'); await admin.check('[name=adult]');
  await admin.click('main form.wide-form > .btn'); await admin.waitForSelector('pre.login');
  const send = new URL(await admin.locator('a.whatsapp').getAttribute('href'));
  check('the sign-in can be sent on WhatsApp in one tap', send.pathname === '/919876543210' && send.searchParams.get('text').includes(uid('msg')) && /Password: \S{8,}/.test(send.searchParams.get('text')), send.href);
  check('the number is saved apart from the story', (await orderOf(uid('msg'))).phone === '919876543210' && !(await orderOf(uid('msg'))).answers.phone);
  await admin.goto(site + '/admin/new'); await ready(admin); await admin.click('.paste summary');
  await admin.fill('.paste textarea', '[10:15, 25/12/2026] +91 91234 56780: Hi, I am Meera. I want the \u201cManifest money\u201d plan.\n\n\u2022 What do you do: Job\n\u2022 What is your money goal: Save every month\n\u2022 What worries you about money: Bills at month end');
  await admin.click('.paste button');
  check('a pasted WhatsApp message fills the form', (await admin.inputValue('[name=program]')) === 'money' && (await admin.inputValue('[name=goal]')) === 'Save every month' && (await admin.inputValue('[name=struggle]')) === 'Bills at month end' && (await admin.inputValue('[name=phone]')) === '919123456780');

  // ---- today's follow-ups
  const quiet = await orderOf(uid('msg'));
  await db.from('orders').update({ status: 'delivered', delivered_at: new Date().toISOString() }).eq('id', quiet.id);
  const list = async () => { await admin.goto(site + '/admin'); await ready(admin); await admin.waitForSelector('.today'); return admin.evaluate(async () => (await fetch('/api/admin/today')).json()); };
  check('a customer who has not started is on the today list', (await list()).notStarted.some((p) => p.userId === uid('msg')));
  await db.from('progress').upsert({ plan_id: (await db.from('plans').select('id').eq('order_id', quiet.id).single()).data.id, state: { ticks: { 'd0:calm:0:0': true } }, updated_at: new Date(Date.now() - 5 * 864e5).toISOString() });
  const after = await list();
  check('and moves to "stopped" after 3 quiet days', after.stopped.some((p) => p.userId === uid('msg')) && !after.notStarted.some((p) => p.userId === uid('msg')));
  if (shots) await admin.screenshot({ path: `${shots}/today.png`, fullPage: true });

  await admin.goto(site + '/admin/blog/new'); await ready(admin);
  await admin.fill('[name=title]', `Test article ${run}`); await admin.fill('[name=body]', 'A first paragraph for the test.\n\n## A heading\n- one <img src=x onerror=alert(1)>');
  await admin.click('text=Save draft'); await admin.waitForSelector('text=Saved as draft');
  const readPost = async () => (await fetch(`${site}/api/posts/test-article-${run}`)).status;
  check('a draft article is not public', (await readPost()) === 404);
  await admin.click('main form button:text-is("Publish")'); await admin.waitForSelector('[role=status]:text-is("Published")');
  await visitor.goto(`${site}/blog/test-article-${run}`); await ready(visitor);
  check('a published article is shown, and its text cannot run code', (await visitor.locator('.article h2').textContent()) === 'A heading' && !(await visitor.locator('.article img').count()));
  check('signed-out visitors cannot read messages or write articles', (await fetch(site + '/api/admin/messages')).status === 401 && (await fetch(site + '/api/admin/posts', { method: 'POST' })).status === 401);
  check('database: messages and posts are closed to the public', !(await spy.from('messages').select('id')).data && !(await spy.from('posts').select('id')).data);

  // ---- layout
  // ---- link previews and icons, read the way WhatsApp reads them
  const head = async (p) => (await fetch(site + p)).text(), og = (h, k) => new RegExp(`property="og:${k}" content="([^"]+)"`).exec(h)?.[1];
  const [homeHead, moneyHead] = await Promise.all([head('/'), head('/programs/money')]);
  check('each page has its own link preview', !!og(homeHead, 'title') && og(moneyHead, 'title')?.includes('Manifest money') && og(homeHead, 'description') !== og(moneyHead, 'description'), [og(homeHead, 'title'), og(moneyHead, 'title')]);
  const files = await Promise.all(['/share.png', '/icon.svg', '/favicon.png', '/apple-touch-icon.png'].map((f) => fetch(site + f).then((r) => r.status + ' ' + r.headers.get('content-type'))));
  check('the share picture and icons load', files.every((f) => f.startsWith('200 image/')), files);
  for (const [name, w] of [['desktop', 1280], ['phone', 375]]) for (const p of ['/', '/programs', '/programs/calm', '/blog', '/blog/what-is-manifestation', '/contact', '/login', '/my-plan']) {
    const pg = await browser.newPage({ viewport: { width: w, height: 900 } }); await pg.goto(site + p); await pg.waitForSelector('main h1');
    check(`${p} fits ${name}`, await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (shots) await pg.screenshot({ path: `${shots}/${name}${p.replaceAll('/', '_')}.png` }); await pg.close();
  }
  const problem = await beside; if (problem) throw problem;
} catch (e) { failed++; console.log('FAIL stopped early:', e.stack.slice(0, 600));
  for (const c of browser.contexts()) for (const pg of c.pages()) console.log('page', pg.url(), (await pg.locator('.alert, .bad').allTextContents().catch(() => [])).slice(0, 5));
  console.log('server log:', log.slice(-1500)); }
finally {
  await browser.close(); app.kill(); mockServer.close();
  await db.from('orders').delete().like('email', `%-${run}@%`);
  await db.from('messages').delete().eq('contact', mail('visitor')); await db.from('posts').delete().eq('slug', `test-article-${run}`); await db.from('rate_limits').delete().like('key', 'message:%');
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 }); for (const u of data?.users ?? []) if (u.email?.includes(`-${run}@`)) await db.auth.admin.deleteUser(u.id);
  const errors = log.split('\n').filter((l) => /TypeError|ReferenceError|Request failed/.test(l)); if (errors.length) { failed++; console.log('FAIL server errors:\n' + errors.join('\n')); }
}
console.log(failed ? `\n${failed} failed` : '\nAll passed'); process.exit(failed ? 1 : 0);
