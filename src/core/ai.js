// Rubric-based AI feedback from /api/evaluate. The key stays on the server.

import { settings, aiQuota, useAiCheck, setPro, endPro, proCode, FREE_AI_PER_WEEK } from './store.js';
import { track } from './track.js';
import { normalizeResult, EXPLAIN } from '../shared/prompt.js';

let up = false;
export async function aiReady() {
  if (up) return true;
  try {
    const r = await fetch('/api/evaluate', { headers: { accept: 'application/json' } });
    up = r.ok && !!(await r.json()).enabled;
  } catch { /* offline, or a copy of the site without the API */ }
  return up;
}

// The Arabic and Turkish practice test pages and the Russian ITP page promise explanations in their language,
// also to a learner whose browser is in English. Kept for the next visits, which come without the label.
const PAGE_LANG = 'tp3:page-lang';
let pageLang = '';
try {
  pageLang = new URLSearchParams(location.search).get('from')?.match(/^(ar|tr|ru(?=-itp))(?:-itp)?-practice-test$/)?.[1] || '';
  if (pageLang) localStorage.setItem(PAGE_LANG, pageLang);
  else pageLang = localStorage.getItem(PAGE_LANG) || '';
} catch { /* storage blocked: the label counts for this visit */ }

// Language for correction rules ("why") and fix instructions: the choice in Settings, that page, the browser.
export function explainLang() {
  const own = (navigator.language || '').slice(0, 2).toLowerCase().replace('kk', 'ru');
  return settings().explainLang || pageLang || (Object.hasOwn(EXPLAIN, own) ? own : 'en');
}

// Pro offer shown when the free checks run out; checkout is /api/pro?buy=1.
export const PRO_OFFER = { price: '$3.99 for 30 days' };

// Checks a Pro code on the server and saves it in this browser. Returns the code that is on now.
export async function redeemPro(code) {
  // The group code works once per browser: its link makes a new 7-day code at every click.
  // The last code stays saved after Pro ends, so it tells.
  if (/^TP-\d+-group7-/.test(code.trim()) && /-group7-/.test(proCode())) {
    if (aiQuota().pro) return proCode();
    throw Object.assign(new Error('You have already used this code.'), { used: true });
  }
  const r = await fetch(`/api/evaluate?code=${encodeURIComponent(code.trim())}`);
  const j = await r.json().catch(() => ({}));
  // The id inside the code tells where it came from: a Dodo payment id is cut to 20 characters.
  const id = code.trim().split('-')[2] || '';
  // Only the public codes are named in events: an id made by hand may be a learner's name.
  const free = /^(free14|tg5|group7)$/.test(id) ? { code: id } : {};
  track('pro_code_entered', { ok: !!j.pro, ...free });
  if (j.refunded) { endPro(code.trim()); throw new Error('This payment was refunded, so Pro is off.'); }
  if (!j.pro) throw new Error('This code is not valid or has expired.');
  // A shorter code adds nothing: keep the longer one, on the page too, and count no activation.
  if (aiQuota().proUntil >= j.until) return proCode() || code.trim();
  if (code.trim() !== proCode()) track('pro_activated', { source: id === 'free14' ? 'free14' : id.length === 20 ? 'paid' : 'manual', ...free });
  setPro(code.trim(), j.until);
  return code.trim();
}

// The checkout this browser opened last, kept until its Pro code arrives: a buyer who
// closed the tab before Dodo sent them back still gets Pro on the next visit.
const CHECKOUT = 'tp3:checkout';
export function rememberCheckout(id) {
  try { if (id) localStorage.setItem(CHECKOUT, `${id} ${Date.now()}`); else localStorage.removeItem(CHECKOUT); } catch { /* storage blocked */ }
}
export function openCheckout() {
  try { const [id, at] = (localStorage.getItem(CHECKOUT) || '').split(' '); return id && Date.now() - at < 7 * 864e5 ? id : ''; } catch { return ''; }
}
export async function findPaidCheckout() {
  try {
    const [id, at] = (localStorage.getItem(CHECKOUT) || '').split(' ');
    if (!id || /[?&]pro=/.test(location.hash)) return;
    if (Date.now() - at > 7 * 864e5) return rememberCheckout();
    const { url } = await (await fetch(`/api/pro?session=${encodeURIComponent(id)}&json=1`)).json();
    if (/[?&]pro=TP-/.test(url || '')) location.hash = url.slice(url.indexOf('#'));
  } catch { /* offline: the next visit asks again */ }
}

// Once a day: was the payment behind this Pro refunded? No answer changes nothing.
const CHECKED = 'tp3:pro-checked';
export async function checkRefund() {
  const code = proCode();
  if (!aiQuota().pro || code.split('-')[2]?.length !== 20) return;
  try {
    const mark = `${code} ${new Date().toISOString().slice(0, 10)}`;
    if (localStorage.getItem(CHECKED) === mark) return;
    const j = await (await fetch(`/api/evaluate?code=${encodeURIComponent(code)}`)).json();
    if (j.refunded) endPro(code);
    else if (j.pro) localStorage.setItem(CHECKED, mark);
  } catch { /* offline: the next visit asks again */ }
}

// payload: { task, item, response, metrics, local }; auto: started by the app, not by the button
export async function evaluate(payload, auto = false) {
  const q = aiQuota();
  if (!q.left) {
    const e = new Error(`You have used this week's ${FREE_AI_PER_WEEK} free AI checks. Pro removes the limit.`);
    e.quota = true;
    throw e;
  }
  // A failed check is counted too: until Dec 2026 only the successful ones were visible.
  const fail = (reason, message) => { track('ai_check_failed', { task: payload.task, reason, auto }); return new Error(message); };
  const r = await fetch('/api/evaluate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...payload, lang: explainLang(), ...(q.pro && { code: proCode() }) }),
  }).catch(() => null);
  if (!r) throw fail('network', 'No connection to the AI rater. Your answer is saved: check the internet and try again.');
  const j = await r.json().catch(() => ({}));
  if (j.refunded) endPro(proCode());
  if (!r.ok) throw fail(String(r.status), j.error || `Server error ${r.status}`);
  // Without a score the learner would see 0 out of 5 for a good text.
  if (j.score == null || !Number.isFinite(Number(j.score))) throw fail('no_score', 'The AI rater did not return a score. Try again: this check was not counted.');
  useAiCheck();
  track('ai_check', { task: payload.task, plan: q.pro ? 'pro' : 'free', auto });
  return { ...normalizeResult(j, payload.task, payload), method: 'ai' };
}
