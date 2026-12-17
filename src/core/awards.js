// 21 achievements: pictures (plain SVG on a 120x132 field) and the rules for earning them.
import { load, saveAwards } from './store.js';
import { LEVELS as L, activity, streak, shift } from './streak.js';

const TAU = Math.PI * 2;
let uid = 0;
const grad = (stops, dir = '0 0 0 1') => { const id = `g${uid++}`, [x1, y1, x2, y2] = dir.split(' '); return [`url(#${id})`, `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>`]; };
const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map((q) => q.map((n) => n.toFixed(1)).join()).join(' ')}" fill="${fill}" ${extra}/>`;
const line = (d, c, w, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU - Math.PI / 2, i)).join('');
const at = (a, r, cx = 60, cy = 66) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];

// ---- fire: the medal itself is the flame of that level, with the mark of its scene
const OUT = 'M62 8C66 30 94 42 94 78C94 104 79 120 60 120C41 120 26 104 26 78C26 62 35 52 41 42C43 54 49 59 54 56C61 50 53 28 62 8Z';
const MID = 'M61 40C64 56 83 64 83 86C83 103 73 113 60 113C47 113 37 103 37 86C37 74 45 68 48 60C51 68 57 66 61 40Z';
function fire(i, day) {
  const l = L[i], [a, b, c, d] = l.pal, [o, od] = grad(l.prism ? ['#ff6fd0', '#ff9a2e', '#ffe14d', '#3df0b5', '#45b7ff', '#a777ff'] : [c, b, a]), [m, md] = grad([b, c]);
  const marks = {
    3: () => p('M22 116l70-13 3 11-70 13z', '#7a4a28') + p('M98 116l-70-13-3 11 70 13z', '#96603a') + `<ellipse cx="96" cy="120" rx="4" ry="6" fill="#d9a877"/><ellipse cx="24" cy="120" rx="4" ry="6" fill="#d9a877"/>`,
    7: () => ring(7, (g) => { const [x, y] = at(g, 56, 60, 68), [x2, y2] = at(g, 48, 60, 68); return line(`M${x} ${y}L${x2} ${y2}`, c, 5); }),
    14: () => [[14, 40, 8], [106, 34, 10], [108, 92, 7], [12, 88, 9], [22, 16, 6]].map(([x, y, s], k) => poly([[x - s, y], [x - s * .2, y - s], [x + s, y - s * .4], [x + s * .5, y + s], [x - s * .6, y + s * .8]], k % 2 ? '#2a5fa6' : b)).join(''),
    30: () => p('M22 10L6 58h14L10 100 38 46H23L34 10z', d) + p('M100 22l-10 36h11l-7 34 22-46h-12l8-24z', c),
    50: () => p('M14 112h92v6c0 7-8 7-8 0 0 14-9 14-9 2 0 9-9 9-9 0 0 16-10 16-10 2 0 8-9 8-9 0 0 13-9 13-9 1 0 8-9 8-9 0 0 12-9 12-9-1 0 6-8 6-8-2 0 11-12 8-12-2z', b) + p('M14 110h92v5H14z', d),
    100: () => ring(20, (g, k) => { const [x, y] = at(g, k % 2 ? 50 : 60), [x1, y1] = at(g - .07, 20), [x2, y2] = at(g + .07, 20); return poly([[x1, y1], [x, y], [x2, y2]], k % 2 ? b : c, 'opacity=".75"'); }),
    200: () => line('M16 104C-2 70 16 22 60 20c40-2 58 34 48 62', a, 12) + line('M16 104C-2 70 16 22 60 20c40-2 58 34 48 62', b, 8) + ring(9, (g, k) => { const q = -2.7 + k * .33, [x, y] = at(q, 52, 61, 68), [x1, y1] = at(q - .12, 47, 61, 68), [x2, y2] = at(q + .12, 47, 61, 68), [x3, y3] = at(q - .1, 60, 61, 68); return poly([[x1, y1], [x3, y3], [x2, y2]], d); }) + p('M100 78l16-4 4 16-3 14-8 4-9-12z', b) + `<circle cx="110" cy="87" r="2.6" fill="#031f42"/>` + p('M106 106l2 8 3-9z', d),
    365: () => [-1, 1].map((s) => Array.from({ length: 7 }, (_, k) => { const g = -1.25 + k * .3, r = 62 - Math.abs(k - 2.5) * 5; return `<path transform="translate(60 84) scale(${s} 1) rotate(${(g * 57.3).toFixed(0)})" d="M8 0C20-8 ${r - 16}-7 ${r} 0C${r - 16} 6 20 7 8 0Z" fill="${l.prism[k]}"/>`; }).join('')).join(''),
  };
  const behind = [7, 14, 30, 100, 200, 365].includes(day);
  const body = p(OUT, o, `stroke="${d}" stroke-width="3" stroke-linejoin="round"`) + p(MID, m);
  return `<defs>${od}${md}</defs>${behind ? marks[day]() : ''}${body}${behind ? '' : marks[day]()}<text x="60" y="99" font-size="${day > 99 ? 24 : 30}" fill="#031f42">${day}</text>`;
}

// ---- work: blocks of stone, the stairs get higher and the stone gets dearer
function stairs(n, [top, left, right], crown) {
  const s = n === 1 ? 34 : n === 3 ? 19 : n === 5 ? 13.5 : 10.5, X = 60 - s * .2, Y = 112, out = [];
  const iso = (x, y, z) => [X + (x - y) * s * .82, Y - s * .35 + (x + y) * s * .41 - z * s * .92 - n * s * .41 + (n === 1 ? s * .1 : 0)];
  for (let k = 0; k < n; k++) { const x = n - 1 - k - (n - 1) / 2 + (n - 1) / 2, h = k + 1, d = n === 1 ? 1 : 2.2;
    out.push(poly([iso(x, 0, h), iso(x + 1, 0, h), iso(x + 1, d, h), iso(x, d, h)], top) + poly([iso(x, d, h), iso(x + 1, d, h), iso(x + 1, d, 0), iso(x, d, 0)], left) + poly([iso(x + 1, 0, h), iso(x + 1, d, h), iso(x + 1, d, h - 1), iso(x + 1, 0, h - 1)], right)); }
  const [cx, cy] = iso(n === 1 ? .5 : .5, n === 1 ? .5 : 1.1, n);
  return out.reverse().join('') + (crown ? crown(cx, cy) : '');
}
const spark = (x, y, k, a = '#00e2c5', b = '#f0fffc') => `<g transform="translate(${x - 60 * k} ${y - 118 * k}) scale(${k})">${p(OUT, a)}${p(MID, b)}</g>`;

// ---- sections: round medals in the section's own colour
function round(c1, c2, icon) {
  const [f, d] = grad([c1, c2]);
  return `<defs>${d}</defs>${ring(36, (g) => { const [x, y] = at(g, 55); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${c2}"/>`; })}<circle cx="60" cy="66" r="55" fill="${c2}"/><circle cx="60" cy="66" r="47" fill="${f}"/><path d="M19 52A43 43 0 0 1 72 25" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>${icon}`;
}
const W = '#fff', N = '#031f42';

export const AWARDS = [
  ['Fire: days in a row', [[2, 3, 'Campfire'], [3, 7, 'Bonfire'], [4, 14, 'Mint fire'], [5, 30, 'Blue flame'], [6, 50, 'Violet flame'], [7, 100, 'Plasma'], [8, 200, 'White heat'], [9, 365, 'Eternal flame']].map(([i, d, n]) => ({ n, t: `${d} days in a row`, id: `fire-${d}`, svg: fire(i, d), pr: (s) => [s.longest, d] }))],
  ['Work: tasks done', [
    { id: 'task-1', n: 'First step', t: '1 task done', pr: (s) => [s.tasks, 1], svg: stairs(1, ['#c9d6e6', '#8196b0', '#5d7390'], (x, y) => spark(x, y, .3)) },
    { id: 'task-10', n: 'Ten steps', t: '10 tasks done', pr: (s) => [s.tasks, 10], svg: stairs(3, ['#f0b98a', '#b9713f', '#8a4d27'], (x, y) => spark(x, y, .3)) },
    { id: 'task-50', n: 'High ground', t: '50 tasks done', pr: (s) => [s.tasks, 50], svg: stairs(5, ['#f4f8fd', '#a9bcd3', '#7389a5'], (x, y) => spark(x, y, .28)) },
    { id: 'task-100', n: 'Hundred steps', t: '100 tasks done', pr: (s) => [s.tasks, 100], svg: stairs(7, ['#ffe58a', '#e8a91c', '#b27605'], (x, y) => spark(x, y, .28)) }]],
  ['Sections: 20 tasks in each', [
    { id: 'reading', n: 'Reader', t: '20 Reading tasks', pr: (s) => [s.reading, 20], svg: round('#5aa2ff', '#1f5fb0', p('M60 46C50 37 36 36 28 39v46c10-3 22-2 32 6z', W) + p('M60 46c10-9 24-10 32-7v46c-10-3-22-2-32 6z', '#dbe9ff') + line('M36 51c6-1 11 0 16 3M36 61c6-1 11 0 16 3M36 71c6-1 11 0 16 3M84 51c-6-1-11 0-16 3M84 61c-6-1-11 0-16 3', '#1f5fb0', 3)) },
    { id: 'listening', n: 'Listener', t: '20 Listening tasks', pr: (s) => [s.listening, 20], svg: round('#b58cff', '#6a35c9', line('M32 72V64a28 28 0 0 1 56 0v8', W, 7) + `<rect x="24" y="66" width="17" height="27" rx="8" fill="${W}"/><rect x="79" y="66" width="17" height="27" rx="8" fill="${W}"/>` + line('M51 74v10M60 66v26M69 74v10', '#e9dcff', 5)) },
    { id: 'writing', n: 'Writer', t: '20 Writing tasks', pr: (s) => [s.writing, 20], svg: round('#ffb04a', '#d06a08', p('M86 33C58 36 42 56 37 82l-4 14 12-6c27-3 41-24 41-57z', W) + line('M34 95C46 74 58 60 74 48', '#d06a08', 3.5) + line('M30 101h36', W, 4)) },
    { id: 'speaking', n: 'Speaker', t: '20 Speaking tasks', pr: (s) => [s.speaking, 20], svg: round('#ff7f8e', '#c22b45', `<rect x="48" y="34" width="24" height="42" rx="12" fill="${W}"/>` + line('M38 64a22 22 0 0 0 44 0M60 87v11M48 98h24', W, 5) + line('M54 48h12M54 56h12', '#c22b45', 3)) }]],
  ['Special', [
    { id: 'types', n: 'All twelve', t: 'Tried all 12 task types', pr: (s) => [s.types, 12], svg: ring(12, (g, i) => { const w = TAU / 24 - .03, c = ['#5aa2ff', '#b58cff', '#ffb04a', '#ff7f8e'][(i / 3) | 0]; return poly([at(g - w, 57), at(g, 61), at(g + w, 57), at(g + w, 34), at(g - w, 34)], c) + `<circle cx="${at(g, 47)[0].toFixed(1)}" cy="${at(g, 47)[1].toFixed(1)}" r="3.4" fill="#fff"/>`; }) + `<circle cx="60" cy="66" r="30" fill="#fff"/><text x="60" y="77" font-size="32" fill="${N}">12</text>` },
    { id: 'clean', n: 'Clean set', t: 'A whole set without a mistake', pr: (s) => [s.clean, 1], svg: poly([[30, 22], [90, 22], [112, 50], [60, 122], [8, 50]], '#00b8a0') + poly([[30, 22], [44, 50], [8, 50]], '#7ff5e2') + poly([[30, 22], [60, 22], [44, 50]], '#c9fff6') + poly([[60, 22], [76, 50], [44, 50]], '#effffc') + poly([[60, 22], [90, 22], [76, 50]], '#a6fbed') + poly([[90, 22], [112, 50], [76, 50]], '#3fe3cb') + poly([[8, 50], [44, 50], [60, 122]], '#35dcc4') + poly([[44, 50], [76, 50], [60, 122]], '#8ff7e6') + line('M49 66l8 9 15-18', N, 6) },
    { id: 'again', n: 'Second try', t: 'Redid a task and did better', pr: (s) => [s.again, 1], svg: p('M60 10l48 16v38c0 32-22 50-48 60-26-10-48-28-48-60V26z', '#123c70') + p('M60 19l40 13v32c0 26-18 41-40 50-22-9-40-24-40-50V32z', '#2f74cc') + line('M83 58a24 24 0 1 0 1 16', '#fff', 8) + p('M91 42l-2 24-21-10z', '#fff') + line('M50 78l10-12 10 12', '#00e2c5', 7) },
    { id: 'mock', n: 'Full climb', t: 'Finished a full mock test', pr: (s) => [s.mock, 1], svg: p('M4 118L58 24l58 94z', '#1f5fb0') + p('M58 24l58 94H70L52 84l12-18z', '#123c70') + p('M58 24l19 31-9 5-8-8-9 10-11-6z', '#fff') + line('M20 112l22-16-8-14 20-12 6-20', '#00e2c5', 4, 'stroke-dasharray="1 8"') + line('M58 26V2', '#fff', 4) + p('M60 2h28l-8 8 8 8H60z', '#00e2c5') },
    { id: 'comeback', n: 'Comeback', t: 'Came back after a week away', pr: (s) => [s.comeback, 1], svg: ring(12, (g, i) => (i > 3 && i < 9 ? '' : line(`M${at(g, 44, 60, 84).join(' ')}L${at(g, i % 2 ? 54 : 60, 60, 84).join(' ')}`, '#ffb52e', 6))) + p('M24 88a36 36 0 0 1 72 0z', '#ff7d12') + p('M36 88a24 24 0 0 1 48 0z', '#ffd447') + line('M8 92h104M22 104h76M38 116h44', '#2f74cc', 7) }]],
];
export const draw = (a) => `<svg viewBox="0 0 120 132" aria-hidden="true">${a.svg}</svg>`;

// ---- who has earned what
const ratio = (s = {}) => (s.total ? s.correct / s.total : (s.rubric || 0) / 5);
export function stats(d = load(), days = activity()) {
  const tasks = d.attempts.filter((a) => a.kind === 'task');
  const of = (section) => tasks.filter((a) => a.section === section).length;
  const open = Object.keys(days).sort(), first = {};
  let again = 0;
  [...tasks].sort((a, b) => a.ts - b.ts).forEach((a) => { const k = `${a.task}/${a.setId}`, r = ratio(a.score); if (k in first && r > first[k]) again = 1; first[k] ??= r; });
  return {
    longest: streak(days).longest, tasks: tasks.length, reading: of('reading'), listening: of('listening'), writing: of('writing'), speaking: of('speaking'),
    types: new Set(tasks.map((a) => a.task)).size, again,
    clean: +tasks.some((a) => a.score?.total && a.score.correct === a.score.total),
    mock: +d.attempts.some((a) => a.kind === 'test' && a.section === 'all'),
    comeback: +open.some((k, i) => i && shift(open[i - 1], 7) < k), // seven whole days without a visit
  };
}
// Earned awards are saved and never taken back, even if the attempts are deleted later.
// A saved time below zero = earned but not shown to the learner yet.
export function newAwards() {
  const has = load().awards, s = stats(), all = AWARDS.flatMap(([, list]) => list), add = {};
  for (const a of all) { const [n, need] = a.pr(s); if (!has[a.id] && n >= need) add[a.id] = -Date.now(); }
  if (Object.keys(add).length) saveAwards(add);
  return all.filter((a) => load().awards[a.id] < 0);
}
export const markShown = (list) => saveAwards(Object.fromEntries(list.map((a) => [a.id, Date.now()])));
