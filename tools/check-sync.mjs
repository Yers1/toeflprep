// Two devices, one account: what was deleted or learned on one must not come back from the other,
// and the newer state of a card, lesson or mistake wins. Run: npm test
import assert from 'node:assert/strict';

const memory = new Map();
globalThis.localStorage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: (k) => memory.delete(k) };
globalThis.window = { addEventListener() {}, dispatchEvent() {} };
globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
const S = await import('../src/core/store.js');

const old = () => ({
  attempts: [{ id: 'a1', ts: 1 }, { id: 'a2', ts: 2 }], external: [{ id: 'e1', ts: 1 }], custom: [],
  cards: { c1: { box: 1, due: 5 } },
  course: { lessons: { l1: { best: 50, done: false, at: 1 } }, wrong: { x1: { streak: 0, day: '2026-12-01' } } },
});
S.mergeData(old(), { silent: true });
S.deleteAttempt('a1');
S.deleteExternalTest('e1');
S.courseUnmark('x1');
const mine = { ...S.gradeCard('c1', 'easy') };
S.mergeData(old(), { silent: true }); // the account copy is still the old one
assert.deepEqual(S.attempts().map((a) => a.id), ['a2'], 'a deleted attempt came back');
assert.equal(S.externalTests().length, 0, 'a deleted outside test came back');
assert.equal(S.courseState().wrong.x1, undefined, 'a learned mistake came back');
assert.deepEqual(S.cardState('c1'), mine, 'an old card replaced a newer one');

const later = Date.now() + 1000;
const other = old();
other.cards.c1 = { box: 4, due: 9e12, at: later };
other.course.lessons.l1 = { best: 100, done: true, at: 3 };
other.course.wrong.x1 = { streak: 0, day: '2026-12-22', at: later };
S.mergeData(other, { silent: true });
assert.equal(S.cardState('c1').box, 4, 'a newer card from the other device was lost');
assert.equal(S.courseState().lessons.l1.best, 100, 'a better lesson result was lost');
assert.ok(S.courseState().wrong.x1, 'a fresh mistake from the other device was lost');
console.log('Sync checks OK');
