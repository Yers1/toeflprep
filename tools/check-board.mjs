// Leaderboard: names, the count, balloons. node tools/check-board.mjs (part of npm test)
import assert from 'node:assert/strict';
globalThis.window = new EventTarget(); globalThis.document = new EventTarget();
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
process.env.PRO_SECRET = 's';
const { cleanName, moments, rank, wear } = await import('../api/board.js');
const { makeProCode } = await import('../api/evaluate.js');
const { SKINS } = await import('../src/core/skins.js');
for (const ok of ['Aida', 'Aida  K', 'Мадина 7', 'لينا', 'x_y-1', 'Essex', 'Ana Zim', 'Harshit', 'Kinoshita', 'प्रिया']) assert.ok(cleanName(ok), ok);
for (const bad of ['', 'a', 'a.com', 'me@x', '<b>hi', 'x'.repeat(21), 'f u c k', 'nazi', 'bull shit', 'Bullshit', 'Shithead', 'dipshit', null]) assert.equal(cleanName(bad), '', String(bad));
const H = 36e5, NOW = Date.parse('2026-12-29T12:00:00Z');
assert.deepEqual(moments([NOW - H, NOW + 9 * H, NOW - 8 * 24 * H, 'x', NOW + 60e3], NOW), [NOW, NOW - H]);
assert.equal(moments(Array.from({ length: 999 }, (_, i) => NOW - i), NOW).length, 280); assert.deepEqual(moments('no'), []);
const row = (id, ago, up = [0.4, 0.9]) => ({ id, name: id, skin: 'sky', up, done: ago.map((h) => NOW - h * H) });
let r = rank([row('a', [1]), row('b', [3, 5]), row('c', [2, 9, 30]), row('d', [50])], NOW);
assert.equal(r.span, 'day'); assert.deepEqual(r.people.map((p) => [p.id, p.points, p.up]), [['b', 2, 0.4], ['c', 2, 0.4], ['a', 1, 0.4]]); // same number: first to reach it stands higher
r = rank([row('a', [1]), row('c', [2, 9, 30]), row('d', [50])], NOW);
assert.equal(r.span, 'week'); assert.deepEqual(r.people.map((p) => [p.id, p.points, p.up]), [['c', 3, 0.9], ['d', 1, 0.9], ['a', 1, 0.9]]);
assert.equal(rank([row('a', Array(90).fill(1)), row('b', [1]), row('c', [1])], NOW).people[0].points, 40);
const PROCODE = makeProCode(30, 'x', 's');
assert.deepEqual([wear('galaxy'), wear('galaxy', 'TP-20990101-x-aaaaaaaaaaaa'), wear('galaxy', PROCODE), wear('fox'), wear('rose'), wear('toString'), wear()], ['mint', 'mint', 'galaxy', 'fox', 'rose', 'mint', 'mint']);
assert.equal(wear('galaxy', makeProCode(1, 'x', 's', new Date('2020-01-01'))), 'mint', 'an old Pro code wears nothing');
assert.deepEqual(['free', 'pro', 'story'].map((k) => Object.values(SKINS).filter((s) => s.kind === k).length), [6, 8, 3]);
console.log('board: OK');

// The route itself, with a pretend database.
process.env.SUPABASE_URL = 'http://db'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const { default: handler } = await import('../api/board.js?env');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', D = '44444444-4444-4444-8444-444444444444';
const calls = [], now = Date.now();
const people = [{ id: B, name: 'Bo', skin: 'candy', up: [0, 0], done: [now - H, now - H] }, { id: A, name: 'Aida', skin: 'mint', up: [0.4, 1], done: [now - H] }, { id: D, name: 'Di', skin: 'sky', up: [0, 0], done: [now - 30 * H] }];
globalThis.fetch = async (url, o = {}) => { calls.push([o.method || 'GET', url, o.body]); return o.method === 'DELETE' ? new Response(null, { status: 204 }) : o.method ? new Response('', { status: 200 }) : Response.json(url.includes('id=eq') ? [{ id: A }] : people); };
const ask = async (body) => { const out = {}; const res = { setHeader() {}, status(c) { out.code = c; return res; }, json(d) { out.data = d; } }; await handler({ method: 'POST', body }, res); return out; };
const ok = await ask({ id: A, name: 'Aida', done: [now - H, now + 99 * H], up: [0.44, 99], skin: 'galaxy' });
assert.deepEqual(ok.data, { span: 'week', top: [{ name: 'Bo', points: 2, up: 0, skin: 'candy', me: false }, { name: 'Di', points: 1, up: 0, skin: 'sky', me: false }, { name: 'Aida', points: 1, up: 1, skin: 'mint', me: true }], me: { place: 3, points: 1, up: 1, next: 0, over: 'Di' }, people: 3 });
const sent = () => JSON.parse(calls.filter(([m]) => m === 'POST').at(-1)[2]);
assert.deepEqual(sent(), { id: A, name: 'Aida', done: [now - H], up: [0.4, 2], skin: 'mint', last_at: new Date(now - H).toISOString() });
await ask({ id: A, name: 'Aida', done: [now - H, now - H], up: [5, 5] }); assert.deepEqual([sent().done, sent().up], [[now - H], [2, 2]]); // the same moment twice is one task
await ask({ id: A, name: 'Aida', up: [5, 5] }); assert.deepEqual([sent().done, sent().up, sent().last_at], [[], [0, 0], null]);
assert.ok(!JSON.stringify(ok).includes(B), 'the secret id of another learner must never leave the server');
assert.equal((await ask({ id: A, name: 'a.com' })).code, 400);
assert.equal((await ask({ id: 'x&id=neq.0', leave: true })).code, 200);
assert.ok(!calls.some(([m, u]) => m === 'DELETE' || u.includes('neq')), 'a broken id must not reach the database');
assert.equal((await ask({ id: A, leave: true })).data.people, 3);
assert.equal(calls.filter(([m, u]) => m === 'DELETE' && u.endsWith(`id=eq.${A}`)).length, 1);
console.log('board route: OK');

// Refusals say what is wrong; a script cannot add names for ever.
assert.match((await ask({ id: A, name: 'a.com', points: 1 })).data.error, /2 to 20/);
assert.match((await ask({ id: A, name: 'nazi', points: 1 })).data.error, /cannot be shown/);
const C = '33333333-3333-4333-8333-333333333333';
globalThis.fetch = async (url, o = {}) => (o.method ? new Response('', { status: 201 }) : Response.json([]));
assert.deepEqual((await ask({ id: C })).data.me, null);
const codes = []; for (let i = 0; i < 12; i++) codes.push((await ask({ id: C, name: 'Bot', points: 1 })).code);
assert.equal(codes[0], 200); assert.equal(codes.at(-1), 429);

// The browser side: blocked storage never joins; after Leave nothing is sent again.
const { join, leave, joined, scoreGrowth, recent, mySkin, wearSkin, openStory, skinOpen } = await import('../src/core/board.js');
let out = [];
globalThis.fetch = async (u, o) => { out.push(JSON.parse(o.body)); return Response.json({ top: [], me: null }); };
await assert.rejects(join('Aida'), /does not save/); assert.equal(out.length, 0);
const box = {}; globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; }, removeItem: (k) => { delete box[k]; } };
await join('Aida'); assert.equal(joined().name, 'Aida');
window.dispatchEvent(new Event('tp:data')); await leave();
await new Promise((r) => setTimeout(r, 5300));
assert.deepEqual(out.map((x) => (x.leave ? 'leave' : 'send')), ['send', 'leave']); assert.equal(joined(), null);
globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
await assert.rejects(join('Aida'), /not load|connection/); const kept = joined().id; // it may have arrived: the id stays, so a second try is no double
globalThis.fetch = async (u, o) => { out.push(JSON.parse(o.body)); return Response.json({ error: 'no' }, { status: 503 }); };
await assert.rejects(join('Aida')); assert.equal(out.at(-1).id, kept);
box['tp3:board'] = 'null'; globalThis.fetch = async () => Response.json({ error: 'name' }, { status: 400 });
await assert.rejects(join('x')); assert.equal(joined(), null);
const { drillAddResult } = await import('../src/core/store.js'); const { finished } = await import('../src/core/streak.js');
drillAddResult('2020-01-01', { correct: 1, total: 1 }); assert.ok(Math.abs(finished()[0] - Date.now()) < 5000, 'a drill counts at its own moment');
const task = (section, h, band) => ({ kind: 'task', section, ts: NOW - h * H, score: { band } });
assert.equal(scoreGrowth(1, [task('reading', 1, 5), task('reading', 30, 4)], NOW), 0.5);
assert.equal(scoreGrowth(1, [task('writing', 1, 5)], NOW), 0, 'a first score is not growth');
assert.equal(scoreGrowth(1, [task('reading', 1, 2), task('reading', 30, 4)], NOW), 0, 'a fall is not shown');
assert.deepEqual(recent(1, [NOW - H, NOW - 25 * H, NOW + H], NOW), [NOW - H]);
wearSkin('galaxy'); assert.equal(mySkin(), 'mint', 'no Pro, no Pro balloon');
wearSkin('fox'); assert.equal(mySkin(), 'mint'); openStory(); assert.equal(mySkin(), 'fox'); assert.ok(skinOpen('aurora') && skinOpen('donut')); assert.ok(!skinOpen('nope'));
console.log('board browser: OK');
