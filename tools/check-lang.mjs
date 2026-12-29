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

for (const [from, browser, want] of [['ar', 'en-US', 'ar'], ['tr', 'en-GB', 'tr'], ['ar', 'ru-RU', 'ar'], ['tr', 'tr-TR', 'tr'], ['ru-itp', 'en-US', 'ru']]) {
  fresh();
  assert.equal((await open(`?from=${from}-practice-test`, browser))(), want, `from /${from}/, browser ${browser}`);
  assert.equal((await open('', browser))(), want, `/${from}/ is remembered on the next load`);
}
const lang = await open('?from=ar-practice-test', 'en-US');
assert.equal(lang(), 'ar', 'the last page wins');
updateSettings({ explainLang: 'en' });
assert.equal(lang(), 'en', 'English chosen in Settings wins at once');
assert.equal((await open('?from=tr-practice-test', 'ru-RU'))(), 'en', 'and on the next visit from another page');

for (const from of ['practice-test', 'ru-practice-test', 'itp-practice-test', 'ets-practice-test-score', 'xx-practice-test', 'AR-practice-test', 'ar', '__proto__', '']) {
  fresh();
  assert.equal((await open(`?from=${from}`, 'en-US'))(), 'en', `from=${from} changes nothing`);
}
fresh();
for (const [browser, want] of [['ru-RU', 'ru'], ['kk-KZ', 'ru'], ['ar-EG', 'ar'], ['de-DE', 'en']]) assert.equal((await open('', browser))(), want, `browser ${browser}`);

fresh();
localStorage.getItem = localStorage.setItem = () => { throw new Error('blocked'); };
assert.equal((await open('?from=ar-practice-test', 'en-US'))(), 'ar', 'storage blocked: the page still counts for this visit');
// ---- the dictionaries of the interface
const { translate, setWords } = await import('../src/core/i18n.js');
setWords({ Home: 'Главная', '# min': '# мин', '{} of {}': '{} из {}', 'Next: {}': 'Дальше: {}', 'Practice': 'Практика', 'Practice {}': 'Тренировать {}', '"{}" should be "{}". {}': '«{1}» → «{2}». {3}', 'It is past.': 'Это прошлое.', 'Tasks # of # in {}': '{}: #2, #1' });
for (const [from, to] of [['Home', 'Главная'], ['12 min', '12 мин'], ['3 of 10', '3 из 10'], ['The history of glass', undefined], ['Next: Home', 'Дальше: Главная'],
  ['"build" should be "built". It is past.', '«build» → «built». Это прошлое.'], ['Tasks 2 of 7 in May', 'May: 7, 2'], ['constructor', undefined], ['Practice · 6climb', 'Практика · 6climb']]) assert.equal(translate(from), to, from);
for (const part of ['', '-why']) {
  const langs = await Promise.all(['ru', 'ar', 'tr', 'es', 'id'].map(async (id) => [id, (await import(`../content/i18n/${id}${part}.js`)).default]));
  const keys = Object.keys(langs[0][1]).sort().join('\n');
  for (const [id, d] of langs) {
    assert.equal(Object.keys(d).sort().join('\n'), keys, `content/i18n/${id}${part}.js: other keys than Russian`);
    setWords(d);
    // the price must stay the price: Turkish puts the days first
    for (const k of Object.keys(d)) {
      if (!/\$#.*#/.test(k)) continue;
      let n = 0;
      const en = k.replace(/#/g, () => String(++n + 10));
      const price = (s) => (s.match(/\$\d+/g) || []).sort().join();
      assert.equal(price(translate(en)), price(en), `${id}: ${k}`);
    }
    for (const [k, v] of Object.entries(d)) assert.ok(typeof v === 'string' && v && (!/#/.test(k) || /#/.test(v)), `${id}: ${k}`);
  }
}
console.log('Language checks OK');
