// #/pro: a mountain hero (bands 1 to 6), then Free and Pro side by side with
// the buy form in the Pro column. One field takes both kinds of code: a Pro
// code (TP-…) turns Pro on here; a discount code goes to
// the Dodo checkout.
import { html, raw, mount, $, toast } from '../core/ui.js';
import { aiQuota, attempts, proCode, FREE_AI_PER_WEEK } from '../core/store.js';
import { redeemPro, rememberCheckout } from '../core/ai.js';
import { ready, currentUser, signIn, IN_APP } from '../core/account.js';
import { track } from '../core/track.js';
import { proEnded, askUnpaid, FREE_SETS, FREE_TESTS, FREE_MODULES, ALL_TESTS, ALL_MODULES, realName } from '../core/access.js';
import { proEnding } from '../core/ending.js';
import { OFFICIAL_TESTS } from '../data/official.js';
import { TASKS } from '../tasks/index.js';
import { boardUp } from '../core/board.js';
import { proFoot, drawRidge } from './pro-foot.js';

const MOUNTAIN = `<svg class="pro-mountain" viewBox="0 0 520 420" role="img" aria-label="A path climbing six ledges, from band 1 to a flag on band 6">
  ${[[40, 60], [110, 28], [180, 82], [250, 40], [350, 26], [500, 64], [70, 140], [215, 128], [390, 70]].map(([x, y], i) => `<circle class="pm-star" style="--i:${i}" cx="${x}" cy="${y}" r="${i % 3 ? 1.3 : 1.9}" fill="#fff"/>`).join('')}
  <path d="M0 420 L0 300 L60 230 L130 290 L210 170 L270 220 L370 110 L470 170 L520 120 L520 420 Z" fill="#0a2d55"/>
  <path d="M0 420 L120 250 L190 300 L300 120 L360 190 L440 40 L520 160 L520 420 Z" fill="#0b3a6e"/>
  <path d="M120 250 L0 420 L110 420 Z M300 120 L190 300 L190 420 L290 420 Z M440 40 L360 190 L360 420 L430 420 Z" fill="#000" opacity=".18"/>
  <path d="M440 40 L470 85 L455 80 L440 95 L425 78 L410 86 Z M300 120 L319 142 L309 138 L301 149 L293 139 L286 143 Z" fill="#fff" opacity=".9"/>
  <path d="M0 420 L90 330 L150 370 L250 230 L320 300 L420 140 L520 260 L520 420 Z" fill="#0f4a8a"/>
  <path d="M90 330 L0 420 L85 420 Z M250 230 L150 370 L150 420 L245 420 Z M420 140 L320 300 L320 420 L415 420 Z" fill="#000" opacity=".15"/>
  <path d="M420 140 L435 158 L426 155 L419 164 L412 155 L407 160 Z" fill="#fff" opacity=".85"/>
  <path class="pm-trail" d="M40 390 C120 380 120 330 170 320 S240 290 260 250 S330 220 340 180 S400 140 410 110 S430 70 440 52" fill="none" stroke="#00e2c5" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
  <g font-family="Unbounded, Manrope, sans-serif" font-size="15" font-weight="700" text-anchor="middle">
    ${[[40, 390, 1], [170, 320, 2], [260, 250, 3], [340, 180, 4], [410, 110, 5]].map(([x, y, n]) => `<g class="pm-step" style="--i:${n}; transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="16" fill="#031f42" stroke="${n > 3 ? '#00e2c5' : '#5b7da8'}" stroke-width="2"/><text x="${x}" y="${y + 5}" fill="#fff">${n}</text></g>`).join('')}
    <g class="pm-step pm-top" style="--i:6; transform-origin:440px 52px"><circle cx="440" cy="52" r="18" fill="#00e2c5"/><text x="440" y="57" fill="#031f42">6</text></g>
  </g>
  <path d="M440 34 L440 2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  <path class="pm-flag" d="M441 3 L476 12 L441 22 Z" fill="#00e2c5"/>
  <g class="pm-man" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M220 268 L227 264 L232 279 L224 282 Z" fill="#00e2c5" stroke="#00e2c5" stroke-width="2"/>
    <circle cx="236" cy="256" r="6" fill="#fff"/>
    <path d="M230 265 L222 284 M222 284 L217 302 M222 284 L232 281 L235 291 M230 267 L223 275"/>
    <path class="pm-arm" d="M230 267 L240 273 M241 266 L245 292" stroke-width="2.5"/>
  </g>
</svg>`;
// A real answer of our AI rater to a sample email, word for word (Dec 2026).
const EXAMPLE = html`<figure class="pro-example"><figcaption>Example: AI check of an email</figcaption>
  <p class="ai-fix"><del>I took all team to a small cafe</del><ins>I took the whole team to a small cafe</ins></p>
  <p>'Team' needs a determiner; 'all team' is not standard English.</p></figure>`;
// One lunch against 30 days. "Burger meal", not "burger": in India or Indonesia one burger costs less than Pro, and in Indonesia the meal does too ($3.25), so "in most countries"
// (sources: assets/social/burger-price/README.md, Dec 2026).
// The styles travel with the markup: a tab opened before this release gets this file but keeps its old app.css.
const LUNCH = `<style>
.pro-lunch { flex: 1 1 380px; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; color: #031f42; padding-top: 34px; }
.pro-lunch p { color: inherit; font-size: 1rem; line-height: 1.35; max-width: none; }
.pl-half { border-radius: 22px; padding: 18px; display: flex; flex-direction: column; min-height: 330px; }
.pl-meal { background: #fff; }
.pl-month { background: #00e2c5; }
.pl-meal img { width: 118%; max-width: none; height: 200px; object-fit: contain; margin: -50px -9% 0; transform: rotate(-5deg); filter: drop-shadow(0 12px 14px rgba(3, 31, 66, .25)); }
.pl-dots { height: 150px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; align-content: center; justify-items: center; }
.pl-dots i { width: 100%; max-width: 22px; aspect-ratio: 1; border-radius: 50%; background: #031f42; }
.pro-lunch .pl-big { font-size: clamp(1.7rem, 3vw, 2.3rem); font-weight: 800; letter-spacing: -.03em; word-spacing: .12em; line-height: 1.1; margin: .2rem 0 .5rem; }
.pro-lunch .pl-pay { margin-top: auto; font-weight: 700; }
.pro-lunch .pl-src { grid-column: 1 / -1; font-size: .86rem; color: #9fb3cf; }
@media (max-width: 760px) {
  .pro-lunch { flex-basis: 100%; gap: 10px; padding-top: 14px; margin-top: -8px; }
  .pl-half { padding: 14px; min-height: 240px; }
  .pl-meal img { height: 140px; margin-top: -28px; }
  .pl-dots { height: 112px; gap: 6px; }
}
</style><div class="pro-lunch">
  <div class="pl-half pl-meal"><img src="/assets/pro-burger.webp" width="520" height="415" alt=""><p>Burger meal</p><p class="pl-big">1 lunch</p><p class="pl-pay">More than $3.99 in most countries</p></div>
  <div class="pl-half pl-month"><div class="pl-dots" aria-hidden="true">${'<i></i>'.repeat(30)}</div><p>6climb Pro</p><p class="pl-big">30 days</p><p class="pl-pay">$3.99,<br>paid once</p></div>
  <p class="pl-src">Burger meal: burger, fries and a drink. Prices from Numbeo, December 2026.</p>
</div>`;
const REFUND = 'Not for you? Full refund within 3 days of paying.'; // the promise from FAQ, next to both buttons
const FAQ = [
  ['Will it charge me again?', 'No. One payment for 30 days. Nothing renews; when it ends, the free plan stays.'],
  ['Can I get my money back?', 'Yes, within 3 days of paying. Write to hello@6climb.com with the payment ID from your invoice, and we return everything you paid.'],
  ['Which cards work?', 'Visa and Mastercard from most banks, plus Apple Pay and Google Pay. Cards issued in Russia are not accepted by our payment provider.'],
  ['Is the AI score my real TOEFL score?', 'No. It is a practice estimate against the ETS criteria, made to show your repeating mistakes. Only ETS gives official scores.'],
  ['Can I use Pro on my phone too?', 'Yes. After you pay, press “Save Pro to my Google account”, then sign in with the same account on any device; your progress comes along. No Google account? Type your Pro code on the other device.'],
  ['I paid, but Pro is not on', 'Open 6climb in the browser you paid from: it finds your payment by itself. In another browser, type the payment ID (it starts with pay_) from your invoice in the promo field. Still no Pro? Write to hello@6climb.com.'],
  ['I already have a code', 'Type it in the promo field: a Pro code turns Pro on at once, a discount code is applied at checkout.'],
];

// Pro lives in the browser that paid, so a new browser asks for money again, and a second payment there adds almost no days (Dec 2026).
// The styles travel with the markup, like LUNCH.
const had = (user) => html`${raw(`<style>
.pro-had { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; margin: 0; font-size: .95rem; color: #c9d6e8; }
.pro-had .link-btn { min-height: 44px; font-size: inherit; font-weight: 600; color: #fff; }
</style>`)}<div class="pro-had"><span>${user ? 'Already paid? This account has no Pro.' : 'Already paid?'}</span>${user || IN_APP ? '' : html`<button class="link-btn js-had-google" type="button">Sign in with Google</button>`}<button class="link-btn js-had-code" type="button">Enter your code</button></div>`;

// Fade cards in as they scroll into view and count the price up once.
// Skipped entirely for people who ask the system for less motion.
function reveal(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
    const c = e.target.querySelector('.js-count');
    if (c) {
      const to = Number(c.dataset.to); const t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / 900); c.textContent = `$${(to * (1 - (1 - k) ** 3)).toFixed(2)}`; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  }), { threshold: 0.2 });
  root.querySelectorAll('.pro-col, .pro-faq').forEach((el) => { el.classList.add('pro-rise'); io.observe(el); });
}
const YES = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--good-soft)"/><path d="M7.5 12.5l3 3 6-7" fill="none" stroke="var(--good)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--surface-2)"/><rect x="8" y="11" width="8" height="6" rx="1.5" fill="none" stroke="var(--muted)" stroke-width="1.8"/><path d="M9.8 11V9.5a2.2 2.2 0 0 1 4.4 0V11" fill="none" stroke="var(--muted)" stroke-width="1.8"/></svg>';
const PRO_YES = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#00e2c5"/><path d="M7.5 12.5l3 3 6-7" fill="none" stroke="#031f42" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// #/pro?task=…: what Pro opens for the task the visitor came from. Any other value gives the usual page.
// 5 people came from "You have done every free set" and left in 3–12 seconds: the page never named their sets (Dec 2026).
export async function taskOffer(task) {
  if (!Object.hasOwn(TASKS, String(task))) return null;
  try {
    const { BANK } = await import('../../content/bank.js');
    const locked = BANK[task].slice(FREE_SETS);
    const all = Object.values(BANK).reduce((n, sets) => n + sets.length - FREE_SETS, 0);
    const names = [...new Set(locked.map(realName))].filter(Boolean).slice(0, 4);
    return { name: TASKS[task].name, more: locked.length, others: all - locked.length, next: locked[0].id, names: names.length > 2 ? names : [] };
  } catch { return null; } // the sets did not load: the page must still sell
}
const FROM = ['sets_done', 'locked_set', 'unlock', 'after_ai', 'ai_limit', 'report', 'unpaid', 'ending', 'itp2', 'balloon']; // the links that lead here
const LOCKED = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const WANTED = 'tp3:wanted'; // the task whose sets the buyer came for: the checkout forgets it
const wanted = (task) => { try { if (task !== undefined) localStorage.setItem(WANTED, task); return localStorage.getItem(WANTED) || ''; } catch { return ''; } };

export default async function proView(outlet, params, query) {
  // Return from the Dodo checkout: /api/pro sends the buyer here with ?pro=<code>.
  let note = '';
  let on = query.on; // the code that has just turned Pro on: typed in the form below, or brought by the link
  if (query.promo === 'invalid') note = html`<p class="notice">This promo code was not found or has expired. Check the spelling, or buy without a code.</p>`;
  else if (query.pro === 'failed') note = html`<p class="notice">The payment did not go through, so Pro is not on. Your bank may have declined it, or it was cancelled. Try again or use another card.</p>`;
  else if (query.pro === 'refunded') note = html`<p class="notice">This payment was refunded, so it no longer gives Pro. If that is a mistake, write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>.</p>`;
  else if (query.pro === 'unknown') note = html`<p class="notice">We could not find this payment ID. Copy it from your invoice exactly as it is written there, or write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>.</p>`;
  else if (query.pro === 'pending') {
    const pid = /^pay_\w{4,60}$/.test(query.pid || '') ? query.pid : '';
    note = html`<p class="notice">Payment is not confirmed yet. ${pid ? html`Wait a minute, then <a href="/api/pro?payment_id=${pid}">check again</a>.` : 'Reload this page in a minute.'} If nothing changes, write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>${pid ? html` and mention <code>${pid}</code>` : ''}.</p>`;
  }
  else if (query.pro) {
    try {
      on = await redeemPro(query.pro);
      rememberCheckout();
      history.replaceState(null, '', '#/pro'); // the code is a credential: keep it out of the address bar
    } catch (err) {
      if (err.used) history.replaceState(null, '', '#/pro');
      note = err.used ? html`<p class="notice">${err.message} Pro is $3.99 for 30 days, one payment.</p>` : html`<p class="notice">${err.message} Your code: <code>${query.pro}</code>. Write to <a href="mailto:hello@6climb.com">hello@6climb.com</a> with this code.</p>`;
    }
  }
  const saved = await ready;
  const user = currentUser();
  const q = aiQuota();
  // Pro is new here: one next step instead of the price page. On a phone the old message sat under
  // the bottom menu, and none of the 3 browsers with a code did a task after it (Dec 2026).
  if (on) {
    // No task from the paywall: the one practised last. A buyer who only did Speaking was told to
    // write an email and started nothing (29 Dec 2026).
    const task = wanted() || attempts().find((a) => TASKS[a.task])?.task;
    const bought = await taskOffer(task);
    mount(outlet, html`
      <section class="page narrow">
        <div class="card pro-on" role="status">
          <h1>Pro is on</h1>
          <p>Every set and test is open until ${new Date(q.proUntil).toLocaleDateString(document.documentElement.lang)}.</p>
          ${bought ? html`<p><strong>${bought.more} more ${bought.name} sets are open.</strong></p>
          <a class="btn btn-primary" href="#/practice/${task}?set=${encodeURIComponent(bought.next)}">Start the next set</a>` : html`<p><strong>Start with one email.</strong> The AI rater scores it and explains your mistakes. 7 minutes.</p>
          <a class="btn btn-primary" href="#/practice/writing_email">Write an email</a>`}
          <div class="pro-on-code small">
            <p>${saved ? 'Saved to your Google account: sign in with it on your phone to use Pro there. Backup code:' : IN_APP ? 'Copy this code. To use Pro outside this app, open 6climb.com/app#/pro in Safari or Chrome and type it in the promo field:' : 'Keep this code, it turns Pro on in any browser:'} <code>${on}</code></p>
            ${user || IN_APP ? '' : html`<button class="btn btn-ghost btn-sm js-save-pro" type="button">Save Pro to my Google account</button>`}
          </div>
        </div>
      </section>`);
    window.scrollTo(0, 0);
    $('.js-save-pro', outlet)?.addEventListener('click', () => signIn('#/pro').catch((err) => toast(err.message, 'error')));
    return;
  }
  const offer = q.pro ? null : await taskOffer(query.task);
  let from = FROM.includes(query.from) ? query.from : '';
  const ending = proEnding();
  if (!q.pro || ending) track('pro_shown', { from, task: offer ? query.task : '' });
  const free = [
    [`First ${FREE_SETS} sets of each of the 12 task types`, true],
    [`Mock test ${FREE_TESTS} and answer sheets for all ${OFFICIAL_TESTS.length} ETS tests`, true],
    [`First ${FREE_MODULES} modules of the writing course`, true],
    [`${FREE_AI_PER_WEEK} AI checks a week`, true],
    ['Error tracker and Listening Drill', true],
    ['Mock tests 2 and 3', false],
    ['Unlimited AI checks', false],
  ];
  const pro = [
    'Every set of all 12 task types',
    'All three TOEFL iBT mock tests',
    'TOEFL ITP Practice Test 2: 140 questions',
    `All ${ALL_MODULES} modules of the writing course`,
    'Unlimited AI checks with corrections',
    ...(boardUp() ? ['Eight balloon designs for the Leaders page'] : []),
    'Nothing renews: it ends after 30 days',
  ];

  const freeCol = html`<article class="pro-col pro-free">
          <header><h2>Free</h2><span class="pro-price">$0</span></header>
          <ul>${free.map(([t, on]) => html`<li class="${on ? '' : 'is-off'}">${raw(on ? YES : NO)}<span>${t}</span></li>`)}</ul>
          <a class="${q.pro ? 'btn btn-ghost' : 'pro-keep'}" href="#/practice">Keep practising free</a>
        </article>`;

  mount(outlet, html`
    <section class="pro-page">
      ${note}
      <div class="js-unpaid"></div>
      <div class="pro-hero ${offer ? 'has-sets' : ''}">
        <div class="pro-hero-text">
          <p class="pro-kicker">6climb Pro</p>
          ${offer ? html`<h1 class="pro-sets">${offer.more} more ${offer.name} sets</h1>
          <p>Pro opens them now, plus ${offer.others} other sets and unlimited AI checks.</p>` : q.pro ? html`<h1>Climb all six.<br>Nothing locked.</h1>
          <p>Every set, every test, the whole course and AI checks with no weekly limit.</p>` : html`<h1>One lunch<br>or 30 days?</h1>
          <p>Pro opens every set, all three mock tests and AI checks with no weekly limit.</p>`}
          ${q.pro ? html`<p class="pro-active">Pro is active until ${new Date(q.proUntil).toLocaleDateString(document.documentElement.lang)}.</p><a class="btn pro-cta" href="#/practice/writing_email">Write an email</a>`
            : html`${proEnded()}<div class="pro-cta-row"><button class="btn pro-cta js-jump" type="button">Get Pro · $3.99</button>
              ${offer ? html`<span class="pro-terms">30 days, one payment, nothing renews</span></div>
              <p class="pro-anchor">The checkout may show the price in your currency.</p>
              <p class="pro-anchor">${REFUND}</p>
              ${/^writing_(email|discussion)$/.test(query.task) ? EXAMPLE : offer.names.length ? html`<div class="pro-next"><p>Some of the sets inside</p><ul>${offer.names.map((t) => html`<li>${raw(LOCKED)}<span>${t}</span></li>`)}</ul><p>+${offer.more - offer.names.length} more</p></div>` : ''}` : html`</div>
              <p class="pro-anchor">One payment, nothing renews. The checkout may show the price in your currency.</p>
              <p class="pro-anchor">${REFUND}</p>`}${had(user)}`}
        </div>
        ${raw(q.pro || offer ? MOUNTAIN : LUNCH)}
      </div>
      <div class="pro-duel">
        ${q.pro ? freeCol : ''}
        <article class="pro-col pro-paid" id="pro-buy">
          <span class="pro-badge">Before your test</span>
          <header><h2>Pro</h2><span class="pro-price"><span class="js-count" data-to="3.99">$3.99</span> <small>/ 30 days</small></span></header>
          <ul>${pro.map((t) => html`<li>${raw(PRO_YES)}<span>${t}</span></li>`)}</ul>
          ${q.pro || offer ? '' : EXAMPLE}
          ${q.pro ? html`<p class="pro-active">Active until ${new Date(q.proUntil).toLocaleDateString(document.documentElement.lang)}.</p>${ending ? html`<p>Add 30 days now, and the days you have left stay.</p>` : ''}` : ''}
          ${q.pro && !ending ? '' : html`
          <form class="js-buy" autocomplete="off">
            <label class="field"><span>Promo code (optional)</span>
              <input name="code" type="text" spellcheck="false" autocomplete="off"></label>
            <button class="btn pro-cta" type="submit">${ending ? 'Add 30 days · $3.99' : 'Get Pro · $3.99'}</button>
            <p class="small">${REFUND}</p>
            ${q.pro ? '' : had(user)}
            <p class="small">${user ? `Signed in as ${user.email}: Pro will be saved to this account.` : 'No sign-up needed. After paying you can save Pro to your Google account to use it on your phone and laptop.'} One card payment through Dodo Payments, no subscription.</p>
            <p class="pro-pay">${['Visa', 'Mastercard', 'Apple Pay', 'Google Pay'].map((p) => html`<span>${p}</span>`)}</p>
          </form>`}
        </article>
        ${q.pro ? '' : freeCol}
      </div>
      <section class="pro-faq">
        <h2>Questions</h2>
        ${FAQ.map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}
      </section>
      ${q.pro ? '' : html`<div class="pro-sticky"><span><strong>$3.99 · 30 days</strong><small>One payment, nothing renews</small></span><button class="btn pro-cta js-jump" type="button">Get Pro</button></div>`}
      ${proFoot(q.pro)}
    </section>`);
  reveal(outlet);
  drawRidge(outlet);
  // Back from the checkout this page is the first one the buyer sees. Finish opens the checkout at once:
  // its link may be the address that is already open.
  const unpaid = $('.js-unpaid', outlet);
  unpaid.addEventListener('click', (e) => {
    if (!e.target.closest('.btn-primary')) return;
    e.preventDefault();
    from = 'unpaid';
    $('.js-buy button', outlet).click();
  });
  if (!query.pro || query.pro === 'failed') askUnpaid(unpaid);
  if (query.buy && !unpaid.firstElementChild) $('#pro-buy', outlet)?.scrollIntoView(); // from "Pro ended" on Home: straight to the payment form

  // Every Get Pro opens the checkout: a button that only scrolled to the form looked broken (Dec 2026).
  const lock = (off) => outlet.querySelectorAll('button.pro-cta').forEach((b) => { b.disabled = off; });
  outlet.querySelectorAll('.js-jump').forEach((b) => b.addEventListener('click', () => $('.js-buy button', outlet).click()));
  outlet.querySelectorAll('.js-had-google').forEach((b) => b.addEventListener('click', () => {
    track('already_paid', { how: 'google' });
    signIn('#/pro').catch((err) => toast(err.message, 'error'));
  }));
  outlet.querySelectorAll('.js-had-code').forEach((b) => b.addEventListener('click', () => {
    track('already_paid', { how: 'code' });
    const field = $('.js-buy [name=code]', outlet);
    field.placeholder = 'TP-… / pay_…'; // a Pro code or the payment ID from the invoice
    field.focus();
  }));
  $('.js-buy', outlet)?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    let code = String(new FormData(e.target).get('code')).trim();
    if (/^tp-/i.test(code)) { // Pro code: its signature is case-sensitive, so keep it as typed
      code = `TP-${code.slice(3)}`;
      btn.disabled = true;
      wanted(offer ? query.task : ''); // not the task of an earlier, unpaid checkout
      try {
        proView(outlet, params, { on: await redeemPro(code) });
      } catch (err) {
        btn.disabled = false;
        toast(err.message, 'error');
      }
      return;
    }
    if (/^pay_\w{4,60}$/i.test(code)) { location.href = `/api/pro?payment_id=pay_${code.slice(4)}`; return; }
    code = code.toUpperCase();
    if (code && !/^[A-Z0-9]{3,20}$/.test(code)) return toast('This promo code is not valid.', 'error');
    lock(true);
    track('buy_clicked', { signed_in: !!currentUser(), promo: !!code, from });
    wanted(offer ? query.task : '');
    // No sign-in before paying: 4 of 4 buyers left at that step (Dec 2026). Pro
    // comes back as a code on this device and can be saved to an account after.
    try {
      const { url, session } = await (await fetch(`/api/pro?buy=1&json=1${code ? `&code=${code}` : ''}${ending ? `&have=${encodeURIComponent(proCode())}` : ''}`)).json();
      // The page may already be at ?promo=invalid: going there again changes nothing, so say it here.
      if (url.endsWith('?promo=invalid')) { lock(false); return toast('This promo code was not found or has expired. Check the spelling, or buy without a code.', 'error'); }
      if (url.startsWith('https:')) { // a real checkout, not FREE14 or a wrong promo code
        rememberCheckout(session);
        track('checkout_opened', { signed_in: !!currentUser() });
      }
      window.addEventListener('pageshow', () => { lock(false); askUnpaid(unpaid); unpaid.firstElementChild?.scrollIntoView({ block: 'center' }); }, { once: true }); // Back from the checkout
      if (url.startsWith('/')) lock(false);
      location.href = url;
    } catch {
      lock(false);
      toast('Could not open the checkout. Please try again in a minute.', 'error');
    }
  });
}
