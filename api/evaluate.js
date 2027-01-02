// Server-side AI scoring for Vercel, so learners need no API key.
// Uses DEEPSEEK_API_KEY if set, otherwise ANTHROPIC_API_KEY.
// GET  /api/evaluate          -> { enabled }
// GET  /api/evaluate?code=…   -> { pro, until, refunded } (checks a Pro code)
// POST /api/evaluate          -> normalized rubric result
// Spend cap: the DeepSeek account is prepaid, so the worst case is its balance.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { buildPrompt } from '../src/shared/prompt.js';
import { RUBRICS } from '../src/data/rubrics.js';

const DEEPSEEK = process.env.DEEPSEEK_API_KEY;
const ANTHROPIC = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.TOEFL_AI_MODEL || (DEEPSEEK ? 'deepseek-v4-pro' : 'claude-sonnet-5');
const LIMIT_PER_HOUR = Number(process.env.TOEFL_AI_HOURLY_LIMIT || 200);
// Without a Pro code. One learner has 3 checks a week, but a class shares one address.
const FREE_PER_HOUR = 40;
const hits = new Map(); // ponytail: per-instance only; the prepaid balance is the real cap

function limited(ip, max) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > max;
}

// Pro code: TP-<YYYYMMDD expiry>-<id>-<signature>. No database: the signature
// proves we issued it. Make codes with `node tools/make-pro-code.mjs <days> <id>`.
const sig = (body, secret) => createHmac('sha256', secret).update(body).digest('base64url').slice(0, 12);

export function makeProCode(days, id, secret, now = new Date()) {
  const exp = new Date(now.getTime() + days * 86400000).toISOString().slice(0, 10).replaceAll('-', '');
  const body = `${exp}-${String(id).replace(/[^\w]/g, '').slice(0, 20) || 'x'}`;
  return `TP-${body}-${sig(body, secret)}`;
}

export function checkProCode(code, secret, now = new Date()) {
  const m = /^TP-(\d{8})-(\w{1,20})-([\w-]{12})$/.exec(String(code || '').trim());
  if (!m || !secret) return null;
  const want = Buffer.from(sig(`${m[1]}-${m[2]}`, secret));
  const got = Buffer.from(m[3]);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const until = Date.UTC(+m[1].slice(0, 4), +m[1].slice(4, 6) - 1, +m[1].slice(6, 8), 23, 59, 59);
  return until > now.getTime() ? until : null;
}

// Full refunds at Dodo turn their Pro code off. The code holds the first 20 characters of the payment id.
// Dodo silent: the last known list stays, so a buyer never loses Pro because of an outage.
// ponytail: the last 100 refunds of 100 days; add pages when there are more.
let refunds = { next: 0, ids: new Set() };
export async function isRefunded(code) {
  const id = String(code).trim().split('-')[2] || '';
  if (id.length !== 20 || !process.env.DODO_API_KEY) return false; // free and hand-made codes have no payment
  if (Date.now() > refunds.next) {
    refunds.next = Date.now() + 60_000;
    try {
      const base = process.env.DODO_MODE === 'test' ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com';
      const since = new Date(Date.now() - 100 * 86400000).toISOString();
      const r = await fetch(`${base}/refunds?status=succeeded&page_size=100&created_at_gte=${since}`, {
        headers: { authorization: `Bearer ${process.env.DODO_API_KEY}` }, signal: AbortSignal.timeout(4000),
      });
      if (!r.ok) throw new Error(String(r.status));
      const ids = (await r.json()).items.filter((x) => !x.is_partial).map((x) => x.payment_id.slice(4, 24));
      refunds = { next: Date.now() + 600_000, ids: new Set(ids) };
    } catch (e) { console.error('dodo refunds', e.message); }
  }
  return refunds.ids.has(id);
}

// One DeepSeek call; returns { json, usage }, or null when it fails, hangs or
// returns no JSON (so the caller can fall back). Failures are logged for Vercel logs.
async function deepseek(model, prompt) {
  let r;
  try {
    r = await fetch('https://api.deepseek.com/chat/completions', {
      signal: AbortSignal.timeout(60_000),
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${DEEPSEEK}` },
      body: JSON.stringify({
        model,
        // Thinking off: the rubric JSON needs no long reasoning, and it would
        // cost ~12 ₸ and ~50 s per check on v4-pro (measured 1 Dec 2026).
        reasoning_effort: 'none',
        max_tokens: 3000,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: prompt.system }, { role: 'user', content: prompt.user }],
      }),
    });
  } catch (e) { console.error('deepseek', model, e.name); return null; }
  if (!r.ok) { console.error('deepseek', model, r.status); return null; }
  const j = await r.json().catch(() => null);
  if (!j) { console.error('deepseek', model, 'unreadable body'); return null; }
  const m = String(j.choices?.[0]?.message?.content || '').match(/\{[\s\S]*\}/);
  try { return { json: JSON.parse(m[0]), usage: j.usage }; } catch {
    console.error('deepseek', model, 'no JSON, finish_reason', j.choices?.[0]?.finish_reason);
    return null;
  }
}

async function ask(prompt) {
  if (DEEPSEEK) {
    // Strong model first; the fast one answers if it fails, so a check never dies.
    const main = await deepseek(MODEL, prompt);
    if (main) return { ...main, model: MODEL };
    const fallback = await deepseek('deepseek-flash', prompt);
    if (fallback) return { ...fallback, model: 'deepseek-flash' };
    throw new Error('AI provider error');
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 2000, system: prompt.system, messages: [{ role: 'user', content: prompt.user }] }),
  });
  if (!r.ok) throw new Error(`AI provider error ${r.status}`);
  const m = (await r.json()).content.map((b) => b.text || '').join('').match(/\{[\s\S]*\}/);
  if (!m) throw new Error('AI provider error: unreadable answer');
  return { json: JSON.parse(m[0]), model: MODEL };
}

export default async function handler(req, res) {
  const enabled = !!(DEEPSEEK || ANTHROPIC);
  res.setHeader('cache-control', 'no-store');

  if (req.method === 'GET') {
    if (req.query?.code != null) {
      const until = checkProCode(req.query.code, process.env.PRO_SECRET);
      const refunded = !!until && await isRefunded(req.query.code);
      const pro = !!until && !refunded;
      return res.status(pro ? 200 : 403).json({ pro, until: pro ? until : null, refunded });
    }
    return res.status(200).json({ enabled });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enabled) return res.status(503).json({ error: 'Server-side AI feedback is not configured.' });

  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { body = {}; }
  const { task, item, response, metrics, lang, code } = body;
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const paid = checkProCode(code, process.env.PRO_SECRET);
  if (limited(ip, paid ? LIMIT_PER_HOUR : FREE_PER_HOUR)) return res.status(429).json({ error: 'Hourly limit reached. Try again later.' });
  if (paid && await isRefunded(code)) return res.status(403).json({ refunded: true, error: 'This payment was refunded, so Pro is off.' });
  if (!RUBRICS[task]) return res.status(400).json({ error: 'Unknown task.' });
  if (!item || typeof response !== 'string') return res.status(400).json({ error: 'Missing item or response.' });
  if (response.length > 8000) return res.status(413).json({ error: 'Response is too long.' });
  // item and metrics also go into the prompt: cap the whole body so nobody pays us by the megabyte.
  if (JSON.stringify(body).length > 20000) return res.status(413).json({ error: 'Request is too large.' });

  try {
    const { json, model, usage } = await ask(buildPrompt({ task, item, response, metrics, lang }));
    res.setHeader('x-ai-model', model);
    if (usage) res.setHeader('x-ai-tokens', `${usage.prompt_tokens || 0} in / ${usage.completion_tokens || 0} out`);
    // Raw rubric JSON; the client normalizes it with normalizeResult().
    return res.status(200).json(json);
  } catch (err) {
    return res.status(502).json({ error: err.message?.startsWith('AI provider') ? err.message : 'AI feedback failed.' });
  }
}
