// What the free plan opens. Pro (bought, or through a 100% promo code) opens
// everything. ponytail: checked in the browser like the AI quota; the paid
// part that costs money (AI checks) is the one the server meters.
import { html, raw, mount, on } from './ui.js';
import { aiQuota } from './store.js';
import { PRO_OFFER, openCheckout } from './ai.js';
import { track } from './track.js';

export const FREE_SETS = 2;          // first sets of each of the 12 task types
export const FREE_TESTS = 1;         // mock test 1
export const FREE_MODULES = 2;       // course: diagnostic + the first teaching module
// Totals as plain numbers: counting them would load the whole course. npm test keeps them true.
export const ALL_TESTS = 3;
export const ALL_MODULES = 11;

// The name of a set as a person would say it. "ETS exact 3" or "Everyday responses 1" say nothing about what is inside.
export const realName = (s) => {
  const t = (s.title || s.topic || s.scene || '').replace(/^ETS-style: /, '');
  return /^ETS |\d$/.test(t) ? '' : t;
};

export const isPro = () => aiQuota().pro;
export const setLocked = (index) => !isPro() && index >= FREE_SETS;
export const testLocked = (index) => !isPro() && index >= FREE_TESTS;
export const moduleLocked = (index) => !isPro() && index >= FREE_MODULES;

// Pro was on and has run out: say so, or the locks come back without a reason.
export function proEnded() {
  const { pro, proUntil } = aiQuota();
  return pro || !proUntil ? '' : html`<p class="pro-ended"><strong>Your Pro ended on ${new Date(proUntil).toLocaleDateString(document.documentElement.lang)}.</strong> Your progress is saved.</p>`;
}

// The checkout was opened, but Pro never came: ask why, once per checkout (seen on one page, it is not
// repeated on the next), and offer the way back.
// 3 of 3 people left at the payment form in Dec 2026 and we could not tell what stopped them.
const ASKED = 'tp3:asked';
const asked = (id) => { try { if (id) localStorage.setItem(ASKED, id); return localStorage.getItem(ASKED); } catch { return ''; } };
const WHY = {
  card: ['My card did not work', html`Apple Pay, Google Pay, Visa and Mastercard work at the checkout. Cards issued in Russia do not. Need help? Write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>.`],
  method: ['No payment method I can use', html`The checkout takes Apple Pay, Google Pay, Visa and Mastercard. What do you usually pay with? Write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>.`],
  price: ['Too expensive', 'Thank you, that helps us. The free sets stay open.'],
  unsure: ['Not sure what I get', 'Every practice set, all three mock tests and unlimited AI checks for 30 days. Nothing renews.'],
  later: ['Not now', 'No problem. The free sets stay open.'],
};
export function askUnpaid(slot) {
  const id = openCheckout();
  if (!id || isPro() || asked() === id) return;
  const buy = html`<a class="btn btn-primary" href="#/pro?buy=1&keepScroll=1&from=unpaid">Finish: $3.99 for 30 days</a>`;
  mount(slot, html`<section class="card unpaid-card"><h2>Pro is not on yet. What stopped you?</h2>
    <div class="row gap-s wrap">${Object.entries(WHY).map(([k, [label]]) => html`<button class="btn btn-ghost btn-sm" type="button" data-why="${k}">${label}</button>`)}</div>${buy}</section>`);
  let seen = () => { seen = () => {}; asked(id); track('unpaid_shown'); };
  const card = slot.firstElementChild;
  import('../views/on-seen.js').then((m) => m.onSeen(card, () => seen())).catch(() => {});
  on(slot, 'click', '[data-why]', (e, b) => {
    const why = b.dataset.why;
    seen(); // answered before it was counted
    track('unpaid_reason', { why });
    mount(slot, html`<section class="card unpaid-card" role="status"><p>${WHY[why][1]}</p>${why === 'card' || why === 'unsure' ? buy : ''}</section>`);
  });
}

// What Pro opens, seen through frosted glass with a grey padlock in the middle.
export const PADLOCK = '<svg class="padlock" viewBox="0 0 24 24" aria-hidden="true"><path class="shackle" d="M8 11V7.500a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><rect x="4.500" y="10.500" width="15" height="10.500" rx="3" fill="currentColor"/><circle cx="12" cy="15" r="1.500" fill="var(--surface)"/><path d="M12 15v2.600" stroke="var(--surface)" stroke-width="1.500" stroke-linecap="round"/></svg>';
export const frosted = (name, href, inside, cls = '') => html`<div class="frost ${cls}"><div class="frost-in" inert>${inside}</div><a class="frost-lid" href="${href}" aria-label="${name}: opens with Pro"><span class="frost-lock">${raw(PADLOCK)}</span></a></div>`;

// Full-page lock shown instead of locked content. A test says what is inside: 6 of 8 people
// who saw this page came for Practice Test 2 and turned back (Dec 2026).
export function lockScreen(what, back, isTest = false, task = '') {
  track('paywall_shown', { where: what });
  const pro = isTest ? `#/pro?buy=1&keepScroll=1${what.startsWith('ITP') ? '&from=itp2' : ''}` : task ? `#/pro?task=${task}&from=locked_set` : '#/pro'; // the first one opens at the payment form
  return html`
    <section class="page narrow">
      <div class="card lock-card">
        <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        <h1>${what} is ${isTest ? 'ready for you' : 'part of Pro'}</h1>
        ${proEnded()}
        ${isTest ? html`<p>${isTest === true ? 'New questions in all 4 sections, about 75 minutes, with a band for each section.' : isTest}</p>
        <p>Pro opens it now, plus every practice set and unlimited AI checks: ${PRO_OFFER.price}, one payment, nothing renews.</p>` : html`<p>The free plan opens the first ${FREE_SETS} sets of every task type, mock test 1, all ETS practice tests and the start of the course. Pro opens everything and removes the AI check limit — ${PRO_OFFER.price}, one payment.</p>`}
        <p class="row gap-s wrap">
          <a class="btn btn-primary" href="${pro}">Get Pro${isTest ? ' · $3.99' : ''}</a>
          <a class="btn btn-ghost" href="${pro}">I have a promo code</a>
          ${back ? html`<a class="btn btn-ghost" href="${back}">Back</a>` : ''}
        </p>
      </div>
    </section>`;
}
