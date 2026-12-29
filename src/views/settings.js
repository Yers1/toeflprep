// Settings: account, plan, a few preferences. Every change saves itself.
import { html, mount, $, toast, confirmDialog } from '../core/ui.js';
import { joined, leave } from '../core/board.js';
import { settings, updateSettings, resetAll, aiQuota, FREE_AI_PER_WEEK } from '../core/store.js';
import { explainLang } from '../core/ai.js';
import { EXPLAIN } from '../shared/prompt.js';
import { loadVoices, speak, support } from '../core/audio.js';
import { ready, currentUser, signOut, deleteCloud } from '../core/account.js';
import { googleButton, goGoogle } from './sign-in.js';
import { isPro } from '../core/access.js';

const choice = (name, label, options, value) => html`<div class="seg" role="radiogroup" aria-label="${label}">
  ${options.map(([v, text]) => html`<label><input type="radio" name="${name}" value="${v}" ${v === value ? 'checked' : ''}><span>${text}</span></label>`)}</div>`;

const voiceList = (name, label, voices, value) => html`<label class="field"><span>${label}</span>
  <select name="${name}"><option value="">Automatic</option>${voices.map((v) => html`<option ${v.name === value ? 'selected' : ''}>${v.name}</option>`)}</select></label>`;

export default async function settingsView(outlet, params = {}, query = {}) {
  // Old checkout return links pointed here; buying now lives on #/pro.
  if (query.pro) { location.hash = `#/pro?pro=${encodeURIComponent(query.pro)}`; return; }
  const voices = await loadVoices();
  await ready;
  const st = settings();
  const q = aiQuota();
  const user = currentUser();
  const meta = user?.user_metadata || {};
  const name = st.name || meta.full_name || meta.name || '';

  mount(outlet, html`
    <section class="page narrow settings">
      <header class="page-head"><h1>Settings</h1></header>

      <section class="card set-account">
        ${user ? html`
          ${meta.avatar_url ? html`<img class="me-pic" src="${meta.avatar_url}" alt="" width="64" height="64" referrerpolicy="no-referrer">` : html`<span class="me-pic" aria-hidden="true">${(name || user.email)[0].toUpperCase()}</span>`}
          <div><h2>${name || user.email}</h2><p>${name ? user.email : ''} <span class="muted">Progress is saved to this account.</span></p></div>
          <button class="btn btn-ghost js-signout" type="button">Sign out</button>`
        : html`
          <div><h2>Save your progress</h2><p>Right now it is only in this browser. Sign in, and your streak, results and Pro open on any device.</p></div>
          ${googleButton()}`}
      </section>

      <section class="card set-plan">
        <div>
          <h2>${q.pro ? 'Pro' : 'Free plan'}</h2>
          <p>${q.pro
            ? `Unlimited AI checks until ${new Date(q.proUntil).toLocaleDateString(document.documentElement.lang, { day: 'numeric', month: 'long', year: 'numeric' })}.`
            : `${q.left} of ${FREE_AI_PER_WEEK} AI checks left this week.`}</p>
        </div>
        ${q.pro ? '' : html`<span class="set-checks" aria-hidden="true">${Array.from({ length: FREE_AI_PER_WEEK }, (_, i) => html`<i class="${i < q.left ? 'is-left' : ''}"></i>`)}</span><a class="btn btn-ghost" href="#/pro">See Pro</a>`}
      </section>

      <form class="card set-rows js-prefs" autocomplete="off">
        <h2>Preferences</h2>
        <div class="pref"><p><strong>Language</strong><span>Menus and explanations. The tasks stay in English, as in the test.</span></p>
          <select name="explainLang" aria-label="Language" translate="no">${[['en', ['English']], ...Object.entries(EXPLAIN)].map(([id, [name]]) => html`<option value="${id}" ${id === explainLang() ? 'selected' : ''}>${name}</option>`)}</select></div>
        <div class="pref"><p><strong>Theme</strong></p>
          ${choice('theme', 'Theme', [['light', 'Light'], ['dark', 'Dark'], ['system', 'Auto']], st.theme)}</div>
        <div class="pref"><p><strong>Audio speed</strong><span>1.00 is the original recording</span></p>
          <div class="set-speed"><input type="range" name="rate" min="0.75" max="1.15" step="0.05" value="${st.rate}" aria-label="Audio speed"><output>${Number(st.rate).toFixed(2)}</output><button class="btn btn-ghost btn-sm js-sample" type="button">Listen</button></div></div>
        ${support.mic && support.asr ? '' : html`<p class="notice">${support.mic
          ? 'This browser can record you but cannot turn speech into text, so Speaking tasks get no automatic score. Open 6climb in Chrome or Edge for that.'
          : 'This browser has no microphone access, so Speaking tasks cannot record you. Open 6climb in Chrome or Edge.'}</p>`}
        ${support.tts ? html`<details class="set-more"><summary>Voices</summary>
          <label class="check"><input type="checkbox" name="naturalVoice" ${st.naturalVoice !== false ? 'checked' : ''}> <span>Use our recorded voices (recommended). The voices below play only when a recording does not load.</span></label>
          <div class="form-grid">${voiceList('voiceA', 'First speaker', voices, st.voiceA)}${voiceList('voiceB', 'Second speaker', voices, st.voiceB)}</div>
        </details>` : ''}
      </form>

      <section class="set-reset">
        <p><strong>Delete all progress</strong><span>Attempts, tests, plan and settings${user ? ', here and in your account' : ' in this browser'}</span></p>
        <button class="btn btn-ghost js-reset" type="button">Delete</button>
      </section>
    </section>`);

  const prefs = $('.js-prefs', outlet);
  prefs.addEventListener('input', (e) => { if (e.target.name === 'rate') $('output', prefs).textContent = Number(e.target.value).toFixed(2); });
  prefs.addEventListener('change', ({ target: t }) => {
    updateSettings({ [t.name]: t.type === 'checkbox' ? t.checked : t.name === 'rate' ? Number(t.value) : t.value });
    if (t.name === 'explainLang') { location.reload(); return; }
    toast('Saved');
  });
  $('.js-sample', outlet).addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    await speak('Excuse me, could you tell me where the reserve books are kept?', { role: 'B' }).catch(() => {});
    btn.disabled = false;
  });
  $('.js-google', outlet)?.addEventListener('click', (e) => goGoogle(e.currentTarget, '#/settings'));
  $('.js-signout', outlet)?.addEventListener('click', async () => { await signOut(); toast('Signed out. Progress stays on this device too.'); });
  $('.js-reset', outlet).addEventListener('click', async () => {
    if (await confirmDialog(`Delete all attempts, tests, plan and settings on this device${user ? ' and in your account' : ''}? This cannot be undone.${isPro() ? ' Your Pro stays.' : ''}`, { okLabel: 'Delete everything', danger: true })) {
      try { if (user) await deleteCloud(); } catch (err) { return toast(err.message, 'error'); }
      const named = joined() && await leave().then(() => false, () => true); // the public name goes too
      resetAll();
      if (named) toast('Progress deleted, but your name is still on the leaderboard. Open Leaders when you are online and press Leave the board.', 'error'); else toast('All progress deleted');
      location.hash = '#/';
    }
  });
  // Signed in or out from the top bar while this page is open.
  const redraw = () => settingsView(outlet);
  window.addEventListener('tp:account', redraw, { once: true });
  return () => window.removeEventListener('tp:account', redraw);
}
