// #/pro: compare Free and Pro, buy, or enter a promo code. One field takes both
// kinds of code: a Pro code (TP-…) turns Pro on here; a discount code
// (6CLIMBFREE, CLIMB35) is passed to the Dodo checkout.
import { html, mount, $, toast } from '../core/ui.js';
import { aiQuota, FREE_AI_PER_WEEK } from '../core/store.js';
import { redeemPro, PRO_OFFER } from '../core/ai.js';
import { FREE_SETS, FREE_TESTS, FREE_OFFICIAL, FREE_MODULES } from '../core/access.js';
import { OFFICIAL_TESTS } from '../data/official.js';
import { TESTS } from '../../content/index.js';
import { COURSE } from '../../content/course/index.js';

const ROWS = [
  ['Practice sets', `First ${FREE_SETS} of each of the 12 task types`, 'All sets'],
  ['Mock tests', `Test ${FREE_TESTS}`, `All ${TESTS.length}`],
  ['ETS practice tests', `Test ${FREE_OFFICIAL}`, `All ${OFFICIAL_TESTS.length}`],
  ['Writing course', `First ${FREE_MODULES} modules`, `All ${COURSE.length} modules`],
  ['AI checks of Writing and Speaking', `${FREE_AI_PER_WEEK} a week`, 'Unlimited'],
  ['Offline estimate, error tracker, Listening Drill', 'Yes', 'Yes'],
];

export default async function proView(outlet, params, query) {
  // Return from the Dodo checkout: /api/pro sends the buyer here with ?pro=<code>.
  let note = '';
  if (query.pro === 'pending') note = html`<p class="notice">Payment is not confirmed yet. Reload this page in a minute. If nothing changes, write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>.</p>`;
  else if (query.pro) {
    try {
      await redeemPro(query.pro);
      note = html`<p class="notice good">Pro is on. Your code: <code>${query.pro}</code>. Save it: enter it here on another device to turn Pro on there.</p>`;
    } catch (err) {
      note = html`<p class="notice">${err.message} Write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>.</p>`;
    }
  }
  const q = aiQuota();

  mount(outlet, html`
    <section class="page narrow">
      <header class="page-head">
        <p class="eyebrow">6climb Pro</p>
        <h1>Everything open until your test</h1>
        <p class="lead">${PRO_OFFER.price}. One card payment, no subscription: nothing is charged again.</p>
      </header>
      ${note}
      ${q.pro ? html`<p class="notice good">Pro is active until ${new Date(q.proUntil).toLocaleDateString()}.</p>` : ''}

      <div class="card">
        <div class="table-wrap"><table class="table pro-table">
          <thead><tr><th></th><th>Free</th><th>Pro</th></tr></thead>
          <tbody>${ROWS.map(([what, free, pro]) => html`<tr><td>${what}</td><td>${free}</td><td><strong>${pro}</strong></td></tr>`)}</tbody>
        </table></div>
      </div>

      ${q.pro ? '' : html`
      <form class="card js-buy" autocomplete="off">
        <h2>Get Pro</h2>
        <label class="field"><span>Promo code (optional)</span>
          <input name="code" type="text" spellcheck="false" autocomplete="off" placeholder="e.g. CLIMB35"></label>
        <button class="btn btn-primary" type="submit">Get Pro — ${PRO_OFFER.price}</button>
        <p class="small muted">Card payment through Dodo Payments. Your Pro code appears here right after the payment. Questions: <a href="mailto:hello@6climb.com">hello@6climb.com</a>.</p>
      </form>`}
    </section>`);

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
