// TOEFL ITP Level 1: turns the short lists in content/itp into sections of screens.
// It stays apart from the iBT code on purpose: other sections, no adaptive modules, no 1-6 band.
// Format (questions, minutes): https://www.ets.org/toefl/itp/test-content.html, checked 27 Dec 2026.
import { PART_A, LONG } from '../../content/itp/listening.js';
import { TEST1, SET1, SET2 } from '../../content/itp/structure.js';
import READING from '../../content/itp/reading.js';
import { PART_A as MORE_A, LONG as MORE_LONG } from '../../content/itp/practice-listening.js';
import { STRUCTURE, WRITTEN } from '../../content/itp/practice-structure.js';
import { PART_A as A3, LONG as LONG3 } from '../../content/itp/more-listening.js';
import { STRUCTURE as STRUCTURE3, WRITTEN as WRITTEN3 } from '../../content/itp/more-structure.js';
import MORE_READING from '../../content/itp/practice-reading.js';
import { PART_A as A2, LONG as LONG2 } from '../../content/itp/test2-listening.js';
import { TEST2 } from '../../content/itp/test2-structure.js';
import READING2 from '../../content/itp/test2-reading.js';
import { seededOrder } from '../tasks/common.js';

// The right answer is written first in content. On the screen its place comes from its number, so A-D are
// right equally often and the order never changes. One mcq() per section: it counts the questions.
const mcqs = (seed) => { let n = 0; return ([skill, q, ...rest]) => {
  const at = seededOrder(4, `${seed}${n >> 2}`)[n++ % 4];
  const order = seededOrder(3, q).map((i) => i + 1);
  order.splice(at, 0, 0);
  return { skill, q, choices: order.map((i) => rest[i]), answer: at, explanation: rest[4], fixed: true };
}; };
function written([skill, sentence, wrong, fix, why]) {
  const parts = [...sentence.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1]);
  return { skill, sentence, choices: parts, answer: wrong - 1, fixed: true,
    explanation: `${fix === 'no word here' ? `Leave out "${parts[wrong - 1]}".` : `"${parts[wrong - 1]}" should be "${fix}".`} ${why}` };
}
const lines = (text) => text.split('\n').map((l) => ({ who: l[0], text: l.slice(3).trim() }));
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

const PART = {
  A: ['Part A', 'Short conversations. Each one is played once, and a question follows.'],
  B: ['Part B', 'Longer conversations, each with several questions.'],
  C: ['Part C', 'Talks, each with several questions.'],
  S: ['Structure', 'Choose the word or phrase that best completes the sentence.'],
  W: ['Written Expression', 'Choose the one underlined part that must be changed to make the sentence correct.'],
  R: ['Reading', 'Answer the questions about the passage from what it says or implies.'],
};
const screen = (part, questions, extra = {}) => ({ part: PART[part][0], hint: PART[part][1], questions, ...extra });

function listening(short, long, seed) {
  const mcq = mcqs(seed);
  const out = short.map(([skill, talk, q, ...rest]) => screen('A', [mcq([skill, q, ...rest])], { lines: lines(talk), say: q }));
  let n = out.length;
  for (const l of long) {
    l.questions.forEach((row, i) => out.push(screen(l.part, [mcq(row)], {
      say: row[1], title: l.title, script: lines(l.lines),
      lines: i ? [] : [{ who: 'N', text: `Questions ${n + 1} through ${n + l.questions.length}. ${l.intro}` }, ...lines(l.lines)],
    })));
    n += l.questions.length;
  }
  return out;
}
const structure = (s) => [
  ...chunk(s.structure.map(mcqs(s.structure[0][1])), 5).map((q) => screen('S', q)),
  ...chunk(s.written.map(written), 5).map((q) => screen('W', q)),
];

const sec = (id, name, minutes, screens) => ({ id, name, minutes, screens, total: screens.reduce((n, s) => n + s.questions.length, 0) });
const part = ({ id, title }, kind, secId, name, min, screens) => ({ id, title, kind, sections: [sec(secId, name, min, screens)] });
const fullTest = (id, title, a, long, s, reading, tag = '') => {
  const readingMcq = mcqs(`reading${tag}`);
  return { id, title, sections: [
    sec('listening', 'Listening Comprehension', 35, listening(a, long, `listening${tag}`)),
    sec('structure', 'Structure and Written Expression', 25, structure(s)),
    sec('reading', 'Reading Comprehension', 55, reading.map((p) => screen('R', p.questions.map((q) => readingMcq(q)), { passage: p }))),
  ] };
};
export const ITP_SETS = [
  fullTest('l1t1', 'TOEFL ITP Level 1 practice test', PART_A, LONG, TEST1, READING),
  { id: 'str1', title: 'Structure and Written Expression, set 1', sections: [sec('structure', 'Structure and Written Expression', 12.5, structure(SET1))] },
  { id: 'str2', title: 'Structure and Written Expression, set 2', sections: [sec('structure', 'Structure and Written Expression', 12.5, structure(SET2))] },
  // Practice by part: short sets of one kind (kind = the row on the ITP home). New sets go to the end.
  ...[...STRUCTURE, ...STRUCTURE3].map((s) => part(s, 'S', 'structure', 'Structure', 6, chunk(s.items.map(mcqs(s.id)), 5).map((q) => screen('S', q)))),
  ...[...WRITTEN, ...WRITTEN3].map((s) => part(s, 'W', 'structure', 'Written Expression', 6, chunk(s.items.map(written), 5).map((q) => screen('W', q)))),
  ...MORE_READING.map((p) => part({ id: p.id, title: `Reading: ${p.title}` }, 'R', 'reading', 'Reading Comprehension', 11, [screen('R', p.questions.map(mcqs(p.id)), { passage: p })])),
  ...[...MORE_A, ...A3].map((s) => part(s, 'A', 'listening', 'Listening, Part A', 7, listening(s.items, [], s.id))),
  ...['B', 'C'].map((k) => part({ id: `l${k.toLowerCase()}`, title: `Listening Part ${k}` }, k, 'listening', `Listening, Part ${k}`, 6, listening([], MORE_LONG.filter((l) => l.part === k), `l${k}`))),
  ...['B', 'C'].map((k) => part({ id: `l${k.toLowerCase()}-2`, title: `Listening Part ${k}, set 2` }, k, 'listening', `Listening, Part ${k}`, 6, listening([], LONG3.filter((l) => l.part === k), `l${k}2`))),
  { ...fullTest('l1t2', 'TOEFL ITP Practice Test 2', A2, LONG2, TEST2, READING2, '2'), pro: true }, // the only ITP set that Pro opens
];
export const itpSet = (id) => ITP_SETS.find((s) => s.id === id);

// Everything a listening screen says aloud. Roles: A woman, B man, N narrator.
export const ROLE = { W: 'A', M: 'B', N: 'N' };
export const spoken = (s) => [...(s.lines || []), ...(s.say ? [{ who: 'N', text: s.say }] : [])].map((l) => ({ speaker: l.who, text: l.text }));

// answers: one list per section id, in question order.
export function scoreItp(set, answers) {
  const skills = {};
  const sections = set.sections.filter((s) => answers[s.id]).map((s) => {
    const qs = s.screens.flatMap((x) => x.questions);
    let correct = 0;
    qs.forEach((q, i) => {
      const ok = answers[s.id][i] === q.answer;
      if (ok) correct++;
      const k = (skills[`${s.id}:${q.skill}`] ||= { section: s.id, skill: q.skill, right: 0, total: 0 });
      k.total++; if (ok) k.right++;
    });
    return { id: s.id, name: s.name, correct, total: qs.length };
  });
  const weak = Object.values(skills).filter((k) => k.right < k.total).sort((a, b) => (b.total - b.right) - (a.total - a.right) || a.right / a.total - b.right / b.total);
  return { sections, weak };
}

// Saved in this browser only. ponytail: not in the account sync; add to store.js when people return on a second device.
// Results keep option numbers, so once the sets are live do not reorder or insert questions: add a new set instead.
const KEY = 'tp3:itp';
let unsaved = null; // storage blocked or full: the result still shows until the page is closed
export function itpData() {
  if (unsaved) return unsaved;
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.done)) return { runs: d.runs || {}, done: d.done.filter((x) => itpSet(x.setId)) };
  } catch { /* broken or blocked */ }
  return { runs: {}, done: [] };
}
export function saveItp(patch) {
  const d = { ...itpData(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(d)); unsaved = null; } catch { unsaved = d; }
}
// One unfinished run for each test or section, so starting one never erases another. run = null removes it.
export const runKey = (setId, only) => `${setId}:${only || ''}`;
export function saveRun(key, run, extra) {
  const { [key]: _, ...runs } = itpData().runs;
  saveItp({ runs: run ? { ...runs, [key]: run } : runs, ...extra });
}
