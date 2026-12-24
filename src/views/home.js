// Home: the score dial, one next step, four sections, today's plan and the mistakes that come back.
import { html, mount, icon, listRow } from '../core/ui.js';
import { attempts, plan as getPlan, settings, cards as cardStates } from '../core/store.js';
import { overallBand, fmtBand } from '../core/scoring.js';
import { itemDone, planItemHref, todayIso, daysBetween } from '../core/planner.js';
import { proEnded } from '../core/access.js';
import { SECTIONS, TASKS } from '../tasks/index.js';
import { estimateSections, sectionDials, mainDial, goalBand, weakest, PRACTICE_FOR } from './estimates.js';
import { errorStats, ERROR_LABELS } from './errors.js';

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

export default function home(outlet) {
  const p = getPlan();
  const est = estimateSections();
  const bands = Object.fromEntries(SECS.map((s) => [s, est[s].band]));
  const date = p?.input?.testDate || settings().testDate;
  const left = date ? daysBetween(todayIso(), date) : -1;
  const errors = errorStats(attempts({ kind: 'task' }));
  const due = Object.values(cardStates()).filter((c) => c.due <= Date.now()).length;
  const ended = proEnded();

  mount(outlet, html`
    <section class="page home">
      <header class="head"><h1>Home</h1>
        <a class="btn head-pill" href="#/plan">${left >= 0 ? (left ? `${left} day${left === 1 ? '' : 's'} to your test` : 'Your test is today') : 'Set your test date'}</a></header>
      ${ended ? html`<section class="card ended-card">${ended}<a class="btn btn-primary" href="#/pro?buy=1&keepScroll=1">Get Pro again</a></section>` : ''}
      <div class="duo">
        ${mainDial(bands, nextStep(bands))}
        ${sectionDials(bands, SECS, (s) => (bands[s] == null ? first(s) : '#/practice'), 'Try it')}
        <div>${today(p)}
          ${due ? html`<div class="card list">${listRow({ href: '#/flashcards', ic: 'flashcards', title: 'Flashcards', sub: `${due} to review today` })}</div>` : ''}</div>
        ${errors.types.length ? html`<div><h2>Mistakes you repeat</h2>
          <div class="card list">${errors.types.slice(0, 3).map((t) => listRow({ href: '#/errors', ic: 'errors', title: ERROR_LABELS[t.type], sub: `${times(t.total)} in your last ${errors.responses === 1 ? 'text' : `${errors.responses} texts`}` }))}</div></div>` : ''}
      </div>
    </section>`);
  if (!attempts().length) setTimeout(() => import('./practice-task.js').catch(() => {}), 1200); // warm up the exercises while they look
}
