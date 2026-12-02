// #/pro: a mountain hero (bands 1 to 6), then Free and Pro side by side with
// the buy form in the Pro column. One field takes both kinds of code: a Pro
// code (TP-…) turns Pro on here; a discount code (CLIMB35, NARRLY…) goes to
// the Dodo checkout.
import { html, raw, mount, $, toast } from '../core/ui.js';
import { aiQuota, FREE_AI_PER_WEEK } from '../core/store.js';
import { redeemPro } from '../core/ai.js';
import { FREE_SETS, FREE_TESTS, FREE_OFFICIAL, FREE_MODULES } from '../core/access.js';
import { OFFICIAL_TESTS } from '../data/official.js';
import { TESTS } from '../../content/index.js';
import { COURSE } from '../../content/course/index.js';

const MOUNTAIN = `<svg class="pro-mountain" viewBox="0 0 520 420" role="img" aria-label="A path climbing six ledges, from band 1 to a flag on band 6">
  <path d="M0 420 L120 250 L190 300 L300 120 L360 190 L440 40 L520 160 L520 420 Z" fill="#0b3a6e"/>
  <path d="M0 420 L90 330 L150 370 L250 230 L320 300 L420 140 L520 260 L520 420 Z" fill="#0f4a8a"/>
  <path d="M440 40 L470 85 L455 80 L440 95 L425 78 L410 86 Z" fill="#fff" opacity=".9"/>
  <path d="M40 390 C120 380 120 330 170 320 S240 290 260 250 S330 220 340 180 S400 140 410 110 S430 70 440 52" fill="none" stroke="#00e2c5" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
  <g font-family="Unbounded, Manrope, sans-serif" font-size="15" font-weight="700" text-anchor="middle">
    ${[[40, 390, 1], [170, 320, 2], [260, 250, 3], [340, 180, 4], [410, 110, 5]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="16" fill="#031f42" stroke="${n > 3 ? '#00e2c5' : '#5b7da8'}" stroke-width="2"/><text x="${x}" y="${y + 5}" fill="#fff">${n}</text>`).join('')}
    <circle cx="440" cy="52" r="18" fill="#00e2c5"/><text x="440" y="57" fill="#031f42">6</text>
  </g>
  <path d="M440 34 L440 2" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  <path d="M441 3 L476 12 L441 22 Z" fill="#00e2c5"/>
</svg>`;
const YES = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--good-soft)"/><path d="M7.5 12.5l3 3 6-7" fill="none" stroke="var(--good)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--surface-2)"/><rect x="8" y="11" width="8" height="6" rx="1.5" fill="none" stroke="var(--muted)" stroke-width="1.8"/><path d="M9.8 11V9.5a2.2 2.2 0 0 1 4.4 0V11" fill="none" stroke="var(--muted)" stroke-width="1.8"/></svg>';
const PRO_YES = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#00e2c5"/><path d="M7.5 12.5l3 3 6-7" fill="none" stroke="#031f42" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export default async function proView(outlet, params, query) {
  // Return from the Dodo checkout: /api/pro sends the buyer here with ?pro=<code>.
  let note = '';
  if (query.promo === 'invalid') note = html`<p class="notice">This promo code was not found or has expired. Check the spelling, or buy without a code.</p>`;
  else if (query.pro === 'pending') {
    const pid = /^pay_\w{4,60}$/.test(query.pid || '') ? query.pid : '';
    note = html`<p class="notice">Payment is not confirmed yet. ${pid ? html`Wait a minute, then <a href="/api/pro?payment_id=${pid}">check again</a>.` : 'Reload this page in a minute.'} If nothing changes, write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>${pid ? html` and mention <code>${pid}</code>` : ''}.</p>`;
  }
  else if (query.pro) {
    try {
      await redeemPro(query.pro);
      note = html`<p class="notice good">Pro is on. Your code: <code>${query.pro}</code>. Save it: enter it here on another device to turn Pro on there.</p>`;
      history.replaceState(null, '', '#/pro'); // the code is a credential: keep it out of the address bar
    } catch (err) {
      note = html`<p class="notice">${err.message} Your code: <code>${query.pro}</code>. Write to <a href="mailto:hello@6climb.com">hello@6climb.com</a> with this code.</p>`;
    }
  }
  const q = aiQuota();
  const free = [
    [`First ${FREE_SETS} sets of each of the 12 task types`, true],
    [`Mock test ${FREE_TESTS} and ETS practice test ${FREE_OFFICIAL}`, true],
    [`First ${FREE_MODULES} course modules`, true],
    [`${FREE_AI_PER_WEEK} AI checks a week`, true],
    [`The other mock tests and ${OFFICIAL_TESTS.length - FREE_OFFICIAL} more ETS tests`, false],
    ['Unlimited AI checks', false],
  ];
  const pro = [
    'Every set of all 12 task types',
    `All ${TESTS.length} mock tests and all ${OFFICIAL_TESTS.length} ETS tests`,
    `All ${COURSE.length} course modules`,
    'Unlimited AI checks with corrections',
    'Error tracker and Listening Drill',
    'Nothing renews: it ends after 30 days',
  ];

  mount(outlet, html`
    <section class="pro-page">
      <div class="pro-hero">
        <div class="pro-hero-text">
          <p class="pro-kicker">6climb Pro</p>
          <h1>Climb all six.<br>Nothing locked.</h1>
          <p>Start free. Go Pro when your test date gets close: every set, every test, the whole course and AI checks with no weekly limit.</p>
          ${q.pro ? html`<p class="pro-active">Pro is active until ${new Date(q.proUntil).toLocaleDateString()}.</p>`
            : html`<button class="btn pro-cta js-jump" type="button">Get Pro · $2.99</button>`}
        </div>
        ${raw(MOUNTAIN)}
      </div>
      ${note}
      <div class="pro-duel">
        <article class="pro-col pro-free">
          <header><h2>Free</h2><span class="pro-price">$0</span></header>
          <ul>${free.map(([t, on]) => html`<li class="${on ? '' : 'is-off'}">${raw(on ? YES : NO)}<span>${t}</span></li>`)}</ul>
          <a class="btn btn-ghost" href="#/practice">Keep practising free</a>
        </article>
        <article class="pro-col pro-paid" id="pro-buy">
          <span class="pro-badge">Before your test</span>
          <header><h2>Pro</h2><span class="pro-price">$2.99 <small>/ 30 days</small></span></header>
          <ul>${pro.map((t) => html`<li>${raw(PRO_YES)}<span>${t}</span></li>`)}</ul>
          ${q.pro ? html`<p class="pro-active">Active until ${new Date(q.proUntil).toLocaleDateString()}.</p>` : html`
          <form class="js-buy" autocomplete="off">
            <label class="field"><span>Promo code (optional)</span>
              <input name="code" type="text" spellcheck="false" autocomplete="off" placeholder="e.g. CLIMB35"></label>
            <button class="btn pro-cta" type="submit">Get Pro · $2.99</button>
            <p class="small">One card payment, no subscription. Through Dodo Payments; your Pro code appears right after paying.</p>
          </form>`}
        </article>
      </div>
    </section>`);

  $('.js-jump', outlet)?.addEventListener('click', () => $('#pro-buy', outlet).scrollIntoView({ behavior: 'smooth' }));
  $('.js-buy', outlet)?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    let code = String(new FormData(e.target).get('code')).trim();
    if (/^tp-/i.test(code)) { // Pro code: its signature is case-sensitive, so keep it as typed
      code = `TP-${code.slice(3)}`;
      btn.disabled = true;
      try {
        await redeemPro(code);
        toast('Pro activated');
        proView(outlet, params, {});
      } catch (err) {
        btn.disabled = false;
        toast(err.message, 'error');
      }
      return;
    }
    code = code.toUpperCase();
    if (code && !/^[A-Z0-9]{3,20}$/.test(code)) return toast('This promo code is not valid.', 'error');
    btn.disabled = true;
    location.href = `/api/pro?buy=1${code ? `&code=${code}` : ''}`;
  });
}
