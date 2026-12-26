// What the free plan opens. Pro (bought, or through a 100% promo code) opens
// everything. ponytail: checked in the browser like the AI quota; the paid
// part that costs money (AI checks) is the one the server meters.
import { html } from './ui.js';
import { aiQuota } from './store.js';
import { PRO_OFFER } from './ai.js';
import { track } from './track.js';

export const FREE_SETS = 2;          // first sets of each of the 12 task types
export const FREE_TESTS = 1;         // mock test 1
export const FREE_MODULES = 2;       // course: diagnostic + the first teaching module
// Totals as plain numbers: counting them would load the whole course. npm test keeps them true.
export const ALL_TESTS = 2;
export const ALL_MODULES = 11;

export const isPro = () => aiQuota().pro;
export const setLocked = (index) => !isPro() && index >= FREE_SETS;
export const testLocked = (index) => !isPro() && index >= FREE_TESTS;
export const moduleLocked = (index) => !isPro() && index >= FREE_MODULES;

// Pro was on and has run out: say so, or the locks come back without a reason.
export function proEnded() {
  const { pro, proUntil } = aiQuota();
  return pro || !proUntil ? '' : html`<p class="pro-ended"><strong>Your Pro ended on ${new Date(proUntil).toLocaleDateString()}.</strong> Your progress is saved.</p>`;
}

// Full-page lock shown instead of locked content. A test says what is inside: 6 of 8 people
// who saw this page came for Practice Test 2 and turned back (Dec 2026).
export function lockScreen(what, back, isTest = false, task = '') {
  track('paywall_shown', { where: what });
  const pro = isTest ? '#/pro?buy=1&keepScroll=1' : task ? `#/pro?task=${task}&from=locked_set` : '#/pro'; // the first one opens at the payment form
  return html`
    <section class="page narrow">
      <div class="card lock-card">
        <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        <h1>${what} is ${isTest ? 'ready for you' : 'part of Pro'}</h1>
        ${proEnded()}
        ${isTest ? html`<p>New questions in all 4 sections, about 75 minutes, with a band for each section.</p>
        <p>Pro opens it now, plus every practice set and unlimited AI checks: ${PRO_OFFER.price}, one payment, nothing renews.</p>` : html`<p>The free plan opens the first ${FREE_SETS} sets of every task type, mock test 1, all ETS practice tests and the start of the course. Pro opens everything and removes the AI check limit — ${PRO_OFFER.price}, one payment.</p>`}
        <p class="row gap-s wrap">
          <a class="btn btn-primary" href="${pro}">Get Pro${isTest ? ' · $2.99' : ''}</a>
          <a class="btn btn-ghost" href="${pro}">I have a promo code</a>
          ${back ? html`<a class="btn btn-ghost" href="${back}">Back</a>` : ''}
        </p>
      </div>
    </section>`;
}
