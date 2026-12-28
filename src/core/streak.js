// Days in a row. A day counts once the app was opened on it; days with saved
// work from before this feature count too. Dates are the learner's local dates.
import { load, markDay } from './store.js';

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function shift(day, n) {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
}

// The flame changes with the length of the run. Colours: deep, mid, light, core.
export const LEVELS = [
  { from: 1, name: 'Spark', pal: ['#8f1409', '#e8341a', '#ff7a3d', '#ffd9b0'] },
  { from: 2, name: 'Ember', pal: ['#b3260a', '#ff5a1f', '#ff9a3c', '#ffe6b8'] },
  { from: 3, name: 'Campfire', pal: ['#c43a06', '#ff7d12', '#ffb52e', '#fff3c9'] },
  { from: 7, name: 'Bonfire', pal: ['#d65f00', '#ffa014', '#ffd447', '#fffbe3'] },
  { from: 14, name: 'Mint fire', pal: ['#00806f', '#00d8bb', '#6ff7df', '#f0fffc'] },
  { from: 30, name: 'Blue flame', pal: ['#0f48d8', '#2f8dff', '#79c8ff', '#f1fbff'] },
  { from: 50, name: 'Violet flame', pal: ['#4a1fd1', '#8a4dff', '#c19bff', '#f8f1ff'] },
  { from: 100, name: 'Plasma', pal: ['#a3068f', '#ff2fb4', '#ff8fd6', '#fff0fa'] },
  { from: 200, name: 'White heat', pal: ['#3f86c9', '#a9dcff', '#e2f5ff', '#ffffff'] },
  { from: 365, name: 'Eternal flame', pal: ['#ff3d6e', '#ffb020', '#fff0b8', '#ffffff'], prism: ['#ff4d5e', '#ff9a2e', '#ffe14d', '#3df0b5', '#45b7ff', '#a777ff', '#ff6fd0'] },
];
export const levelOf = (days) => LEVELS.reduce((l, x, i) => (days >= x.from ? i : l), 0);

// The moment of every finished task, test and lesson. A drill counts once a day; old records have only the day: noon stands for it.
export function finished() {
  const d = load();
  const at = d.attempts.map((a) => +new Date(a.ts));
  Object.values(d.course.lessons || {}).forEach((l) => { if (l.at) at.push(+new Date(l.at)); });
  Object.entries(d.drill.log || {}).forEach(([k, x]) => at.push(x.at || +new Date(`${k}T12:00:00`)));
  try { JSON.parse(localStorage.getItem('tp3:itp')).done.forEach((x) => at.push(+new Date(x.ts))); } catch { /* no ITP results (core/itp.js) */ }
  return at;
}

// day -> finished tasks and lessons (0 = only opened the app).
export function activity() {
  const days = {};
  Object.keys(load().days).forEach((k) => { days[k] = 0; });
  finished().forEach((t) => { const k = iso(new Date(t)); days[k] = (days[k] || 0) + 1; });
  return days;
}

export function streak(days = activity(), today = iso(new Date())) {
  let current = 0;
  for (let k = today; k in days; k = shift(k, -1)) current++;
  let longest = 0, run = 0, prev = '';
  Object.keys(days).sort().forEach((k) => {
    run = prev && shift(prev, 1) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = k;
  });
  return { current, longest, total: Object.keys(days).length };
}

export const workedToday = () => activity()[iso(new Date())] > 0;

// Counts today. True when the full-screen streak is due: once a day, after the first
// finished task, test or lesson of that day.
const SHOWN = 'tp3:streak-day';
export function checkIn() {
  const today = iso(new Date());
  markDay(today);
  try {
    return localStorage.getItem(SHOWN) !== today && workedToday();
  } catch { return false; } // no storage: it would come back on every load
}
export function shownToday() {
  try { localStorage.setItem(SHOWN, iso(new Date())); } catch { /* ignore */ }
}

// The flame breathes by morphing its outline; still = a plain icon.
const OUT = [
  'M32 2C36 17 56 26 56 50C56 67 45 78 32 78C19 78 8 67 8 50C8 40 13 33 18 27C19 35 23 38 26 36C31 32 26 17 32 2Z',
  'M36 4C35 18 57 28 56 50C56 67 45 78 32 78C19 78 8 67 8 50C8 41 11 36 14 29C18 36 23 39 27 36C32 31 30 17 36 4Z',
  'M28 5C35 17 54 25 56 50C56 67 45 78 32 78C19 78 8 67 8 50C8 39 15 34 20 25C19 34 22 38 25 36C29 32 23 19 28 5Z',
];
const IN = [
  'M33 40C35 48 45 52 45 62C45 70 39 75 32 75C25 75 19 70 19 62C19 55 24 52 26 46C28 51 32 48 33 40Z',
  'M35 43C35 50 45 53 45 62C45 70 39 75 32 75C25 75 19 70 19 62C19 56 22 53 24 48C27 52 33 50 35 43Z',
  'M30 41C34 48 45 52 45 62C45 70 39 75 32 75C25 75 19 70 19 62C19 54 25 52 27 45C27 51 30 48 30 41Z',
];
const part = (cls, p, still) => `<path class="${cls}" d="${p[0]}">${still ? '' : `<animate attributeName="d" values="${[...p, p[0]].join(';')}" dur="1.1s" repeatCount="indefinite"/>`}</path>`;
export const flameSvg = (still = true, { pal } = LEVELS[levelOf(streak().current)]) => `<svg class="flame" style="--out:${pal[1]};--in:${pal[3]}" viewBox="0 0 64 80" aria-hidden="true">${part('flame-out', OUT, still)}${part('flame-in', IN, still)}</svg>`;
