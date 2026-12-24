// The learner's own page: streak, totals and 3 months of practice days, one square a day.
import { html, raw, mount, $, $$, icon, listRow } from '../core/ui.js';
import { attempts, load, settings, updateSettings, plan as getPlan } from '../core/store.js';
import { BANDS, fmtBand } from '../core/scoring.js';
import { isPro } from '../core/access.js';
import { goalBand } from './estimates.js';
import { activity, streak, iso, shift } from '../core/streak.js';
import { ready, currentUser } from '../core/account.js';
import { TASKS } from '../tasks/index.js';
import { shareStreak } from './after-task.js';
import { AWARDS, draw as medal, stats, newAwards } from '../core/awards.js';
import signInWindow from './sign-in.js';

const WEEKS = 13; // about 3 months
const level = (n) => (n === undefined ? 0 : n === 0 ? 1 : n < 3 ? 2 : n < 6 ? 3 : 4);
const fmt = (day, opts) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', opts);
const nice = (day) => fmt(day, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function calendar(days) {
  const today = iso(new Date());
  const monday = shift(today, -((new Date(`${today}T12:00:00`).getDay() + 6) % 7));
  const start = shift(monday, -7 * (WEEKS - 1));
  let month = '';
  const months = [], cells = [];
  for (let w = 0; w < WEEKS; w++) {
    const first = shift(start, w * 7);
    const m = fmt(first, { month: 'short' });
    if (m !== month) months.push({ w, m });
    month = m;
    for (let d = 0; d < 7; d++) {
      const day = shift(first, d);
      if (day > today) break;
      const n = days[day];
      const what = n === undefined ? 'no visit' : n ? `${n} done` : 'opened the app';
      cells.push(html`<i class="sq sq-${level(n)} ${day === today ? 'is-today' : ''}" data-day="${day}" style="--w:${w}" title="${nice(day)}: ${what}"></i>`);
    }
  }
  // A month that starts right before the next one has no room for its name.
  const shown = months.filter((x, i) => (months[i + 1]?.w ?? WEEKS) - x.w >= 2);
  return html`<div class="cal-scroll" tabindex="0" role="group" aria-label="The last 3 months: ${plural(Object.keys(days).filter((k) => k >= start).length, 'day')} on 6climb">
    <div class="cal" aria-hidden="true"><div class="cal-months">${shown.map((x) => html`<span style="grid-column:${x.w + 1}">${x.m}</span>`)}</div>
    <div class="cal-days"><span>Mon</span><span>Wed</span><span>Fri</span></div><div class="cal-grid">${cells}</div></div></div>`;
}

export default function profile(outlet) {
  let open = false;
  function draw() {
    const days = activity();
    const s = streak(days);
    newAwards(); // counts what is earned by now; main.js shows it
    const got = load().awards, work = stats(load(), days), all = AWARDS.flatMap(([, list]) => list);
    const user = currentUser();
    const meta = user?.user_metadata || {};
    const name = settings().name || meta.full_name || meta.name || '';
    const since = Object.keys(days).sort()[0];
    mount(outlet, html`
      <section class="page profile">
        <header class="head"><h1>Me</h1></header>
        ${user ? html`<div class="card me">
            ${meta.avatar_url ? html`<img class="me-pic" src="${meta.avatar_url}" alt="" width="58" height="58" referrerpolicy="no-referrer">` : html`<span class="me-pic" aria-hidden="true">${(name || user.email)[0].toUpperCase()}</span>`}
            <div><input class="me-name js-name" aria-label="Your name" maxlength="40" placeholder="Add your name" value="${name}" autocomplete="off" spellcheck="false">
              <p class="muted small">${user.email}</p></div></div>`
          : html`<button class="card me js-sign-in" type="button"><span class="me-pic">${icon('profile')}</span><span class="li-text"><strong>Sign in</strong><small>Keep your scores on every device</small></span>${icon('go')}</button>`}
        <div class="card list">
          ${getPlan() ? listRow({ href: '#/plan', ic: 'tests', title: 'Goal score', value: fmtBand(goalBand()) })
            : html`<label class="li">${icon('tests')}<span class="li-in"><span class="li-text">Goal score</span><select class="js-goal" aria-label="Goal score">${BANDS.filter((b) => b >= 3).map((b) => html`<option value="${b}" ${b === goalBand() ? 'selected' : ''}>${b.toFixed(1)}</option>`)}</select></span></label>`}
          <button class="li js-days" type="button" aria-expanded="${open}">${icon('flame')}<span class="li-in"><span class="li-text">Days in a row</span><span class="li-val">${s.current}</span>${icon('go')}</span></button>
        </div>
        <div class="card list">${listRow({ href: '#/pro', ic: 'star', title: '6climb Pro', value: isPro() ? 'On' : '$2.99' })}</div>
        <div class="card list">
          ${listRow({ href: '#/settings', ic: 'settings', title: 'Settings' })}
          ${listRow({ href: '#/criteria', ic: 'criteria', title: 'Scoring criteria' })}
          ${listRow({ href: '#/help', ic: 'help', title: 'Help', cls: $('.nav .has-dot') ? 'has-dot' : '' })}
        </div>

        <div class="js-days-more" ${open ? '' : 'hidden'}>
        <section class="card me-streak">
          <dl class="me-stats">
            <div><dt>Longest run</dt><dd>${plural(s.longest, 'day')}</dd></div>
            <div><dt>Days on 6climb</dt><dd>${s.total}</dd></div>
            <div><dt>Tasks and tests</dt><dd>${attempts().length}</dd></div>
            ${since ? html`<div><dt>On 6climb since</dt><dd>${fmt(since, { month: 'short', year: 'numeric' })}</dd></div>` : ''}
          </dl>
          <button class="btn btn-ghost js-share-streak" type="button">Share my streak</button>
        </section>

        <section class="card">
          <h2>Last 3 months</h2>
          ${calendar(days)}
          <div class="cal-foot">
            <p class="small js-day" aria-live="polite">Tap a square to see that day.</p>
            <p class="small muted cal-key"><span>Opened</span>${[1, 2, 3, 4].map((l) => html`<i class="sq sq-${l}"></i>`)}<span>6+ tasks</span></p>
          </div>
        </section>

        <section class="card">
          <h2>Achievements <span class="muted">${all.filter((a) => got[a.id]).length} of ${all.length}</span></h2>
          <div class="awards">${AWARDS.map(([title, list]) => html`<div><h3>${title}</h3><ol>${list.map((a) => {
            const [n, need] = a.pr(work), at = Math.abs(got[a.id] || 0);
            return html`<li>${at
              ? html`<button type="button" data-award="${a.id}">${raw(medal(a))}<strong>${a.n}</strong><span>${a.t}</span></button>`
              : html`<div class="is-locked">${raw(medal(a))}<strong>${a.n}</strong><span>${a.t}</span>${need > 1 ? html`<i class="award-bar"><i style="width:${Math.min(100, n / need * 100)}%"></i></i><span>${Math.min(n, need)} of ${need}</span>` : ''}</div>`}</li>`;
          })}</ol></div>`)}</div>
        </section>
        </div>
      </section>`);

    const showToday = () => { const box = $('.cal-scroll', outlet); box.scrollLeft = box.scrollWidth; }; // today is on the right
    showToday();
    $('.js-name', outlet)?.addEventListener('change', (e) => updateSettings({ name: e.target.value.trim() }));
    $('.js-name', outlet)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
    $('.js-sign-in', outlet)?.addEventListener('click', () => signInWindow());
    $('.js-goal', outlet)?.addEventListener('change', (e) => updateSettings({ targetBand: Number(e.target.value) }));
    $('.js-days', outlet).addEventListener('click', (e) => { open = !open; $('.js-days-more', outlet).hidden = !open; e.currentTarget.setAttribute('aria-expanded', open); if (open) { showToday(); $('.js-days-more', outlet).scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } });
    $('.js-share-streak', outlet).addEventListener('click', () => shareStreak(s.current));
    $('.awards', outlet).addEventListener('click', async (e) => {
      const id = e.target.closest('[data-award]')?.dataset.award;
      if (id) (await import('./streak.js')).showAwards([{ ...all.find((a) => a.id === id), fresh: false }]);
    });
    $('.cal-grid', outlet).addEventListener('click', (e) => {
      const day = e.target.dataset.day;
      if (!day) return;
      $$('.is-picked', outlet).forEach((x) => x.classList.remove('is-picked'));
      e.target.classList.add('is-picked');
      const count = {};
      attempts().filter((a) => iso(new Date(a.ts)) === day).forEach((a) => {
        const t = a.kind === 'test' ? a.title : TASKS[a.task]?.name || a.title;
        count[t] = (count[t] || 0) + 1;
      });
      const list = Object.entries(count).map(([t, c]) => (c > 1 ? `${t} ×${c}` : t)).join(', ');
      const n = days[day];
      mount($('.js-day', outlet), html`<strong>${nice(day)}</strong>: ${list || (n === undefined ? 'no visit' : n ? 'lesson or listening drill' : 'opened the app, no tasks')}`);
    });
  }
  draw();
  const before = currentUser();
  ready.then((u) => { if (u && u !== before && outlet.isConnected) draw(); });
}
