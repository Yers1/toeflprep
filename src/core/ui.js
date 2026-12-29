// Small rendering helpers. Templates are strings; every interpolated value is
// escaped unless it was produced by html`` or wrapped with raw().

const RAW = Symbol('raw');

export function raw(value) {
  return { [RAW]: String(value ?? '') };
}

// For <bdi dir>: an Arabic rule often opens with an English word, and dir="auto" would then read it left to right.
export const dirOf = (s) => (/[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr');

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toHtml(value) {
  if (value == null || value === false) return '';
  if (Array.isArray(value)) return value.map(toHtml).join('');
  if (typeof value === 'object' && RAW in value) return value[RAW];
  return esc(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => { out += toHtml(value) + strings[i + 1]; });
  return raw(out);
}

export function mount(el, template) {
  el.innerHTML = toHtml(template);
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function on(root, event, selector, handler) {
  root.addEventListener(event, (e) => {
    const target = e.target.closest(selector);
    if (target && root.contains(target)) handler(e, target);
  });
}

export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function fmtDate(ts) {
  return new Date(ts).toLocaleDateString(document.documentElement.lang, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function fmtDateTime(ts) {
  return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function wordCount(text) {
  return (String(text).match(/[A-Za-z0-9’']+/g) || []).length;
}

export function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

let toastTimer = null;
export function toast(message, tone = 'info') {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.className = `toast toast-${tone} is-visible`;
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
}

export function confirmDialog(message, { okLabel = 'Continue', cancelLabel = 'Cancel', danger = false } = {}) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'dialog';
    mount(dlg, html`
      <form method="dialog">
        <p>${message}</p>
        <div class="row end gap-s">
          <button class="btn btn-ghost" value="cancel">${cancelLabel}</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="ok">${okLabel}</button>
        </div>
      </form>`);
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => { resolve(dlg.returnValue === 'ok'); dlg.remove(); });
    dlg.showModal();
  });
}

export function scoreTone(score, max = 5) {
  const r = score / max;
  if (r >= 0.8) return 'good';
  if (r >= 0.55) return 'mid';
  return 'low';
}

export function pct(n, d) {
  return d ? Math.round((n / d) * 100) : 0;
}

// TOEFL iBT or TOEFL ITP: the same switch on Home, Practice, Tests and ITP. The choice is saved in main.js.
export const examSwitch = (on) => html`<nav class="exam-switch" aria-label="Choose your test">${[['ibt', 'TOEFL iBT', 'Score 1–6', '#/'], ['itp', 'TOEFL ITP', 'Score 310–677', '#/itp']].map(([id, name, sub, href]) => html`<a ${id === on ? raw('aria-current="true"') : raw(`href="${href}?exam=${id}"`)}>${name}<small>${sub}</small></a>`)}</nav>`;

// ---- new look (r13): icons and the score dial ----
const LINES = {
  reading: '<path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V19"/>',
  listening: '<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3"/><path d="M4.5 14h3v6H6a1.5 1.5 0 0 1-1.5-1.5zM19.5 14h-3v6H18a1.5 1.5 0 0 0 1.5-1.5z"/>',
  writing: '<path d="M5 19l1-4L16.5 4.5l3 3L9 18zM14 7l3 3"/>',
  speaking: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  flame: '<path d="M12 3.5c.5 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-3 2-4 2-6 1.5.5 2 1.5 2 2.5 1.5-1.5 2-4 1.5-7.5z"/>',
  star: '<path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z"/>',
  go: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
// Sections have their own icons; every other one is borrowed from the menu by its data-nav name.
export const icon = (name) => raw(LINES[name]
  ? `<svg class="ic ic-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINES[name]}</svg>`
  : $(`.nav [data-nav="${name}"] svg`)?.outerHTML || '');

// Half circle of 11 parts, one for each half band from 1 to 6; goal: a dark mark with its name along the arc.
export function dial(band, goal) {
  const step = 180 / 11;
  const at = (deg, r) => { const a = (deg * Math.PI) / 180; return `${(150 - r * Math.cos(a)).toFixed(1)} ${(150 - r * Math.sin(a)).toFixed(1)}`; };
  const last = band == null ? -1 : Math.round((band - 1) * 2);
  const arc = (i) => `M${at(i * step + 1.25, 128)}A128 128 0 0 1 ${at((i + 1) * step - 1.25, 128)}`;
  const parts = Array.from({ length: 11 }, (_, i) => i);
  const g = (Math.round((goal - 1) * 2) + 0.5) * step;
  const mid = Math.min(g, 168); // the name of the goal stays above the end of the arc
  return raw(`<svg class="dial" viewBox="4 0 292 152" aria-hidden="true"><path class="dial-off" d="${parts.filter((i) => i > last).map(arc).join('')}"/><path class="dial-on" d="${parts.filter((i) => i <= last).map(arc).join('')}"/>${goal ? `<path class="dial-goal" d="M${at(g, 113)}L${at(g, 143)}"/><path id="goal-arc" d="M${at(mid - 20, 150)}A150 150 0 0 1 ${at(mid + 20, 150)}" style="stroke:none"/><text class="dial-word"><textPath href="#goal-arc" startOffset="50%">Goal ${goal.toFixed(1)}</textPath></text>` : ''}</svg>`);
}

// One line of an iPhone-style list.
export const listRow = ({ href, ic, cls = '', title, sub, value }) => html`<a class="li ${cls}" href="${href}">${icon(ic)}<span class="li-in"><span class="li-text">${title}${sub ? html`<small>${sub}</small>` : ''}</span>${value != null ? html`<span class="li-val">${value}</span>` : ''}${icon('go')}</span></a>`;
