// Leaderboard of the last 24 hours: real learners only, and only those who chose to join (src/core/board.js).
// Fewer than three people in 24 hours: the same board for the last 7 days (span: 'week').
// POST { id }                            -> { top, me, span }   just look; id may be missing
// POST { id, name, done, up, skin, code } -> the same           join, or send finished work: done = moments (ms),
//                                           up = [score growth in 24 hours, in 7 days], code = Pro code for a Pro skin
// POST { id, leave: true }               -> the same           delete my row
// id is a random secret of one browser, so it is never sent back. Table: tools/board.sql
// ponytail: the moments come from the browser, so a cheater can reach the daily cap. Count on the server if that happens.
import { checkProCode } from './evaluate.js';
import { SKINS } from '../src/core/skins.js';

const { SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: KEY } = process.env;
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]{1,19}$/u; // no dots, @ or slashes: no links or emails in public
const RUDE = /fuck|bitch|cunt|nigg|hitler|хуй|хуе|пизд|ебан|ебат|бляд|шлюх/iu;
const RUDE_WORD = /^(shit(ty|head|face|hole)?|bullshit|dipshit|horseshit|fags?|faggot|porn|sex|nazi|сука)$/iu; // whole words only: Essex and Ana Zim are fine
export const PER_DAY = 40;

const DAY = 864e5;
/** Moments of the last 7 days, newest first. A clock up to 10 minutes fast is fine, the future is not. */
export const moments = (list, now = Date.now()) => (Array.isArray(list) ? list : []).map(Number)
  .filter((t) => t > now - 7 * DAY && t < now + 6e5).map((t) => Math.min(t, now)).sort((a, b) => b - a)
  .filter((t, i, all) => !i || all[i - 1] !== t).slice(0, PER_DAY * 7); // one moment is one task
// ponytail: a ceiling, not a guard: the browser counts its own tasks. Check them on the server if someone cheats.
const growth = (x) => Math.max(0, Math.min(2, Math.round((Number(x) || 0) * 10) / 10));
/** Rows of the database -> people in order. Same number: whoever reached it first stands higher. */
export function rank(rows, now = Date.now()) {
  const count = (days) => rows.map((r) => { const at = r.done.filter((t) => t > now - days * DAY); return { ...r, last: at[0], points: Math.min(at.length, PER_DAY * days), up: r.up[days > 1 ? 1 : 0] || 0 }; })
    .filter((r) => r.points).sort((a, b) => b.points - a.points || a.last - b.last);
  const day = count(1);
  return day.length < 3 ? { span: 'week', people: count(7) } : { span: 'day', people: day };
}
export const wear = (skin, code, now = new Date()) => {
  const s = Object.hasOwn(SKINS, String(skin)) ? skin : 'mint';
  return SKINS[s].kind === 'pro' && !checkProCode(code, process.env.PRO_SECRET, now) ? 'mint' : s;
};
const tidy = (s) => String(s ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
const allowed = (s) => NAME.test(tidy(s)); // the letters are fine, so a refusal is about the word
export const cleanName = (s) => { const n = tidy(s); return NAME.test(n) && !RUDE.test(n.replace(/[ _-]/g, '')) && !n.split(/[ _-]/).some((w) => RUDE_WORD.test(w)) ? n : ''; };

// ponytail: counted per server instance, enough against a simple script. Move to the database if fake rows appear.
const joins = new Map();
const tooMany = (ip, now = Date.now()) => { const l = (joins.get(ip) || []).filter((t) => now - t < 36e5); l.push(now); joins.set(ip, l); return l.length > 10; };

async function db(path, opts = {}) {
  const r = await fetch(`${SB}/rest/v1/${path}`, {
    ...opts,
    headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json', ...opts.headers },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`db ${r.status} ${await r.text()}`);
  const text = await r.text(); // an updated row answers 200 with an empty body
  return text ? JSON.parse(text) : null;
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { id, name, done, up, skin, code, leave } = req.body || {};
  const mine = ID.test(id) ? id : '';
  try {
    if (leave && mine) await db(`board?id=eq.${mine}`, { method: 'DELETE', headers: { prefer: 'return=minimal' } });
    else if (name !== undefined) {
      const clean = cleanName(name);
      if (!mine || !clean) return res.status(400).json({ error: allowed(name) ? 'This name cannot be shown here. Choose another one.' : 'Use 2 to 20 letters or numbers. Spaces, - and _ are fine, links are not.' });
      const [old] = await db(`board?id=eq.${mine}&select=id`) || [];
      if (!old && tooMany(String(req.headers?.['x-forwarded-for'] || '').split(',')[0])) return res.status(429).json({ error: 'Too many new names from here. Try again in an hour.' });
      const at = moments(done);
      await db('board', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ id: mine, name: clean, done: at, up: at.length ? [growth(up?.[0]), growth(up?.[1])] : [0, 0], skin: wear(skin, code), last_at: at.length ? new Date(at[0]).toISOString() : null }) });
    }
    // ponytail: the 500 people who worked last, counted here. Count in SQL when there are more.
    const rows = await db(`board?last_at=gt.${new Date(Date.now() - 7 * DAY).toISOString()}&select=id,name,done,up,skin&order=last_at.desc&limit=500`);
    const { span, people } = rank(rows || []);
    const at = mine ? people.findIndex((r) => r.id === mine) : -1;
    return res.status(200).json({
      span,
      top: people.slice(0, 20).map((r, i) => ({ name: r.name, points: r.points, up: r.up, skin: r.skin, me: i === at })),
      me: at < 0 ? null : { place: at + 1, points: people[at].points, up: people[at].up, next: at ? people[at - 1].points - people[at].points : 0, over: at ? people[at - 1].name : '' },
      people: people.length,
    });
  } catch (err) {
    console.error('board:', err.message);
    return res.status(503).json({ error: 'The leaderboard is not available now. Try again later.' });
  }
}
