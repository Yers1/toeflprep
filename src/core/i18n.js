// The interface in the learner's language. The app is written in English; content/i18n/<lang>.js maps an English
// text to its translation, and this file swaps the texts as they appear on the page. No entry = the text stays English.
// The exam itself (tasks, passages, choices, the bars of a running test) is never translated: the real test is in English.
// Keys: "#" stands for a number (#1, #2 in the translation to change the order), "{}" for any text inside
// (translated too when it has its own entry; {1}, {2} to change the order).
import { explainLang } from './ai.js';

// .speak-help: why the microphone or the browser does not hear you. It is not the exam, so it is translated during a task too.
const REVIEW = '.speak-help,.review-q,.listen-review,.review-ctw,.bas-review,.split-review,.repeat-review,.interview-review';
const SKIP = `script,style,textarea,code,del,ins,[translate="no"],.passage,.mcq,.review-q-title,.review-choices,.insert-sentence,.itp-text p,.itp-text h3,.transcript,.transcript-box p,.ctw-text,.prompt-card,.prose,.target,.question-text,.diff,.exam-bar,.task-bar,.itp-foot,.vocab${globalThis.CSS?.supports?.('selector(:has(a))') ? `,.task-body:not(:has(${REVIEW}))` : ''}`;
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
const NUM = /\d+(?:[.,:]\d+)*/g;

let words = {};
let shapes = []; // keys with {} as [regex, kind of every group, translation]

const fill = (text, nums, parts) => {
  let n = 0; let p = 0;
  return text.replace(/#(\d)?|\{(\d)?\}/g, (m, a, b) => (m[0] === '#' ? nums[a ? a - 1 : n++] : parts[b ? b - 1 : p++]) ?? '');
};
export function translate(text) {
  if (Object.hasOwn(words, text)) return words[text];
  // The tab title: without this "Practice {}" takes "Practice · 6climb" as practice of "· 6climb".
  if (text.endsWith(' · 6climb')) return `${translate(text.slice(0, -9)) ?? text.slice(0, -9)} · 6climb`;
  const nums = text.match(NUM) || [];
  const key = text.replace(NUM, '#');
  if (nums.length && Object.hasOwn(words, key)) return fill(words[key], nums, []);
  for (const [re, kinds, to] of shapes) {
    const m = text.match(re)?.slice(1);
    if (m) return fill(to, m.filter((_, i) => kinds[i] === '#'), m.filter((_, i) => kinds[i] !== '#').map((x) => translate(x) ?? x));
  }
  return undefined;
}

export function setWords(dict) {
  words = dict;
  shapes = Object.entries(dict).filter(([k]) => k.includes('{}')).sort((a, b) => b[0].length - a[0].length).map(([k, v]) => {
    const bits = k.split(/(\{\}|#)/);
    // A short key says little, so its gaps take little: "{} of {}" is for "3 of 10", not for "The history of glass".
    const short = (k.match(/[A-Za-z]/g) || []).length < 9 && !/[:“"]/.test(k);
    const gap = !short ? '(.*?)' : /^[{}a-z /]+$/.test(k) ? '([\\d.,:–+-]*|s)' : '(\\S*(?: \\S+){0,3})';
    return [new RegExp(`^${bits.map((b, i) => (i % 2 ? (b === '#' ? '(\\d+(?:[.,:]\\d+)*)' : gap) : b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('')}$`), bits.filter((_, i) => i % 2), v];
  });
}

// The spaces around a text belong to the layout and stay.
function swap(value) {
  const text = value.replace(/\s+/g, ' ').trim();
  if (!/[A-Za-z]{2}/.test(text)) return value;
  const to = translate(text);
  if (to === undefined || to === text) { window.__untranslated?.add(text); return value; }
  // In a right-to-left line "$3.99" turns into "3.99$" unless a left-to-right mark stands before it.
  return value.match(/^\s*/)[0] + (document.documentElement.dir === 'rtl' ? to.replace(/\u200e?\$(?=\d)/g, '\u200e$') : to) + value.match(/\s*$/)[0];
}
function one(node) {
  if (node.parentElement?.closest(SKIP)) return;
  const to = swap(node.data);
  if (to !== node.data) node.data = to;
}
function all(root) {
  if (root.nodeType === 3) { one(root); return; }
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  const walk = document.createTreeWalker(root, 4);
  while (walk.nextNode()) one(walk.currentNode);
  for (const el of [root, ...root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join())]) {
    if (el.closest(SKIP) && !el.matches('textarea')) continue;
    for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const to = swap(v); if (to !== v) el.setAttribute(a, to); } }
  }
}

// Explanations (<lang>-why.js) are three times as long as the menus, so they come after the first screen.
const FILES = {
  ru: [() => import('../../content/i18n/ru.js'), () => import('../../content/i18n/ru-why.js')],
  ar: [() => import('../../content/i18n/ar.js'), () => import('../../content/i18n/ar-why.js')],
  tr: [() => import('../../content/i18n/tr.js'), () => import('../../content/i18n/tr-why.js')],
  es: [() => import('../../content/i18n/es.js'), () => import('../../content/i18n/es-why.js')],
  id: [() => import('../../content/i18n/id.js'), () => import('../../content/i18n/id-why.js')],
};
function changed(m) {
  if (m.type === 'childList') m.addedNodes.forEach(all);
  else if (m.type === 'characterData') one(m.target);
  else if (!m.target.closest(SKIP) || m.target.matches('textarea')) {
    const v = m.target.getAttribute(m.attributeName);
    const to = v && swap(v);
    if (v && to !== v) m.target.setAttribute(m.attributeName, to);
  }
}
// Runs before the first screen is drawn. A dictionary that does not load leaves the app in English.
export async function startLanguage() {
  const lang = explainLang();
  if (!FILES[lang]) return;
  const [menus, why] = FILES[lang];
  let dict;
  try { dict = (await menus()).default; } catch { return; }
  setWords(dict);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  all(document.documentElement);
  // Observers run before the browser paints, so the English text is never seen.
  new MutationObserver((list) => list.forEach(changed)).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  why().then((m) => { setWords({ ...m.default, ...dict }); all(document.documentElement); }, () => { /* explanations stay in English */ });
}
