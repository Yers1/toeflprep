// Pro purchase through Dodo Payments (merchant of record), no database.
// GET /api/pro?buy=1[&code=X] -> 303 to a Dodo hosted checkout (X = discount code)
// GET /api/pro?payment_id=…   -> Dodo's return URL: verifies the payment with
//                                Dodo, then 303 to #/pro with the Pro code.
// Env: DODO_API_KEY, DODO_PRODUCT_ID (copy from the Dodo dashboard),
//      PRO_SECRET, optional DODO_MODE=test.
import { makeProCode } from './evaluate.js';

const BASE = process.env.DODO_MODE === 'test' ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com';
const KEY = process.env.DODO_API_KEY;
const PRODUCT = process.env.DODO_PRODUCT_ID;
const PRO_DAYS = 30;

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (!KEY || !PRODUCT || !process.env.PRO_SECRET) return res.status(503).send('Payments are not set up yet. Write to hello@6climb.com.');
  const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;

  try {
    if (req.query.buy != null) {
      // FREE14: 14 days of Pro for followers, no payment, until the end of 2026.
      if (req.query.code === 'FREE14' && Date.now() < Date.parse('2027-01-01T00:00:00+05:00')) {
        return res.redirect(303, `/app#/pro?pro=${encodeURIComponent(makeProCode(14, 'free14', process.env.PRO_SECRET))}`);
      }
      const r = await fetch(`${BASE}/checkouts`, {
        method: 'POST',
        headers: { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' },
        // ?code=CLIMB35 pre-applies a Dodo discount code; the field stays editable.
        body: JSON.stringify({
          product_cart: [{ product_id: PRODUCT, quantity: 1 }],
          return_url: `${origin}/api/pro`,
          ...(/^[A-Z0-9]{3,20}$/.test(String(req.query.code || '')) ? { discount_codes: [String(req.query.code)] } : {}),
        }),
      });
      const j = await r.json().catch(() => ({}));
      // A code Dodo does not know: back to the Pro page with a message, not a bare error.
      if (!r.ok && req.query.code) return res.redirect(303, '/app#/pro?promo=invalid');
      if (!r.ok || !j.checkout_url) return res.status(502).send('Could not open the checkout. Please try again.');
      return res.redirect(303, j.checkout_url);
    }

    const id = String(req.query.payment_id || '');
    if (!/^pay_\w{4,60}$/.test(id)) return res.redirect(303, '/#pricing');
    const r = await fetch(`${BASE}/payments/${id}`, { headers: { authorization: `Bearer ${KEY}` } });
    const p = await r.json().catch(() => ({}));
    const paid = r.ok && p.status === 'succeeded' && (p.product_cart || []).some((i) => i.product_id === PRODUCT);
    if (!paid) return res.redirect(303, `/app#/pro?pro=pending&pid=${encodeURIComponent(id)}`);
    // Same payment -> same code: the term starts at the payment date.
    const code = makeProCode(PRO_DAYS, id.slice(4, 24), process.env.PRO_SECRET, new Date(p.created_at || Date.now()));
    return res.redirect(303, `/app#/pro?pro=${encodeURIComponent(code)}`);
  } catch {
    return res.status(502).send('Payment service is not responding. Please try again in a minute.');
  }
}
