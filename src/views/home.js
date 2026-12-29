// Home: the score dial and one next step, then the week, an AI check, the plan, short tasks, latest results and the first test.
import { html, mount, icon, listRow, on, fmtDate, examSwitch } from '../core/ui.js';
import { attempts, plan as getPlan, settings, cards as cardStates, aiQuota, FREE_AI_PER_WEEK } from '../core/store.js';
import { overallBand, fmtBand, attemptBand } from '../core/scoring.js';
import { itemDone, planItemHref, todayIso, daysBetween, TASK_MINUTES } from '../core/planner.js';
import { activity, shift } from '../core/streak.js';
import { track } from '../core/track.js';
import { proEnded, askUnpaid } from '../core/access.js';
import { proEnding } from '../core/ending.js';
import { SECTIONS, TASKS } from '../tasks/index.js';
import { estimateSections, sectionDials, mainDial, goalBand, weakest, resumeCards, PRACTICE_FOR } from './estimates.js';
import { errorStats, ERROR_LABELS } from './errors.js';
import { againRow } from '../core/again.js';

const SECS = ['reading', 'listening', 'writing', 'speaking'];
const list = new Intl.ListFormat('en', { type: 'conjunction' });
const first = (s) => `#/practice/${PRACTICE_FOR[s][0]}`;
const times = (n) => (n === 1 ? 'once' : `${n} times`);

// The one thing to press: the first section without a score, then the lowest one.
function nextStep(bands) {
  const open = SECS.filter((s) => bands[s] == null);
  if (open.length) {
    return html`<p>${open.length === 4 ? 'Your overall score needs all four' : `${list.format(open.map((s) => SECTIONS[s].name))} to go`}</p>
      <a class="btn btn-primary" href="${first(open[0])}">Try ${SECTIONS[open[0]].name}</a>`;
  }
  const gap = goalBand() - overallBand(bands), low = weakest(bands);
  return html`<p>${gap > 0 ? `${gap.toFixed(1)} more to your goal of ${fmtBand(goalBand())}` : `You are at your goal of ${fmtBand(goalBand())}`}</p>
    <a class="btn btn-primary" href="${first(low)}">Practice ${SECTIONS[low].name}</a>`;
}

const planCard = (title, sub, href, label) => html`<section class="card plan-card">${icon('plan')}<p><strong>${title}</strong><span>${sub}</span></p><a class="btn btn-primary" href="${href}">${label}</a></section>`;

function today(p) {
  const day = p?.days?.find((d) => d.date === todayIso());
  if (!p) return planCard('Your plan', 'Needs your test date', '#/plan', 'Set date');
  if (!day) return planCard('Your plan', 'Your test date has passed', '#/plan', 'New date');
  if (day.rest) return planCard('Today’s plan', 'Rest day', '#/plan', 'See plan');
  const items = day.items.map((it, i) => ({ ...it, done: itemDone(p, day, i), href: planItemHref(it, `${day.date}:${i}`) || '#/plan' }));
  const next = items.find((it) => !it.done);
  const mins = (it) => (it.minutes ? `${it.minutes}\u00a0min` : '');
  return html`
    ${next ? planCard('Today’s plan', [next.label, mins(next)].filter(Boolean).join(', '), next.href, 'Start') : planCard('Today’s plan', 'Done for today', '#/plan', 'See plan')}
    <div class="plan-list"><h2>Today’s plan</h2>
      <div class="card list">${items.map((it) => listRow({ href: it.href, ic: TASKS[it.task]?.section || it.section || (it.kind === 'test' ? 'tests' : 'plan'), title: it.label, sub: it.done ? 'Done' : mins(it), cls: `${it.done ? 'is-done' : ''} sec-${TASKS[it.task]?.section || it.section || 'none'}` }))}</div></div>`;
}

// Monday to Sunday: a day is filled when something was finished on it, not when the app was only opened.
function week() {
  const days = activity(), now = todayIso();
  const monday = shift(now, -((new Date(`${now}T12:00:00`).getDay() + 6) % 7));
  const list = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name, i) => { const day = shift(monday, i); return { name, day, n: days[day] || 0 }; });
  const total = list.reduce((sum, d) => sum + d.n, 0);
  return html`<a class="card week" href="#/profile" data-block="week">
    <span class="week-head"><strong>This week</strong><span>${total ? `${total} finished` : 'Finish one task to fill today'}</span></span>
    <span class="week-days">${list.map((d) => html`<span class="${d.n ? 'is-done' : ''} ${d.day === now ? 'is-today' : ''}">${d.name}<i>${d.n ? icon('check') : ''}</i><span class="sr-only">${d.n ? `${d.n} finished` : 'nothing finished'}</span></span>`)}</span></a>`;
}

// What an AI check gives, shown on the learner's own most common mistake once there is one.
function aiCard(own) {
  const { pro, left } = aiQuota();
  const fix = own || { original: 'He gave me many advices.', corrected: 'He gave me a lot of advice.' };
  return html`<section class="card ai-card" data-block="ai">
    <h2>${own ? 'A mistake from your writing' : 'See what to fix in your writing'}</h2>
    <p class="ai-fix"><del dir="ltr">${fix.original}</del><ins dir="ltr">${fix.corrected}</ins></p>
    <p>${own ? 'Write a new email and check that it is gone.' : 'Write one email in 7 minutes. AI marks the mistakes and shows how to fix them.'}</p>
    <a class="btn btn-primary" href="#/practice/writing_email">Write an email</a>
    <small>${pro ? 'Unlimited AI checks with your Pro' : left ? `${left} free AI check${left === 1 ? '' : 's'} left this week` : `${FREE_AI_PER_WEEK} new free AI checks on Monday`}</small></section>`;
}

// One task from each section, the least practised first; the main button and the AI card already have theirs.
function shortTasks(all, skip) {
  const count = (id) => all.filter((a) => a.task === id).length;
  const ids = SECS.map((s) => Object.keys(TASKS).filter((id) => TASKS[id].section === s && !skip.includes(id)).sort((a, b) => count(a) - count(b) || TASK_MINUTES[a] - TASK_MINUTES[b])[0]);
  return html`<div class="b-tasks" data-block="tasks"><h2>Short tasks</h2>
    <div class="card list">${ids.map((id) => listRow({ href: `#/practice/${id}`, ic: TASKS[id].section, title: TASKS[id].name, sub: SECTIONS[TASKS[id].section].name, value: `${TASK_MINUTES[id]}\u00a0min`, cls: `sec-${TASKS[id].section}` }))}</div></div>`;
}

function latest(all) {
  const list = all.map((a) => ({ a, band: attemptBand(a) })).filter((x) => x.band != null).slice(0, 3);
  return list.length ? html`<div class="b-latest" data-block="latest"><h2>Latest results <a href="#/history">See all</a></h2>
    <div class="card list">${list.map(({ a, band }) => listRow({ href: `#/report/${a.id}`, ic: SECTIONS[a.section] ? a.section : 'tests', title: TASKS[a.task]?.name || a.title, sub: fmtDate(a.ts), value: fmtBand(band), cls: `sec-${a.section}` }))}</div></div>` : '';
}

const testCard = (done) => html`<section class="card plan-card b-test" data-block="test">${icon('tests')}<p><strong>${done ? 'Practice tests' : 'Practice Test 1'}</strong>
  <span>${done ? 'Full tests or one section at a time' : 'All four sections and a score report, about 75 minutes'}</span></p><a class="btn btn-ghost" href="${done ? '#/tests' : '#/test/pt1'}">${done ? 'Open' : 'Start free'}</a></section>`;

// Phones only: on a computer all of these are in the menu on the left.
const TOOLS = [['drill', 'Listening Drill', 'Hear a sentence, type it'], ['leaders', 'Leaders', 'Who did the most this week'], ['flashcards', 'Flashcards', 'Words for the test'], ['official', 'ETS tests', 'Official tests, checked here']];
const tools = () => html`<div class="b-tools phone-only" data-block="tools"><h2>More ways to practice</h2>
  <div class="tiles">${TOOLS.map(([id, name, sub]) => html`<a class="card" href="#/${id}">${icon(id)}<strong>${name}</strong><small>${sub}</small></a>`)}</div></div>`;

export default function home(outlet) {
  const p = getPlan();
  const est = estimateSections();
  const bands = Object.fromEntries(SECS.map((s) => [s, est[s].band]));
  const date = p?.input?.testDate || settings().testDate;
  const left = date ? daysBetween(todayIso(), date) : -1;
  const all = attempts();
  const errors = errorStats(attempts({ kind: 'task' }));
  const open = SECS.find((s) => bands[s] == null) || weakest(bands);
  const due = Object.values(cardStates()).filter((c) => c.due <= Date.now()).length;
  const ended = proEnded(), ending = proEnding();

  mount(outlet, html`
    <section class="page home">
      <header class="head"><h1>Home</h1>${examSwitch('ibt')}
        <a class="btn head-pill" href="#/plan">${left >= 0 ? (left ? `${left} day${left === 1 ? '' : 's'} to your test` : 'Your test is today') : 'Set your test date'}</a></header>
      ${ended ? html`<section class="card ended-card">${ended}<a class="btn btn-primary" href="#/pro?buy=1&keepScroll=1">Get Pro again</a></section>` : ''}
      ${ending ? html`<section class="card ended-card"><p><strong>Your Pro ends on ${new Date(ending).toLocaleDateString(document.documentElement.lang)}.</strong> Add 30 days now, and the days you have left stay.</p><a class="btn btn-primary" href="#/pro?buy=1&keepScroll=1&from=ending">Add 30 days</a></section>` : ''}
      <div class="js-unpaid"></div>
      <div class="js-again"></div>
      ${resumeCards()}
      <div class="duo">
        ${mainDial(bands, nextStep(bands))}
        ${sectionDials(bands, SECS, (s) => (bands[s] == null ? first(s) : '#/practice'), 'Try it')}
        <section class="home-col">
          ${week()}
          ${aiCard(errors.types[0]?.examples[0])}
          ${errors.types.length ? html`<div class="b-mistakes" data-block="mistakes"><h2>Mistakes you repeat</h2>
          <div class="card list">${errors.types.slice(0, 3).map((t) => listRow({ href: '#/errors', ic: 'errors', title: ERROR_LABELS[t.type], sub: `${times(t.total)} in your last ${errors.responses === 1 ? 'text' : `${errors.responses} texts`}` }))}</div></div>` : ''}
          ${testCard(all.some((a) => a.kind === 'test'))}
        </section>
        <section class="home-col">
          <div class="b-plan ${p ? '' : 'is-late'}" data-block="plan">${today(p)}
          ${due ? html`<div class="card list">${listRow({ href: '#/flashcards', ic: 'flashcards', title: 'Flashcards', sub: `${due} to review today` })}</div>` : ''}</div>
          ${latest(all)}
          ${shortTasks(all, ['writing_email', PRACTICE_FOR[open][0]])}
        </section>
        ${tools()}
      </div>
    </section>`);
  askUnpaid(outlet.querySelector('.js-unpaid'));
  againRow(outlet.querySelector('.js-again'), 'ibt');
  if (document.documentElement.classList.contains('ny')) import('../ny-home.js').then((m) => m.default(outlet.querySelector('.page.home'))).catch(() => {}); // till 13 Jan
  on(outlet, 'click', '[data-block] a, a[data-block]', (e, a) => track('home_clicked', { block: a.closest('[data-block]').dataset.block }));
  if (!all.length) setTimeout(() => import('./practice-task.js').catch(() => {}), 1200); // warm up the exercises while they look
}
