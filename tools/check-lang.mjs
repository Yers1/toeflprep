// The language of the explanations: the choice in Settings, then the page the learner came from, then the browser.
//   node tools/check-lang.mjs   (part of npm test)
import assert from 'node:assert/strict';

const box = {};
globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: (k) => { delete box[k]; } };
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { referrer: '' });
globalThis.location = { hostname: 'localhost', search: '', hash: '', href: '' };
globalThis.CustomEvent ??= class extends Event {};
const { updateSettings } = await import('../src/core/store.js');

let n = 0;
async function open(search, language) { // a page load: the module runs again, storage stays
  location.search = search;
  Object.defineProperty(globalThis, 'navigator', { value: { language }, configurable: true });
  return (await import(`../src/core/ai.js?load=${n++}`)).explainLang;
}
const fresh = () => { for (const k in box) delete box[k]; updateSettings({ explainLang: '' }); };

for (const [from, browser, want] of [['ar', 'en-US', 'ar'], ['tr', 'en-GB', 'tr'], ['ar', 'ru-RU', 'ar'], ['tr', 'tr-TR', 'tr']]) {
  fresh();
  assert.equal((await open(`?from=${from}-practice-test`, browser))(), want, `from /${from}/, browser ${browser}`);
  assert.equal((await open('', browser))(), want, `/${from}/ is remembered on the next load`);
}
const lang = await open('?from=ar-practice-test', 'en-US');
assert.equal(lang(), 'ar', 'the last page wins');
updateSettings({ explainLang: 'en' });
assert.equal(lang(), 'en', 'English chosen in Settings wins at once');
assert.equal((await open('?from=tr-practice-test', 'ru-RU'))(), 'en', 'and on the next visit from another page');

for (const from of ['practice-test', 'ru-practice-test', 'ets-practice-test-score', 'xx-practice-test', 'AR-practice-test', 'ar', '__proto__', '']) {
  fresh();
  assert.equal((await open(`?from=${from}`, 'en-US'))(), 'en', `from=${from} changes nothing`);
}
fresh();
for (const [browser, want] of [['ru-RU', 'ru'], ['kk-KZ', 'ru'], ['ar-EG', 'ar'], ['de-DE', 'en']]) assert.equal((await open('', browser))(), want, `browser ${browser}`);

fresh();
localStorage.getItem = localStorage.setItem = () => { throw new Error('blocked'); };
assert.equal((await open('?from=ar-practice-test', 'en-US'))(), 'ar', 'storage blocked: the page still counts for this visit');
console.log('Language checks OK');
