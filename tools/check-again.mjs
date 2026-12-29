// Your mistakes: what comes back, when, and what leaves the list. Run: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const box = new Map();
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.window = { addEventListener() {}, dispatchEvent() {} };
globalThis.document = { addEventListener() {}, visibilityState: 'visible', documentElement: {} };
globalThis.location ??= { hostname: 'localhost', search: '', hash: '', href: '' };
const S = await import('../src/core/store.js');
const { minutes, mistakes, portion, saveTry, againReady, PER_DAY } = await import('../src/core/again.js');
const { BANK } = await import('../content/bank.js');
const { TESTS } = await import('../content/tests.js');
const { itpSet } = await import('../src/core/itp.js');
const { moduleBlocks } = await import('../src/core/testmodel.js');
const { clipKey } = await import('../src/core/audio.js');
const { TASKS } = await import('../src/tasks/index.js');

const DAY = 864e5, noon = new Date(); noon.setHours(12, 0, 0, 0);
const now = +noon;
const off = (q) => (q.answer + 1) % 4;
const count = (l) => l.reduce((n, b) => n + b.keys.length, 0);
const add = (attempts) => S.mergeData({ attempts, external: [], custom: [] }, { silent: true });
const reset = (attempts, done) => { S.attempts().slice().forEach((a) => S.deleteAttempt(a.id)); box.delete('tp3:again'); box.delete('tp3:itp'); add(attempts); if (done) box.set('tp3:itp', JSON.stringify({ runs: {}, done })); };

// a task: one wrong, one without an answer, the rest right
const set = BANK.reading_academic[0];
const size = set.questions.length;
const given = set.questions.map((q, i) => (i === 0 ? off(q) : i === 1 ? null : q.answer));
const task = (id, ts) => ({ id, ts, kind: 'task', task: 'reading_academic', section: 'reading', setId: set.id, score: { correct: size - 2, total: size }, detail: { response: given } });
reset([task('t1', now)]);
assert.equal(againReady('ibt', now), false, 'not on the same day');
let m = await mistakes('ibt', now);
assert.deepEqual([m.due.length, m.later], [0, 1], 'today it only waits');
assert.equal(againReady('ibt', now), false);
assert.equal(againReady('ibt', now + DAY), true, 'the next day it is on Home');
m = await mistakes('ibt', now + DAY);
assert.equal(count(m.due), 1, 'only the wrong answer, not the empty one');
assert.equal(m.due[0].item.questions[0].q, set.questions[0].q);
assert.equal(set.questions.length, size, 'the bank is not changed');

// wrong again: tomorrow; right: gone; a newer wrong answer brings it back
const key = m.due[0].keys[0];
saveTry(key, false, now + DAY);
assert.equal((await mistakes('ibt', now + DAY)).later, 1);
assert.equal(againReady('ibt', now + DAY), false);
assert.equal(count((await mistakes('ibt', now + 2 * DAY)).due), 1);
saveTry(key, true, now + 2 * DAY);
m = await mistakes('ibt', now + 3 * DAY);
assert.deepEqual([m.due.length, m.later], [0, 0]);
assert.equal(againReady('ibt', now + 3 * DAY), false, 'nothing left: the card is gone');
add([task('t2', now + 4 * DAY)]);
assert.equal(againReady('ibt', now + 5 * DAY), true);
assert.equal(count((await mistakes('ibt', now + 5 * DAY)).due), 1);

// a whole iBT test and a whole ITP test answered wrong: every block opens in its engine and is graded
const responses = {};
for (const s of ['reading', 'listening']) for (const mod of ['m1', 'hard']) for (const b of moduleBlocks(TESTS[0], s, mod)) responses[b.ref] = b.task === 'reading_ctw' ? ['zz'] : (b.item.questions || b.item.items).map(off);
const answers = Object.fromEntries(itpSet('l1t1').sections.map((s) => [s.id, s.screens.flatMap((x) => x.questions).map(off)]));
reset([{ id: 'p1', ts: now - DAY, kind: 'test', task: null, setId: TESTS[0].id, score: { band: 1 }, detail: { responses: { ...responses, 'reading.gone.9': [1] } } }],
  [{ id: 'i1', setId: 'l1t1', ts: now - DAY, answers }, { id: 'x', setId: 'removed', ts: now - DAY, answers: {} }]);
const itpDue = (await mistakes('itp', now)).due;
assert.equal(count((await mistakes('ibt', now)).due) + count(itpDue), new Set([...(await mistakes('ibt', now)).due, ...itpDue].flatMap((b) => b.keys)).size, 'iBT and ITP are apart');
m = { due: [...(await mistakes('ibt', now)).due, ...itpDue] };
const keys = m.due.flatMap((b) => b.keys);
assert.equal(new Set(keys).size, keys.length, 'two questions share a key');
assert.equal(keys.filter((k) => k.startsWith('itp:')).length, 140);
assert.ok(keys.some((k) => k.startsWith(`${TESTS[0].id}:listening`)));
for (const b of m.due) {
  const qs = b.item.questions || b.item.items;
  assert.equal(qs.length, b.keys.length);
  if (b.task !== 'itp_sentence') assert.equal(TASKS[b.task].engine.grade(b.item, qs.map((q) => q.answer)).correct, qs.length, b.keys[0]);
}
const p = count(portion(m.due));
assert.ok(p > PER_DAY - 5 && p <= PER_DAY, `a portion of ${p}`);
assert.ok(minutes(portion(m.due)) >= 5 && minutes(portion(m.due)) <= 15, `minutes: ${minutes(portion(m.due))}`);
// every line that a listening question needs has a recording
const { clips } = JSON.parse(readFileSync('audio/manifest.json', 'utf8'));
for (const b of m.due.filter((x) => x.task.startsWith('listening'))) {
  const said = b.item.lines ? b.item.lines.map((l) => [b.item.roles?.[l.speaker] || 'A', l.text]) : b.item.items.map((q) => [q.speaker || 'A', q.prompt]);
  assert.ok(said.length, b.keys[0]);
  for (const [role, text] of said) assert.ok(['A', 'B', 'N'].some((r) => clips.includes(clipKey(role, text)) || clips.includes(clipKey(r, text))), `no recording: ${b.keys[0]} ${text}`);
}
for (const b of m.due.filter((x) => x.task.startsWith('reading'))) assert.ok(b.item.text?.length > 40, `no text: ${b.keys[0]}`);
// a set that has changed since, or left the bank, is passed over
const odd = task('o', now - DAY);
reset([{ ...odd, detail: { response: [...given, 0] } }, { ...odd, id: 'o2', setId: 'gone' }, { ...odd, id: 'o3', detail: undefined }], [{ id: 'i', setId: 'str1', ts: now - DAY, answers: { structure: [3, 3] } }]);
assert.equal((await mistakes('ibt', now)).due.length + (await mistakes('itp', now)).due.length, 0);
assert.equal(againReady('ibt', now), false, 'and the line on Home goes away');

// Build a Sentence: the learner's order of tiles
const bas = BANK.writing_sentence[0];
reset([{ id: 'b1', ts: now - DAY, kind: 'task', task: 'writing_sentence', section: 'writing', setId: bas.id, score: { correct: 1, total: 10 }, detail: { response: bas.items.map((q, i) => (i === 1 ? q.tiles.map((_, k) => k) : i === 2 ? [] : [0])) } }]);
assert.equal((await mistakes('ibt', now)).due.length, bas.items.length - 2, 'one is right and one has no answer');
console.log('Mistakes checks OK');
