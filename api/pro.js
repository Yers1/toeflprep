// Pro purchase through Dodo Payments (merchant of record), no database.
// GET /api/pro?buy=1[&code=X] -> 303 to a Dodo hosted checkout (X = discount code)
//                                &have=TP-… the Pro code that is on now: its days are kept, 30 are added
//                                &code=GROUP7&g=pmci tags the visit with the centre (utm_content)
// GET /api/pro?payment_id=…   -> Dodo's return URL: verifies the payment with
//                                Dodo, then 303 to #/pro with the Pro code.
// GET /api/pro?session=cks_…  -> the same for a buyer who never came back from the checkout.
// &json=1 -> 200 {url, session} instead of a redirect; url is null while nothing is paid.
// Env: DODO_API_KEY, DODO_PRODUCT_ID (copy from the Dodo dashboard),
//      PRO_SECRET, optional DODO_MODE=test.
import { makeProCode, checkProCode } from './evaluate.js';

const BASE = process.env.DODO_MODE === 'test' ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com';
const KEY = process.env.DODO_API_KEY;
const PRODUCT = process.env.DODO_PRODUCT_ID;
const PRO_DAYS = 30;
// Free Pro for followers, no payment: code -> [days from activation, when the code stops working].
// Anyone can use a code until then: activations are not counted.
const FREE = new Map([
  ['FREE14', [14, '2027-01-04T17:00:00+05:00']], // New Year gift: 3 January ends everywhere on Earth
  ['IG30XNRWC', [30, '2027-01-01T00:00:00+05:00']], // Instagram giveaway, sent by hand in DMs
  ['TG5', [5, '2026-12-26T00:00:00+05:00']], // Telegram group
  ['GROUP7', [7, '2027-01-16T00:00:00+05:00']], // groups of centres and teachers
]);

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (!KEY || !PRODUCT || !process.env.PRO_SECRET) return res.status(503).send('Payments are not set up yet. Write to hello@6climb.com.');
  const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  const go = (url, session) => (req.query.json != null ? res.status(200).json({ url, session }) : res.redirect(303, url || '/app#/pro'));
  const dodo = (path) => fetch(`${BASE}${path}`, { headers: { authorization: `Bearer ${KEY}` } });

  try {
    if (req.query.buy != null) {
      const [days, end] = FREE.get(req.query.code) || [];
      if (days && Date.now() < Date.parse(end)) {
        const g = String(req.query.g || '');
        const tag = req.query.code === 'GROUP7' && /^[a-z0-9]{2,20}$/.test(g) ? `?utm_source=b2b&utm_medium=email&utm_campaign=group7&utm_content=${g}`
          : req.query.code === 'FREE14' && g === 'igad' ? '?utm_source=instagram&utm_medium=paid&utm_campaign=promo14&utm_content=igad' : ''; // the paid Instagram video
        return go(`/app${tag}#/pro?pro=${encodeURIComponent(makeProCode(days, req.query.code.toLowerCase(), process.env.PRO_SECRET))}`);
      }
      const r = await fetch(`${BASE}/checkouts`, {
        method: 'POST',
        headers: { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' },
        // ?code=CLIMB35 pre-applies a Dodo discount code; the field stays editable.
        body: JSON.stringify({
          product_cart: [{ product_id: PRODUCT, quantity: 1 }],
          return_url: `${origin}/api/pro`,
          ...(checkProCode(req.query.have, process.env.PRO_SECRET) ? { metadata: { pro: String(req.query.have).trim() } } : {}),
          ...(/^[A-Z0-9]{3,20}$/.test(String(req.query.code || '')) ? { discount_codes: [String(req.query.code)] } : {}),
        }),
      });
      const j = await r.json().catch(() => ({}));
      // A code Dodo does not know: back to the Pro page with a message, not a bare error.
      if (!r.ok && req.query.code) return go('/app#/pro?promo=invalid');
      if (!r.ok || !j.checkout_url) return res.status(502).send('Could not open the checkout. Please try again.');
      return go(j.checkout_url, j.session_id);
    }

    let id = String(req.query.payment_id || '');
    if (/^cks_\w{4,60}$/.test(String(req.query.session || ''))) {
      const s = await dodo(`/checkouts/${req.query.session}`).then((x) => x.json()).catch(() => ({}));
      if (s.payment_status !== 'succeeded') return go(null);
      id = String(s.payment_id || '');
    }
    if (!/^pay_\w{4,60}$/.test(id)) return res.redirect(303, '/#pricing');
    const r = await dodo(`/payments/${id}`);
    const p = await r.json().catch(() => ({}));
    const refunded = p.refund_status === 'full'; // Dodo keeps the refund apart from the payment status
    const paid = r.ok && p.status === 'succeeded' && !refunded && (p.product_cart || []).some((i) => i.product_id === PRODUCT);
    const state = r.status === 404 ? 'unknown' : refunded ? 'refunded' : ['failed', 'cancelled'].includes(p.status) ? 'failed' : 'pending';
    if (!paid) return go(`/app#/pro?pro=${state}&pid=${encodeURIComponent(id)}`);
    // Same payment -> same code: the term starts at the payment date, or when the Pro that was on then ends.
    // The signed code is kept, not a date: metadata can also come from a link that anyone can write.
    const at = new Date(p.created_at || Date.now());
    const code = makeProCode(PRO_DAYS, id.slice(4, 24), process.env.PRO_SECRET, new Date(checkProCode(p.metadata?.pro, process.env.PRO_SECRET, at) || at));
    return go(`/app#/pro?pro=${encodeURIComponent(code)}`);
  } catch {
    return res.status(502).send('Payment service is not responding. Please try again in a minute.');
  }
}
