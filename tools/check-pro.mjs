// Pro must never get lost: runs api/pro.js and the store against a fake Dodo.
//   node tools/check-pro.mjs   (part of npm test)
import assert from 'node:assert/strict';

Object.assign(process.env, { DODO_API_KEY: 'k', DODO_PRODUCT_ID: 'pdt_x', PRO_SECRET: 's' });
const box = {};
globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; }, removeItem: (k) => { delete box[k]; } };
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { referrer: '' });
globalThis.location = { hostname: 'localhost', search: '', hash: '', href: '' };
globalThis.CustomEvent ??= class extends Event {};

const cart = [{ product_id: 'pdt_x' }];
const DODO = {
  '/checkouts': { session_id: 'cks_new1', checkout_url: 'https://checkout.example/1' },
  '/checkouts/cks_paid': { payment_id: 'pay_good', payment_status: 'succeeded' },
  '/checkouts/cks_open': { payment_id: null, payment_status: null },
  '/payments/pay_good': { status: 'succeeded', product_cart: cart, created_at: new Date().toISOString() },
  '/payments/pay_other': { status: 'succeeded', product_cart: [{ product_id: 'pdt_y' }] },
  '/payments/pay_bad1': { status: 'failed', product_cart: cart },
  '/checkouts/cks_back': { payment_id: 'pay_back', payment_status: 'succeeded' },
  '/payments/pay_back': { status: 'succeeded', refund_status: 'full', product_cart: cart, created_at: new Date().toISOString() },
  '/payments/pay_part': { status: 'succeeded', refund_status: 'partial', product_cart: cart, created_at: new Date().toISOString() },
  '/payments/pay_wait': { status: 'processing', product_cart: cart },
};
let sent; // the body of the last checkout
globalThis.fetch = async (url, init) => {
  if (init?.body) sent = JSON.parse(init.body);
  const j = DODO[new URL(url).pathname];
  return { ok: !!j, status: j ? 200 : 404, json: async () => j || {} };
};

const { default: handler } = await import('../api/pro.js');
async function call(query) {
  const out = {};
  const res = { setHeader() {}, status(c) { out.code = c; return res; }, send(t) { out.text = t; return res; }, json(j) { Object.assign(out, j); return res; }, redirect(c, u) { out.code = c; out.url = u; return res; } };
  await handler({ query, headers: { host: 'x' } }, res);
  return out;
}
const PRO = /^\/app#\/pro\?pro=TP-/;
assert.deepEqual(await call({ buy: '1', json: '1' }), { code: 200, url: 'https://checkout.example/1', session: 'cks_new1' });
assert.deepEqual(await call({ buy: '1' }), { code: 303, url: 'https://checkout.example/1' });
assert.match((await call({ payment_id: 'pay_good' })).url, PRO);
assert.match((await call({ session: 'cks_paid', json: '1' })).url, PRO, 'a buyer who never came back');
assert.equal((await call({ session: 'cks_open', json: '1' })).url, null, 'an unpaid checkout gives nothing');
assert.equal((await call({ session: 'cks_nope', json: '1' })).url, null);
assert.match((await call({ payment_id: 'pay_other' })).url, /pro=pending/, 'another product gives no Pro');
assert.match((await call({ payment_id: 'pay_bad1' })).url, /pro=failed/);
assert.match((await call({ payment_id: 'pay_wait' })).url, /pro=pending/);
assert.match((await call({ payment_id: 'pay_nope' })).url, /pro=unknown/);
assert.match((await call({ payment_id: 'pay_back' })).url, /pro=refunded/, 'a fully refunded payment gives no Pro');
assert.match((await call({ session: 'cks_back', json: '1' })).url, /pro=refunded/);
assert.match((await call({ payment_id: 'pay_part' })).url, PRO, 'a partial refund keeps Pro');

// Paying before Pro ends adds 30 days to the days that are left; a code that is made up, spoilt or over adds nothing.
{
  const { makeProCode, checkProCode } = await import('../api/evaluate.js');
  const DAY = 864e5, paidAt = new Date();
  const until = async (pro) => {
    DODO['/payments/pay_more'] = { status: 'succeeded', product_cart: cart, created_at: paidAt.toISOString(), metadata: { pro } };
    return Math.round((checkProCode(new URL((await call({ payment_id: 'pay_more' })).url, 'https://x').hash.split('pro=')[1], 's') - paidAt) / DAY);
  };
  const plain = await until();
  assert.ok(plain === 30 || plain === 31, `30 days: ${plain}`);
  assert.equal(await until(makeProCode(4, 'free14', 's')) - plain, 4, 'the four days left stay');
  assert.equal(await until(makeProCode(4, 'x', 'other secret')), plain, 'a made-up code');
  assert.equal(await until('TP-20991231-x-aaaaaaaaaaaa'), plain, 'a made-up date');
  assert.equal(await until(makeProCode(-3, 'x', 's')), plain, 'Pro that was over when they paid');
  const have = makeProCode(4, 'free14', 's');
  await call({ buy: '1', json: '1', have });
  assert.deepEqual(sent.metadata, { pro: have });
  for (const bad of [undefined, '', 'TP-20991231-x-aaaaaaaaaaaa', ['a', 'b']]) { await call({ buy: '1', json: '1', have: bad }); assert.equal(sent.metadata, undefined, `have=${bad}`); }
}

const realNow = Date.now;
Date.now = () => Date.parse('2026-12-25T23:59:00+05:00');
assert.match((await call({ buy: '1', code: 'FREE14' })).url, /pro=TP-\d{8}-free14-/);
assert.match((await call({ buy: '1', code: 'TG5' })).url, /pro=TP-\d{8}-tg5-/);
assert.match((await call({ buy: '1', code: 'GROUP7' })).url, /pro=TP-\d{8}-group7-/);
// &g= names the centre in the address; only GROUP7 takes it, and only a short plain name.
assert.match((await call({ buy: '1', code: 'GROUP7', g: 'pmci' })).url, /^\/app\?utm_source=b2b&utm_medium=email&utm_campaign=group7&utm_content=pmci#\/pro\?pro=TP-\d{8}-group7-/);
for (const g of ['4flags', 'ieltsacademykg', 'x'.repeat(20)]) assert.ok((await call({ buy: '1', code: 'GROUP7', g })).url.includes(`&utm_content=${g}#/pro?pro=TP-`), g);
for (const g of [undefined, '', 'a', 'PMCI', 'a b', 'x'.repeat(21), 'pmci&utm_source=x', 'pmci#/x', 'pmci\n', ['pmci', 'x']]) {
  assert.match((await call({ buy: '1', code: 'GROUP7', g })).url, /^\/app#\/pro\?pro=TP-\d{8}-group7-/, `bad g: ${JSON.stringify(g)}`);
}
assert.match((await call({ buy: '1', code: 'FREE14', g: 'igad' })).url, /^\/app\?utm_source=instagram&utm_medium=paid&utm_campaign=promo14&utm_content=igad#\/pro\?pro=TP-\d{8}-free14-/);
for (const g of ['IGAD', 'igad2', ' igad', ['igad', 'x']]) assert.match((await call({ buy: '1', code: 'FREE14', g })).url, /^\/app#\/pro\?pro=TP-\d{8}-free14-/, `FREE14 takes only igad: ${JSON.stringify(g)}`);
assert.match((await call({ buy: '1', code: 'TG5', g: 'igad' })).url, /^\/app#\/pro\?pro=TP-/);
for (const code of ['FREE14', 'TG5']) assert.match((await call({ buy: '1', code, g: 'pmci' })).url, /^\/app#\/pro\?pro=TP-/);
assert.equal((await call({ buy: '1', g: 'pmci' })).url, 'https://checkout.example/1', 'a paid checkout ignores g');
Date.now = () => Date.parse('2026-12-26T00:01:00+05:00');
assert.ok((await call({ buy: '1', code: 'IG30XNRWC' })).url.includes(`pro=TP-${new Date(realNow() + 30 * 864e5).toISOString().slice(0, 10).replaceAll('-', '')}-ig30xnrwc-`), 'the Instagram gift is 30 days');
assert.equal((await call({ buy: '1', code: 'TG5' })).url, 'https://checkout.example/1', 'an ended free code gives no Pro');
Date.now = () => Date.parse('2027-01-01T00:01:00+05:00');
assert.equal((await call({ buy: '1', code: 'IG30XNRWC' })).url, 'https://checkout.example/1', 'the gift ends with the year');
Date.now = () => Date.parse('2027-01-04T16:59:00+05:00');
assert.match((await call({ buy: '1', code: 'FREE14' })).url, /pro=TP-\d{8}-free14-/, 'the New Year gift works until 3 January ends');
Date.now = () => Date.parse('2027-01-04T17:01:00+05:00');
assert.equal((await call({ buy: '1', code: 'FREE14' })).url, 'https://checkout.example/1');
Date.now = () => Date.parse('2027-01-15T23:59:00+05:00');
assert.match((await call({ buy: '1', code: 'GROUP7' })).url, /pro=TP-\d{8}-group7-/, 'works until the last minute');
Date.now = () => Date.parse('2027-01-16T00:01:00+05:00');
assert.equal((await call({ buy: '1', code: 'GROUP7' })).url, 'https://checkout.example/1');
Date.now = realNow;

const store = await import('../src/core/store.js');
const day = 864e5;
const { proEnding } = await import('../src/core/ending.js');
assert.equal(proEnding(), 0, 'no Pro, nothing ends');
store.setPro('TP-last', Date.now() + 4 * day);
assert.ok(proEnding() > Date.now(), 'four days left: the offer to add 30');
store.setPro('TP-paid', Date.now() + 30 * day);
assert.equal(proEnding(), 0, 'thirty days left: no offer');
store.setPro('TP-free14', Date.now() + 14 * day);
assert.ok(store.aiQuota().proUntil > Date.now() + 29 * day, 'a shorter code must not cut paid Pro');
store.addAttempt({ kind: 'task', task: 'writing_email', section: 'writing', setId: 'x' });
store.resetAll();
assert.ok(store.aiQuota().pro && !store.attempts().length, 'progress goes, Pro stays');
const other = JSON.parse(box['tp3:data']);
other.ai.proUntil = Date.now() + 60 * day;
box['tp3:data'] = JSON.stringify(other); // what a second tab does
window.dispatchEvent(new Event('storage'));
store.updateSettings({ rate: 1 });
assert.ok(JSON.parse(box['tp3:data']).ai.proUntil > Date.now() + 59 * day, 'a save here keeps what another tab saved');
const { redeemPro } = await import('../src/core/ai.js');
globalThis.fetch = async () => ({ ok: true, json: async () => ({ pro: true, until: Date.now() + 7 * day }) });
assert.equal(await redeemPro('TP-20270101-group7-abcdefghijkl'), 'TP-paid', 'the page shows the longer, paid code');

// A full refund turns the code off; a partial one, a free code and a silent Dodo do not.
{
  const { default: evaluate, makeProCode, isRefunded } = await import('../api/evaluate.js');
  const { adminOk } = await import('../api/support.js');
  const back = 'A'.repeat(20), part = 'B'.repeat(20);
  const code = makeProCode(30, back, 's'), kept = makeProCode(30, part, 's');
  const ask = async (c) => { const o = {}; const res = { setHeader() {}, status(n) { o.code = n; return res; }, json(j) { return Object.assign(o, j); } }; await evaluate({ method: 'GET', query: { code: c }, headers: {} }, res); return o; };
  let calls = 0;
  const realNow2 = Date.now;
  globalThis.fetch = async () => { calls++; throw new Error('down'); };
  assert.equal((await ask(code)).pro, true, 'Dodo is silent: Pro stays');
  Date.now = () => realNow2() + 61_000;
  globalThis.fetch = async () => { calls++; return { ok: true, json: async () => ({ items: [{ payment_id: `pay_${back}xy`, is_partial: false }, { payment_id: `pay_${part}xy`, is_partial: true }] }) }; };
  const r = await ask(code);
  assert.deepEqual([r.code, r.pro, r.until, r.refunded], [403, false, null, true]);
  assert.equal((await ask(kept)).pro, true, 'a partial refund keeps Pro');
  assert.equal(await isRefunded(makeProCode(7, 'group7', 's')), false);
  assert.equal(calls, 2, 'the list is asked once, not at every check');
  Date.now = realNow2;

  // In the browser: Pro goes off and the account copy does not bring it back.
  const { checkRefund } = await import('../src/core/ai.js');
  const before = box['tp3:data'];
  const until = Date.now() + 90 * day;
  store.setPro(code, until);
  const copy = JSON.parse(box['tp3:data']);
  globalThis.fetch = async () => { throw new Error('offline'); };
  await checkRefund();
  assert.ok(store.aiQuota().pro, 'offline: Pro stays');
  globalThis.fetch = async () => ({ ok: false, json: async () => ({ pro: false, refunded: true }) });
  await checkRefund();
  assert.equal(store.aiQuota().pro, false, 'refunded: Pro is off');
  store.mergeData(copy, { silent: true });
  assert.equal(store.aiQuota().pro, false, 'the account copy does not bring it back');
  store.setPro('TP-new', until);
  assert.ok(store.aiQuota().pro, 'a new purchase works');
  box['tp3:data'] = before;
  window.dispatchEvent(new Event('storage'));

  const k = 'k'.repeat(24);
  assert.deepEqual([adminOk(k, k), adminOk('x'.repeat(24), k), adminOk('', k), adminOk('', ''), adminOk('short', 'short')], [true, false, false, false, false]);
}

// The page in place of a locked test says what is inside, with the price; the other locks stay as they were.
const { lockScreen, testLocked } = await import('../src/core/access.js');
const { mount, examSwitch } = await import('../src/core/ui.js');
const { SECTIONS } = await import('../src/tasks/index.js');
const testWall = mount({}, lockScreen('Practice Test 2', '#/tests', true)).innerHTML;
assert.match(testWall, /Practice Test 2 is ready for you/);
assert.match(testWall, /href="#\/pro\?buy=1&amp;keepScroll=1">Get Pro · \$3\.99</);
assert.match(testWall, /all 4 sections, about 75 minutes/);
const mins = Object.values(SECTIONS).map((s) => s.minutes);
assert.deepEqual([mins.length, mins.reduce((a, b) => a + b)], [4, 90], 'the numbers on the locked test page');
const wall = mount({}, lockScreen('Set 3', '#/practice')).innerHTML;
assert.match(wall, /Set 3 is part of Pro/);
assert.match(wall, /href="#\/pro">Get Pro</);
assert.doesNotMatch(wall, /buy=1|ready for you/);
assert.equal(testLocked(1), false, 'no lock with Pro on');

// A locked course module is named in English, by the number it has on the course map.
other.ai.proUntil = 0;
box['tp3:data'] = JSON.stringify(other);
window.dispatchEvent(new Event('storage'));
const { default: course } = await import('../src/views/course.js');
const { COURSE } = await import('../content/course/index.js');
const show = (lesson) => { const el = {}; course(el, { lesson }); return el.innerHTML; };
const n = COURSE.findIndex((m) => m.id === 'punctuation');
assert.ok(show().includes(`<h2>${n}. ${COURSE[n].title}`), 'the number on the course map');
for (const id of ['exam-punctuation', COURSE[n].lessons[0].id]) assert.ok(show(id).includes(`<h1>Module ${n} of the writing course is part of Pro</h1>`), id);

// The Pro page names the sets of the task the visitor came from; anything else gives the usual page.
const { taskOffer } = await import('../src/views/pro.js');
const { TASKS } = await import('../src/tasks/index.js');
const { BANK } = await import('../content/index.js');
for (const id of Object.keys(TASKS)) {
  const o = await taskOffer(id);
  assert.deepEqual([o.name, o.more, o.next], [TASKS[id].name, BANK[id].length - 2, BANK[id][2].id], id);
  assert.equal(o.more + o.others, Object.values(BANK).reduce((n, x) => n + x.length - 2, 0), id);
  assert.ok(o.names.length !== 1 && o.names.length <= 4 && o.names.every((t) => !/^ETS|^[a-z]+-|\d$/.test(t)), `${id}: ${o.names}`);
  assert.ok(BANK[id].length > 3, `${id}: "more sets" needs at least two`);
}
for (const bad of [undefined, '', 'constructor', '__proto__', 'reading_ctw ', '<img src=x>', ['x']]) assert.equal(await taskOffer(bad), null, `bad task: ${String(bad)}`);
assert.match(mount({}, lockScreen('Set 3', '#/practice', false, 'reading_ctw')).innerHTML, /href="#\/pro\?task=reading_ctw&amp;from=locked_set">Get Pro</);
// The switch once shared the class of the running test and broke every test screen (27-28 Dec 2026).
assert.ok(!/class="exam"/.test(mount({}, examSwitch('ibt')).innerHTML), 'examSwitch must not use the class of the test runner');
console.log('Pro checks OK');
