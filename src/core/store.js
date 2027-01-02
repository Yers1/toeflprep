// Local persistence. Everything lives in this browser; nothing is sent anywhere
// except the text sent for optional AI feedback, and, after an optional Google
// sign-in, this same data to the user's own row in Supabase (core/account.js).

import { uid } from './ui.js';
import { track } from './track.js';

const KEY = 'tp3:data';

const DEFAULT_SETTINGS = {
  voiceA: '',             // preferred TTS voices (names); empty = auto
  voiceB: '',
  rate: 0.95,
  naturalVoice: true,     // play pre-recorded neural voice clips when available
  theme: 'light',         // system | light | dark (ETS Classic is a light design)
  targetBand: 5,
  testDate: '',
  exam: '',               // ibt | itp, chosen with the switch on Home; empty = not chosen yet
  explainLang: '',        // ru | ar | tr | en; empty = from the page or the browser (ai.js)
};

function blank() {
  return { version: 3, attempts: [], external: [], plan: null, settings: { ...DEFAULT_SETTINGS }, seen: {}, cards: {}, custom: [], drill: { speed: 1, lastUsed: {}, log: {} }, course: { lessons: {}, wrong: {} }, official: {}, days: {}, awards: {} };
}

let cache = null;
let stored = null; // what this tab last read or wrote; anything else means another tab saved

function safeGet(storage, key) {
  try { return storage.getItem(key); } catch { return null; }
}
function safeSet(storage, key, value) {
  try { storage.setItem(key, value); return true; } catch { return false; }
}
function safeRemove(storage, key) {
  try { storage.removeItem(key); } catch { /* ignore */ }
}

export function load() {
  if (cache) return cache;
  const rawValue = stored = safeGet(localStorage, KEY);
  let data = blank();
  if (rawValue) {
    try {
      const parsed = JSON.parse(rawValue);
      data = { ...blank(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) } };
    } catch { /* corrupted: start fresh */ }
  }
  // One-time switch to the light ETS Classic look for everyone still on the old 'system' default.
  if (!data.settings.etsLight) {
    if (data.settings.theme === 'system') data.settings.theme = 'light';
    data.settings.etsLight = true;
  }
  safeRemove(localStorage, 'tp3:apikey'); // left by the old "your own AI key" setting
  cache = data;
  return cache;
}

function save() {
  const json = JSON.stringify(cache);
  if (safeSet(localStorage, KEY, json)) stored = json;
  else console.warn('Could not save progress (storage full or blocked).');
}
// Two open tabs: read again what the other one saved, or the next save here wipes it (paid Pro too).
const reread = () => { if (cache && safeGet(localStorage, KEY) !== stored) cache = null; };
if (typeof window !== 'undefined') {
  window.addEventListener('storage', reread);
  window.addEventListener('pageshow', reread);
  document.addEventListener('visibilitychange', reread); // a frozen phone tab gets no storage events
}
function persist() {
  save();
  window.dispatchEvent(new CustomEvent('tp:data'));
}

export function settings() {
  return load().settings;
}

export function updateSettings(patch) {
  Object.assign(load().settings, patch);
  persist();
}

// ---- attempts --------------------------------------------------------------
// attempt = { id, ts, kind: 'task'|'test', task, section, setId, title,
//             score: { correct?, total?, rubric?, band? }, detail }

// count: how many questions were right, when the score itself does not say it (a full test)
export function addAttempt(attempt, count = attempt.score) {
  const entry = { id: uid(), ts: Date.now(), ...attempt };
  load().attempts.unshift(entry);
  if (cache.plan?.done?.[entry.plan] === 0) delete cache.plan.done[entry.plan]; // taken off by hand, now really done
  if (cache.attempts.length > 800) cache.attempts.length = 800;
  markSeen(entry.task, entry.setId);
  persist();
  track('task_completed', { kind: entry.kind, task: entry.task, section: entry.section, correct: count?.correct, total: count?.total });
  return entry;
}

// ---- AI quota and Pro --------------------------------------------------------
// ponytail: free quota lives in this browser, so clearing storage resets it.
// The real spend cap is the prepaid DeepSeek balance. Move the count to the
// server (KV) if PostHog shows abuse or there are 50+ paying users.
export const FREE_AI_PER_WEEK = 3;
// The week starts on Monday (UTC); the count resets then.
const weekStart = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };

export function aiQuota() {
  const q = (load().ai ||= {});
  if (q.week !== weekStart()) { q.week = weekStart(); q.used = 0; }
  const pro = (q.proUntil || 0) > Date.now();
  return { used: q.used, left: pro ? Infinity : Math.max(0, FREE_AI_PER_WEEK - q.used), pro, proUntil: q.proUntil || 0 };
}

export function useAiCheck() {
  aiQuota();
  cache.ai.used += 1;
  persist();
}

export const proCode = () => load().ai?.code || '';

export function setPro(code, until) {
  if (until <= (load().ai?.proUntil || 0)) return; // FREE14 or an old code never shortens paid Pro
  Object.assign((load().ai ||= {}), { code, proUntil: until });
  persist();
}

// The payment was refunded. The code is remembered, or the account copy would bring Pro back.
export function endPro(code) {
  const ai = (load().ai ||= {});
  if (ai.code !== code) return;
  Object.assign(ai, { code: '', proUntil: 0, off: code });
  persist();
}

export function updateAttempt(id, patch) {
  const a = load().attempts.find((x) => x.id === id);
  if (a) { Object.assign(a, patch); persist(); }
  return a;
}

export function attempts(filter = {}) {
  return load().attempts.filter((a) =>
    (!filter.kind || a.kind === filter.kind) &&
    (!filter.task || a.task === filter.task) &&
    (!filter.section || a.section === filter.section));
}

export function getAttempt(id) {
  return load().attempts.find((a) => a.id === id);
}

export function deleteAttempt(id) {
  const d = load();
  d.attempts = d.attempts.filter((a) => a.id !== id);
  forget(id);
  persist();
}

function markSeen(task, setId) {
  if (!task || !setId) return;
  const seen = load().seen;
  seen[task] = seen[task] || {};
  seen[task][setId] = (seen[task][setId] || 0) + 1;
}

export function seenCount(task, setId) {
  return load().seen?.[task]?.[setId] || 0;
}

// ---- days the app was opened (core/streak.js) ------------------------------

export function markDay(day) {
  if (load().days[day]) return;
  cache.days[day] = 1;
  persist();
}

// ---- awards (core/awards.js): award id -> when it was earned (below zero: not shown yet)

export function saveAwards(add) {
  Object.assign(load().awards, add);
  persist();
}

// ---- external tests (taken on ETS, Magoosh, etc.) ---------------------------

export function externalTests() {
  return load().external;
}

export function addExternalTest(entry) {
  load().external.unshift({ id: uid(), ts: Date.now(), ...entry });
  persist();
}

export function deleteExternalTest(id) {
  const d = load();
  forget(id);
  d.external = d.external.filter((x) => x.id !== id);
  persist();
}

// ---- study plan ------------------------------------------------------------

export function plan() {
  return load().plan;
}

export function savePlan(p) {
  load().plan = p;
  persist();
}

// Adds what this device lacks from another copy (an export file or the account's
// cloud row); what is here wins. Pro: the later end date wins. silent = no tp:data.
export function mergeData(parsed, { silent = false } = {}) {
  if (!parsed || !Array.isArray(parsed.attempts)) throw new Error('This file is not a TOEFL Prep export.');
  const d = load();
  const fresh = (list, add) => { const ids = new Set(list.map((x) => x.id)); return (add || []).filter((x) => x?.id && !ids.has(x.id)); };
  const gone = (d.gone ||= {});
  for (const [id, at] of Object.entries(parsed.gone || {})) gone[id] = Math.max(at, gone[id] || 0);
  const kept = (list) => (list || []).filter((x) => !gone[x.id]);
  d.attempts = kept(d.attempts);
  d.external = kept(d.external);
  const incoming = fresh(d.attempts, kept(parsed.attempts));
  d.attempts = [...incoming, ...d.attempts].sort((a, b) => b.ts - a.ts).slice(0, 800);
  d.external = [...fresh(d.external, kept(parsed.external)), ...d.external];
  d.custom.push(...fresh(d.custom, parsed.custom));
  if (!d.plan && parsed.plan) d.plan = parsed.plan;
  if (!d.settings.examPicked && parsed.settings?.examPicked) Object.assign(d.settings, { exam: parsed.settings.exam, examPicked: true }); // iBT or ITP: asked once per account, not per device
  // The same card, lesson or course error on both devices: the later state wins, not this device's.
  const later = (mine, theirs, stamp) => { for (const [id, v] of Object.entries(theirs || {})) if (mine[id] && stamp(v) > stamp(mine[id])) mine[id] = v; };
  const byTime = (x) => x.at || (x.due || 0) / 1e6; // entries from before `at` lose to stamped ones
  later(d.cards, parsed.cards, byTime);
  later(d.course.wrong ||= {}, parsed.course?.wrong, byTime);
  later(d.course.lessons ||= {}, parsed.course?.lessons, (l) => (l.done ? 1000 : 0) + (l.best || 0));
  for (const k of ['cards', 'drill', 'course', 'official', 'seen', 'days', 'awards']) if (parsed[k]) d[k] = fill(d[k] || {}, parsed[k]);
  for (const [id, w] of Object.entries(d.course.wrong)) if ((gone[`wrong:${id}`] || 0) >= (w.at || 1)) delete d.course.wrong[id];
  if ((parsed.ai?.proUntil || 0) > (d.ai?.proUntil || 0) && parsed.ai.code !== d.ai?.off) Object.assign((d.ai ||= {}), { code: parsed.ai.code, proUntil: parsed.ai.proUntil });
  if (silent) save(); else persist();
  return incoming.length;
}

// What was deleted here must not come back from the account copy: id -> when.
function forget(id) {
  (load().gone ||= {})[id] = Date.now();
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function fill(dst, src) {
  for (const [k, v] of Object.entries(src)) {
    if (!(k in dst)) dst[k] = v;
    else if (isObj(dst[k]) && isObj(v)) fill(dst[k], v);
  }
  return dst;
}

// Tests left half-way: saved after every part by views/test-runner.js, for 7 days.
export function openRuns() {
  try {
    return Object.keys(localStorage).filter((k) => /^tp3:run:pt\d+:/.test(k)).flatMap((k) => {
      const [, , id, only] = k.split(':'), s = JSON.parse(localStorage.getItem(k));
      return s && Date.now() - s.at < 7 * 864e5 ? [{ at: s.at, title: `Practice Test ${id.slice(2)}`, only: only === 'all' ? '' : only, href: `#/test/${id}${only === 'all' ? '' : `?section=${only}`}` }] : [];
    }).sort((a, b) => b.at - a.at);
  } catch { return []; }
}

export function resetAll() {
  const { ai } = load(); // progress goes, paid Pro stays
  cache = { ...blank(), ...(ai && { ai }) };
  persist();
  try { ['tp3:itp', 'tp3:again', ...Object.keys(localStorage).filter((k) => k.startsWith('tp3:run:'))].forEach((k) => localStorage.removeItem(k)); } catch { /* blocked */ }
}

// ---- flashcards (Leitner spaced repetition) --------------------------------
// box 0..5: interval in days before the card is due again.

const BOX_DAYS = [0, 1, 3, 7, 16, 35];

export function cards() {
  return load().cards;
}

export function cardState(id) {
  return load().cards[id];
}

export function gradeCard(id, grade) {
  const d = load();
  const cur = d.cards[id]?.box ?? -1;
  const box =
    grade === 'again' ? 0 :
    grade === 'hard' ? Math.max(0, cur) :
    grade === 'easy' ? Math.min(BOX_DAYS.length - 1, cur + 2) :
    Math.min(BOX_DAYS.length - 1, cur + 1); // good
  d.cards[id] = { box, due: Date.now() + BOX_DAYS[box] * 86_400_000, at: Date.now() };
  persist();
  return d.cards[id];
}

// Cards the learner adds (words from the books). Same shape as content/vocab.js.
export function customCards() {
  return load().custom;
}

export function addCustomCard({ word, ru, ex }) {
  load().custom.push({ id: `mine-${uid()}`, deck: 'mine', word, pos: 'my word', def: '', ex, ru });
  persist();
}

// ---- listening drill --------------------------------------------------
// speed: current playback rate. lastUsed: sentence id -> timestamp, so a
// session can prefer sentences that haven't been practiced recently.
// log: dateIso -> cumulative words recalled that day.

export function drillState() {
  return load().drill;
}

export function setDrillSpeed(speed) {
  load().drill.speed = speed;
  persist();
}

export function drillTouch(ids) {
  const d = load();
  const now = Date.now();
  for (const id of ids) d.drill.lastUsed[id] = now;
  persist();
}

export function drillAddResult(dateIso, { correct, total, sentences = 1 }) {
  const d = load();
  const day = d.drill.log[dateIso] || { correct: 0, total: 0, sentences: 0, at: Date.now() };
  day.correct += correct;
  day.total += total;
  day.sentences += sentences;
  d.drill.log[dateIso] = day;
  persist();
  return day;
}

// ---- course -------------------------------------------------------------
// lessons: lessonId -> { best, done, at }. wrong: exerciseId -> { streak, day }:
// an exercise leaves the review queue after correct answers on 2 different days.

export function courseState() {
  return load().course;
}

export function courseSaveLesson(id, best, passMark) {
  const c = load().course;
  const prev = c.lessons[id];
  const top = Math.max(best, prev?.best ?? 0);
  c.lessons[id] = { best: top, done: top >= passMark, at: Date.now() };
  persist();
}

export function courseMark(exId, ok, day) {
  const w = load().course.wrong;
  const cur = w[exId];
  if (!ok) w[exId] = { streak: 0, day, at: Date.now() };
  else if (cur && cur.day !== day) {
    if (cur.streak + 1 >= 2) { delete w[exId]; forget(`wrong:${exId}`); }
    else w[exId] = { streak: cur.streak + 1, day, at: Date.now() };
  } else return;
  persist();
}

// The learner's own rewrite was right but worded differently from the key.
export function courseUnmark(exId) {
  delete load().course.wrong[exId];
  forget(`wrong:${exId}`);
  persist();
}

// Answer sheets for the official ETS paper tests: { [testId]: { [moduleId]: { answers, key, at } } }.
export function officialState() {
  return load().official;
}

export function officialSave(testId, moduleId, patch) {
  const o = load().official;
  o[testId] ||= {};
  o[testId][moduleId] = { ...(o[testId][moduleId] || {}), ...patch, at: Date.now() };
  persist();
}
