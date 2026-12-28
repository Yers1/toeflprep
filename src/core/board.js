// This browser's place on the leaderboard. Nothing is sent until the learner picks a name.
// It counts tasks, tests and lessons of the last 24 hours, the same work that feeds the streak.
import { finished } from './streak.js';
import { attempts, proCode } from './store.js';
import { attemptBand } from './scoring.js';
import { isPro } from './access.js';
import { SKINS, FREE_SKINS } from './skins.js';

const KEY = 'tp3:board', SKIN = 'tp3:skin', STORY = 'tp3:skin-story', UP = 'tp3:board-up', DAY = 864e5;
let timer = 0;
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* storage blocked */ } };
export const joined = () => get(KEY);
const keep = (v) => put(KEY, v);

// ---- balloons ----
export const openStory = () => put(STORY, 1);
export const skinOpen = (id) => ({ free: true, pro: isPro(), story: !!get(STORY) })[SKINS[id]?.kind] || false;
export const mySkin = () => { const s = get(SKIN); return s && skinOpen(s) ? s : 'mint'; };
export const wearSkin = (id) => put(SKIN, id);

// ---- the numbers ----
export const recent = (days, at = finished(), now = Date.now()) => at.filter((t) => t > now - days * DAY && t <= now);
/** How much the average practice score rose in these days, over the sections that had a score before. */
export function scoreGrowth(days, list = attempts(), now = Date.now()) {
  const mean = (section, to) => {
    const b = list.filter((a) => a.section === section && a.kind === 'task' && a.ts <= to).slice(0, 8).map(attemptBand).filter((x) => x != null);
    return b.length ? b.reduce((x, y) => x + y, 0) / b.length : null;
  };
  const both = ['reading', 'listening', 'writing', 'speaking'].map((s) => [mean(s, now - days * DAY), mean(s, now)]).filter(([was]) => was != null);
  return both.length ? Math.max(0, Math.round(both.reduce((x, [was, is]) => x + is - was, 0) / both.length * 10) / 10) : 0;
}
const report = () => ({ done: recent(7).sort((a, b) => b - a).slice(0, 280), up: [scoreGrowth(1), scoreGrowth(7)], skin: mySkin(), ...(SKINS[mySkin()].kind === 'pro' && { code: proCode() }) });

async function call(body) {
  const r = await fetch('/api/board', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => ({ json: async () => ({}) }));
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || 'The leaderboard did not load. Check the connection.'), { refused: r.status === 400 || r.status === 429 });
  if (!boardUp()) { put(UP, 1); showLinks(); }
  return data;
}
let last = Promise.resolve();
export const refresh = () => { const me = joined(); return last = call(me ? { ...me, ...report() } : {}); };
export async function join(name) {
  const old = joined();
  const me = { id: old?.id || crypto.randomUUID(), name };
  keep(me);
  if (joined()?.id !== me.id) throw new Error('Your browser does not save data here, so you could not leave the board later. Open 6climb in a normal window.');
  if (!get(SKIN)) wearSkin(FREE_SKINS[Math.floor(Math.random() * FREE_SKINS.length)]); // so the sky is not all one colour
  try { return await call({ ...me, ...report() }); } catch (err) { if (err.refused) keep(old); throw err; } // no answer: the row may exist, so its id stays
}
export async function leave() {
  const me = joined();
  clearTimeout(timer);
  keep(null);
  await last.catch(() => {}); // a number on its way would put the row back
  try { return await call({ id: me?.id, leave: true }); } catch (err) { keep(me); throw err; }
}

// The links to Leaders stay hidden until the server has answered once (no table in the database = 503): asked once a visit.
export const boardUp = () => !!get(UP);
const showLinks = () => globalThis.document?.documentElement?.classList.toggle('board-up', boardUp());
showLinks();
if (!boardUp() && globalThis.document?.documentElement) setTimeout(() => refresh().catch(() => {}), 2500);

// Finished work goes up by itself, but only for those who joined.
window.addEventListener('tp:data', () => { if (joined()) { clearTimeout(timer); timer = setTimeout(() => refresh().catch(() => {}), 5000); } });
