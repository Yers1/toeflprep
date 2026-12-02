import { html, mount, $, toast, confirmDialog } from '../core/ui.js';
import { settings, updateSettings, getApiKey, setApiKey, resetAll, aiQuota, FREE_AI_PER_WEEK } from '../core/store.js';
import { PROVIDERS, serverAvailable, aiMode, evaluate, explainLang } from '../core/ai.js';
import { loadVoices, speak, support, hasNaturalVoice } from '../core/audio.js';
import { ready, currentUser, signIn, signOut, deleteCloud } from '../core/account.js';

function statusLine(mode) {
  if (mode.mode === 'server') return { tone: 'good', text: 'Active: server-side AI — no key needed for this deployment.' };
  if (mode.mode === 'byok') return { tone: 'good', text: `Active: ${PROVIDERS[mode.provider].label} (detected from your key).` };
  return { tone: '', text: 'Off — only the local rubric estimate runs. Add a key below, or pick Gemini or GitHub Models for a free option.' };
}

export default async function settingsView(outlet, params = {}, query = {}) {
  // Old checkout return links pointed here; buying now lives on #/pro.
  if (query.pro) { location.hash = `#/pro?pro=${encodeURIComponent(query.pro)}`; return; }
  const st = settings();
  const server = await serverAvailable();
  const mode = await aiMode();
  const status = statusLine(mode);
  const voices = await loadVoices();
  const isEdge = typeof navigator !== 'undefined' && /Edg\//.test(navigator.userAgent);
  const key = getApiKey();
  const q = aiQuota();
  const lang = explainLang();
  await ready;
  const user = currentUser();

  mount(outlet, html`
    <section class="page narrow">
      <header class="page-head"><p class="eyebrow">Preferences</p><h1>Settings</h1></header>

      <form class="card js-pro-form" autocomplete="off">
        <h2>AI checks</h2>
        <p class="${q.pro ? 'notice good' : 'muted'}">${q.pro
          ? `Pro active until ${new Date(q.proUntil).toLocaleDateString()}: unlimited AI checks.`
          : html`Free plan: ${q.left} of ${FREE_AI_PER_WEEK} AI checks left this week. <a href="#/pro">Compare with Pro</a>`}</p>
        <label class="field"><span>Language of correction rules</span>
          <select name="explainLang">
            <option value="ru" ${lang === 'ru' ? 'selected' : ''}>Русский</option>
            <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
          </select></label>
      </form>

      <form class="card js-ai-form" autocomplete="off">
        <h2>AI feedback for Writing and Speaking</h2>
        <p class="muted">Without AI, you still get the local rubric estimate. With AI, each response gets criterion scores, corrections and a level-5 rewrite.</p>
        <p class="notice ${status.tone}">${status.text}</p>
        <label class="field"><span>Provider</span>
          <select name="provider">
            <option value="auto" ${st.provider === 'auto' ? 'selected' : ''}>Automatic ${server ? '(server)' : '(detect from key)'}</option>
            ${Object.entries(PROVIDERS).map(([id, p]) => html`<option value="${id}" ${st.provider === id ? 'selected' : ''}>${p.label}</option>`)}
            <option value="off" ${st.provider === 'off' ? 'selected' : ''}>Off — local estimates only</option>
          </select></label>
        <label class="field"><span>API key</span>
          <input name="key" type="password" value="${key}" placeholder="${PROVIDERS[mode.provider]?.keyHint || 'Paste your key'}" spellcheck="false" autocomplete="off"></label>
        <label class="check"><input type="checkbox" name="remember" ${st.rememberKey ? 'checked' : ''}> Remember the key on this device (otherwise it is cleared when the tab closes). Do not use on shared computers.</label>
        <label class="field"><span>Model (optional)</span>
          <input type="text" name="model" value="${st.model}" placeholder="Default for the provider" spellcheck="false"></label>
        <p class="small muted">Where to get a key: ${Object.values(PROVIDERS).map((p, i) => html`${i ? ' · ' : ''}<a href="${p.docs}" target="_blank" rel="noopener">${p.label}</a>`)}. Gemini and GitHub Models have free tiers. Your key is sent only to the provider you choose.</p>
        <div class="row gap-s">
          <button class="btn btn-primary" type="submit">Save</button>
          <button class="btn btn-ghost js-test" type="button">Test AI</button>
        </div>
        <p class="js-ai-status small" role="status"></p>
      </form>

      <form class="card js-voice-form">
        <h2>Audio</h2>
        <label class="check"><input type="checkbox" name="naturalVoice" ${st.naturalVoice !== false ? 'checked' : ''}> Use recorded natural voices (recommended). Every Listening and Speaking prompt in the app has a neural-voice recording; the browser voices below are only a fallback.</label>
        ${!support.tts ? html`<p class="notice">This browser has no speech synthesis. Recorded prompts still play; anything without a recording is shown as text.</p>` : html`
          ${st.naturalVoice === false && !hasNaturalVoice(voices) ? html`<p class="notice">${isEdge
            ? 'Every voice here sounds robotic (Windows’ default desktop voices). Windows Settings → Time & Language → Speech → Manage voices lets you add an "Online (Natural)" voice for free — then reload this page.'
            : 'Every voice here sounds robotic — this browser only exposes Windows’ default desktop voices. Microsoft Edge (free, usually already installed) exposes natural neural voices with no signup: open this app in Edge and check Settings again.'}</p>` : ''}
          <div class="form-grid">
            <label class="field"><span>Voice A (usually female speakers)</span>
              <select name="voiceA"><option value="">Automatic</option>${voices.map((v) => html`<option ${v.name === st.voiceA ? 'selected' : ''}>${v.name}</option>`)}</select></label>
            <label class="field"><span>Voice B (usually male speakers)</span>
              <select name="voiceB"><option value="">Automatic</option>${voices.map((v) => html`<option ${v.name === st.voiceB ? 'selected' : ''}>${v.name}</option>`)}</select></label>
          </div>
          <label class="field"><span>Speaking rate: <output class="js-rate-out">${st.rate}</output></span>
            <input type="range" name="rate" min="0.75" max="1.15" step="0.05" value="${st.rate}"></label>
          <p class="small muted">The real test speaks at a natural pace; 0.95–1.0 is closest. Voices named “Natural” or “Online” sound most realistic (Edge offers many).</p>
          <div class="row gap-s"><button class="btn btn-ghost js-voice-test" type="button">Play sample</button><button class="btn btn-primary" type="submit">Save</button></div>`}
        <p class="small muted">Microphone: ${support.mic ? 'available' : 'not available'} · Transcription: ${support.asr ? 'available' : 'not available (use Chrome or Edge)'}</p>
      </form>

      <form class="card js-theme-form">
        <h2>Appearance</h2>
        <div class="row gap-s">${['system', 'light', 'dark'].map((t) => html`<label class="check"><input type="radio" name="theme" value="${t}" ${st.theme === t ? 'checked' : ''}> ${t[0].toUpperCase() + t.slice(1)}</label>`)}</div>
      </form>

      <section class="card">
        <h2>Data</h2>
        ${user ? html`<p class="notice good">Signed in as ${user.email}. Progress and Pro are saved to this account and appear on any device where you sign in.</p>
          <p><button class="btn btn-ghost js-signout" type="button">Sign out</button></p>`
        : html`<p class="muted">Progress is saved only in this browser. Sign in with Google to keep it on all your devices (optional; practice stays free without an account).</p>
          <p><button class="btn btn-primary js-signin" type="button">Sign in with Google</button></p>`}
        <button class="btn btn-danger js-reset" type="button">Delete all progress</button>
      </section>
    </section>`);

  $('.js-pro-form', outlet).addEventListener('change', (e) => { updateSettings({ explainLang: e.target.value }); toast('Saved'); });

  const aiForm = $('.js-ai-form', outlet);
  const testStatus = $('.js-ai-status', outlet);
  aiForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(aiForm);
    const remember = f.get('remember') === 'on';
    updateSettings({ provider: f.get('provider'), model: String(f.get('model')).trim(), rememberKey: remember });
    setApiKey(String(f.get('key')).trim(), remember);
    toast('Saved');
    settingsView(outlet); // re-render so the "Active: ..." line reflects the new key/provider
  });
  $('select[name="provider"]', aiForm).addEventListener('change', (e) => {
    const p = PROVIDERS[e.target.value];
    $('input[name="key"]', aiForm).placeholder = p ? p.keyHint : 'Paste your key';
  });
  $('.js-test', outlet).addEventListener('click', async () => {
    aiForm.requestSubmit();
    testStatus.textContent = 'Testing…';
    try {
      const r = await evaluate({
        task: 'writing_email',
        item: { scenario: 'You need to reschedule a meeting with your professor.', to: 'Professor Kim', goals: [{ text: 'Apologize' }, { text: 'Explain why' }, { text: 'Suggest a new time' }], register: 'formal' },
        response: 'Dear Professor Kim, I am sorry but I cannot come on Tuesday because I have a doctor appointment. Could we meet on Thursday at 3 pm instead? Thank you, Alex',
        metrics: { words: 36 },
      });
      testStatus.textContent = `Working — test response scored ${r.overall}/5 (${r.provider}).`;
    } catch (err) {
      testStatus.textContent = err.message;
    }
  });

  const vForm = $('.js-voice-form', outlet);
  vForm.addEventListener('input', (e) => { if (e.target.name === 'rate') $('.js-rate-out', outlet).textContent = e.target.value; });
  const saveVoice = () => {
    const f = new FormData(vForm);
    updateSettings({ naturalVoice: f.get('naturalVoice') === 'on', voiceA: f.get('voiceA') || '', voiceB: f.get('voiceB') || '', rate: Number(f.get('rate')) || 0.95 });
  };
  vForm.addEventListener('change', (e) => { if (e.target.name === 'naturalVoice') saveVoice(); });
  vForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveVoice();
    toast('Saved');
  });
  $('.js-voice-test', outlet)?.addEventListener('click', async () => {
    saveVoice();
    await speak('Welcome to the listening section. You will hear a conversation between a student and a librarian.', { role: 'A' });
    await speak('Excuse me, could you tell me where the reserve books are kept?', { role: 'B' });
  });

  $('.js-theme-form', outlet).addEventListener('change', (e) => updateSettings({ theme: e.target.value }));
  $('.js-signin', outlet)?.addEventListener('click', () => signIn('#/settings').catch((err) => toast(err.message, 'error')));
  $('.js-signout', outlet)?.addEventListener('click', async () => { await signOut(); toast('Signed out. Progress stays on this device too.'); settingsView(outlet); });
  $('.js-reset', outlet).addEventListener('click', async () => {
    if (await confirmDialog(`Delete all attempts, tests, plan and settings on this device${user ? ' and in your account' : ''}? This cannot be undone.`, { okLabel: 'Delete everything', danger: true })) {
      if (user) await deleteCloud();
      resetAll();
      setApiKey('', false);
      toast('All progress deleted');
      location.hash = '#/';
    }
  });
}
