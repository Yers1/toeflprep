// The study plan ticks the item that was opened, not the same task on another day,
// and a tick set by hand wins over the automatic one. Run: npm test
import assert from 'node:assert/strict';

const memory = new Map();
globalThis.localStorage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: (k) => memory.delete(k) };
globalThis.window = { addEventListener() {}, dispatchEvent() {} };
globalThis.document = { addEventListener() {}, visibilityState: 'visible', referrer: '' };
globalThis.location = { hostname: 'localhost', search: '', hash: '', href: '' };
const S = await import('../src/core/store.js');
const P = await import('../src/core/planner.js');

const today = P.todayIso();
const y = new Date(); y.setDate(y.getDate() - 1);
const before = P.isoDate(y);
const items = () => [
  { kind: 'task', task: 'writing_email', minutes: 12, label: 'Write an Email' },
  { kind: 'task', task: 'speaking_repeat', minutes: 6, label: 'Listen and Repeat' },
  { kind: 'test', testId: 'pt1', section: 'reading', minutes: 30, label: 'Diagnostic: Reading' },
  { kind: 'test', testId: 'pt1', minutes: 95, label: 'Full test' },
];
const fresh = (done = {}) => {
  S.attempts().map((a) => a.id).forEach(S.deleteAttempt);
  S.savePlan({ created: Date.now() - 3 * 864e5, input: {}, days: [{ date: before, items: items() }, { date: today, items: items() }], done });
  return S.plan();
};
const state = (p) => p.days.map((d) => d.items.map((_, i) => (P.itemDone(p, d, i) ? 1 : 0)).join('')).join(' ');
const open = (p, d, i) => new URLSearchParams(P.planItemHref(p.days[d].items[i], `${p.days[d].date}:${i}`).split('?')[1]); // what the page gets from the link
const email = (extra) => S.addAttempt({ kind: 'task', task: 'writing_email', setId: 'x', ...extra });

let p = fresh();
email({ plan: open(p, 0, 0).get('plan') });
assert.equal(state(p), '1000 0000', 'the item of yesterday, done today');
email({ plan: open(p, 1, 0).get('plan') });
assert.equal(state(p), '1000 1000', 'the item of today');
p = fresh();
email();
assert.equal(state(p), '0000 1000', 'opened outside the plan: counts for today');
p = fresh();
email({ ts: +y });
assert.equal(state(p), '1000 0000', 'an attempt from before this fix still counts for its day');

// tests: one section, then the full one
p = fresh();
assert.equal(open(p, 0, 2).get('section'), 'reading');
S.addAttempt({ kind: 'test', setId: 'pt1', section: 'reading', plan: open(p, 0, 2).get('plan') });
assert.equal(state(p), '0010 0000', 'one section of yesterday');
p = fresh();
S.addAttempt({ kind: 'test', setId: 'pt1', section: 'all', plan: open(p, 0, 3).get('plan') });
assert.equal(state(p), '0001 0000', 'the full test of yesterday');

// by hand
p = fresh();
email();
P.toggleItem(p, p.days[1], 0);
assert.equal(state(p), '0000 0000', 'an automatic tick can be taken off');
P.toggleItem(p, p.days[1], 0);
assert.equal(state(p), '0000 1000', 'and put back');
P.toggleItem(p, p.days[0], 1);
assert.equal(state(p), '0100 1000', 'ticked by hand');
P.toggleItem(p, p.days[0], 1);
S.addAttempt({ kind: 'task', task: 'speaking_repeat', setId: 'x', plan: `${before}:1` });
assert.equal(state(p), '0100 1000', 'a tick set and taken off by mistake does not block the real one');
p = fresh({ [`${today}:0`]: false });
email();
assert.equal(state(p), '0000 1000', 'a false left by the old code never hid the automatic tick: it still does not');
P.toggleItem(p, p.days[1], 0);
email({ plan: `${today}:0` });
assert.equal(state(S.plan()), '0000 1000', 'taken off, then really done from the plan: ticked again');
p = fresh({ [`${before}:0`]: true });
S.mergeData({ attempts: [{ id: 'far', ts: Date.now(), kind: 'task', task: 'speaking_repeat', plan: `${before}:1` }], plan: { days: [], done: {} } }, { silent: true });
assert.equal(state(S.plan()), '1100 0000', 'after a sync the old tick stays and an attempt from the other device finds its item');

// the plan was rebuilt
p = fresh();
email({ plan: `${before}:0` });
S.savePlan({ ...p, created: Date.now() + 1, days: [{ date: today, items: [items()[1], items()[0]] }], done: {} });
assert.equal(state(S.plan()), '01', 'the old item is gone: counts for the day it was done');
p = fresh();
email({ plan: `${today}:1` });
assert.equal(state(p), '0000 1000', 'the number now belongs to another task');
for (const bad of ['', 'x', `${today}:99`, '2020-01-01:0', '__proto__:0']) { p = fresh(); email({ plan: bad }); assert.equal(state(p), '0000 1000', `bad key ${bad}`); }
// Official ETS tests: one near the start and one 6 days before the exam, never on the day of our own full test.
for (const [days, want] of [[5, 0], [8, 1], [13, 1], [14, 2], [42, 2]]) {
  for (const restDay of [null, 0, 3]) for (const testId1 of [null, 'pt1']) for (const hoursPerWeek of [4, 14]) {
    const d = new Date(); d.setDate(d.getDate() + days);
    const plan = P.generatePlan({ testDate: P.isoDate(d), target: 5, hoursPerWeek, current: null, restDay, testId1, testId2: 'pt2' });
    const ets = plan.days.flatMap((x) => x.items.filter((it) => it.kind === 'official').map((it) => ({ ...it, left: P.daysBetween(x.date, P.isoDate(d)), alone: x.items.length === 1 })));
    assert.equal(ets.length, want, `${days} days: ETS tests`);
    if (want) assert.equal(ets.at(-1).left, 6, 'the last one is 6 days before the exam');
    if (want === 2) assert.ok(days - ets[0].left <= 3 && ets[0].testId !== ets[1].testId, 'the first one is at the start');
    assert.ok(ets.every((x) => x.alone), 'nothing else on that day');
  }
}

console.log('Plan checks OK');
