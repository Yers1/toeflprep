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
  '/payments/pay_wait': { status: 'processing', product_cart: cart },
};
globalThis.fetch = async (url) => {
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

const realNow = Date.now;
Date.now = () => Date.parse('2026-12-25T23:59:00+05:00');
assert.match((await call({ buy: '1', code: 'FREE14' })).url, /pro=TP-\d{8}-free14-/);
assert.match((await call({ buy: '1', code: 'TG5' })).url, /pro=TP-\d{8}-tg5-/);
assert.match((await call({ buy: '1', code: 'GROUP7' })).url, /pro=TP-\d{8}-group7-/);
Date.now = () => Date.parse('2026-12-26T00:01:00+05:00');
assert.equal((await call({ buy: '1', code: 'TG5' })).url, 'https://checkout.example/1', 'an ended free code gives no Pro');
Date.now = () => Date.parse('2027-01-15T23:59:00+05:00');
assert.match((await call({ buy: '1', code: 'GROUP7' })).url, /pro=TP-\d{8}-group7-/, 'works until the last minute');
Date.now = () => Date.parse('2027-01-16T00:01:00+05:00');
assert.equal((await call({ buy: '1', code: 'GROUP7' })).url, 'https://checkout.example/1');
Date.now = realNow;

const store = await import('../src/core/store.js');
const day = 864e5;
store.setPro('TP-paid', Date.now() + 30 * day);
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
console.log('Pro checks OK');
