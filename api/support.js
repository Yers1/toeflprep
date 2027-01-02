// Help chat: the learner writes, the AI assistant answers at once, and anything it
// cannot settle waits for a person, who replies from #/admin. Messages live in the
// Supabase table support_messages (RLS on, no policies: only this server reads it).
// GET  /api/support?thread=…                    -> { messages }
// POST /api/support { thread, text, where }      -> { messages } (adds the AI answer)
// Admin (header x-admin-key = ADMIN_KEY):
// GET  /api/support?admin=1                     -> { threads }
// GET  /api/support?admin=1&thread=…            -> { messages }
// POST /api/support { admin: true, thread, text }

import { timingSafeEqual } from 'node:crypto';

const { SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: KEY, DEEPSEEK_API_KEY: DEEPSEEK, ADMIN_KEY = '' } = process.env;
// Its own key, not PRO_SECRET: whoever reads the chats must not be able to make Pro codes. Under 24 characters: admin stays closed.
export const adminOk = (given, want = ADMIN_KEY) => {
  const a = Buffer.from(String(given || '')), b = Buffer.from(want);
  return b.length >= 24 && a.length === b.length && timingSafeEqual(a, b);
};
const AI_PER_DAY = 20;
const THREAD = /^[\w-]{16,64}$/;
// A new thread id resets the daily AI cap, so also cap messages per IP.
// ponytail: per-instance only, like /api/evaluate; the prepaid DeepSeek balance is the real cap.
const PER_IP_HOUR = 30;
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > PER_IP_HOUR;
}

async function db(path, opts = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, {
    ...opts,
    headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json', prefer: 'return=representation', ...opts.headers },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`db ${r.status} ${await r.text()}`);
  return r.json();
}

const thread = (id) => db(`support_messages?thread=eq.${id}&select=id,role,text,created_at&order=id.asc&limit=200`);
const add = (row) => db('support_messages', { method: 'POST', body: JSON.stringify(row) });

const SYSTEM = `You are the help assistant of 6climb.com, a practice site for the TOEFL iBT 2026 format.
Answer in the language the learner writes in. Be short (1-4 sentences), friendly and concrete.
Facts you may use, and nothing beyond them:
- 6climb has practice tasks for Reading, Listening, Writing and Speaking in the 2026 format, full practice tests with a score report, a study plan, flashcards, a listening drill and a list of the learner's repeating errors.
- AI feedback scores Writing and Speaking by the official rubric. Free: 3 AI checks a week. Pro: $3.99 for 30 days, unlimited AI checks, bought on the Pro page (menu: Pro). Refund: the full price if the person writes to hello@6climb.com within 3 days of paying, with the payment ID. A Pro code is entered on the same page.
- Scores on 6climb are estimates, not official ETS scores. Never promise a score or a full score.
- Speaking: speech is recognized by the browser; Chrome or Edge on a computer work best, and the microphone must be allowed for 6climb. If an answer shows "No speech was recognized", the recording is still there: listen to it, type what you said into the transcript box and press "Re-score with edited transcript".
- Progress is saved in this browser; signing in with Google (top right) syncs it between devices.
Hand the message to the team (set "human": true and say a person from 6climb will reply here, in this chat) when it is: a bug or something broken, a mistake in a task or answer key, anything about payment, refunds or a Pro code that does not work, a complaint, a request for a feature, or anything you are not sure about. Never invent features, prices, dates or policies.
Return JSON only: {"reply": "...", "human": true|false}`;

async function aiAnswer(history) {
  if (!DEEPSEEK) return { reply: 'Thanks! A person from 6climb will reply here.', human: true };
  try {
    const r = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(30_000),
      headers: { 'content-type': 'application/json', authorization: `Bearer ${DEEPSEEK}` },
      body: JSON.stringify({
        model: process.env.TOEFL_AI_MODEL || 'deepseek-v4-pro', // the model /api/evaluate already runs on
        reasoning_effort: 'none',
        max_tokens: 600,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: SYSTEM }, ...history.slice(-20).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }))],
      }),
    });
    const j = JSON.parse((await r.json()).choices[0].message.content.match(/\{[\s\S]*\}/)[0]);
    if (typeof j.reply === 'string' && j.reply.trim()) return { reply: j.reply.trim().slice(0, 1500), human: !!j.human };
  } catch (e) { console.error('support ai', e.message); }
  return { reply: 'Thanks! A person from 6climb will reply here.', human: true };
}

function body(req) {
  try { return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { return {}; }
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (!SB || !KEY) return res.status(503).json({ error: 'Chat is not set up.' });
  const b = req.method === 'POST' ? body(req) : {};
  const isAdmin = req.query?.admin != null || b.admin;
  if (isAdmin && !adminOk(req.headers['x-admin-key'])) return res.status(403).json({ error: 'Wrong key.' });
  const id = String(req.query?.thread || b.thread || '');

  try {
    if (req.method === 'GET') {
      if (isAdmin && !id) {
        const rows = await db('support_messages?select=thread,role,text,meta,created_at&order=id.desc&limit=1000');
        const threads = new Map();
        for (const m of rows) {
          const t = threads.get(m.thread) || { thread: m.thread, last: m.created_at, preview: '', count: 0, waiting: null };
          t.count++;
          if (!t.preview && m.role === 'user') t.preview = m.text; // the learner's latest words, not the AI's
          // Rows come newest first: the first handoff or admin reply seen decides.
          if (t.waiting === null && m.role === 'admin') t.waiting = false;
          if (t.waiting === null && m.meta?.human) t.waiting = true;
          if (m.meta?.where && !t.where) t.where = m.meta.where;
          threads.set(m.thread, t);
        }
        return res.status(200).json({ threads: [...threads.values()].map((t) => ({ ...t, waiting: !!t.waiting })) });
      }
      if (!THREAD.test(id)) return res.status(400).json({ error: 'Bad thread.' });
      return res.status(200).json({ messages: await thread(id) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const text = String(b.text || '').trim().slice(0, 2000);
    if (!THREAD.test(id) || !text) return res.status(400).json({ error: 'Empty message.' });

    if (isAdmin) {
      await add({ thread: id, role: 'admin', text });
      return res.status(200).json({ messages: await thread(id) });
    }

    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    if (limited(ip)) return res.status(429).json({ error: 'Too many messages. Try again in an hour.' });
    const where = String(b.where || '').slice(0, 120) || undefined;
    await add({ thread: id, role: 'user', text, meta: where ? { where } : null });
    const history = await thread(id);
    const today = new Date().toISOString().slice(0, 10);
    const aiToday = history.filter((m) => m.role === 'ai' && m.created_at.startsWith(today)).length;
    if (aiToday >= AI_PER_DAY) {
      await add({ thread: id, role: 'ai', text: 'The assistant has answered a lot today. A person from 6climb will read this and reply here.', meta: { human: true } });
    } else {
      const ai = await aiAnswer(history);
      await add({ thread: id, role: 'ai', text: ai.reply, meta: ai.human ? { human: true } : null });
    }
    return res.status(200).json({ messages: await thread(id) });
  } catch (e) {
    console.error('support', e.message);
    return res.status(502).json({ error: 'Could not reach the chat. Try again in a minute.' });
  }
}
