// Structure and scoring of full practice tests.
// A test = reading/listening {m1, hard, easy} + writing [blocks] + speaking [blocks].
// Blocks are addressed by refs like "reading.m1.2" or "listening.hard.0.3"
// (the last number selects one prompt inside a Listen-and-Choose set).

import { TASKS, SECTIONS } from '../tasks/index.js';
import { objectiveSectionBand, writingBand, rubricToBand, overallBand, roundHalf } from './scoring.js';

export const SECTION_ORDER = ['reading', 'listening', 'writing', 'speaking'];
export const ROUTE_THRESHOLD = 0.6;

// Seconds per Listening module; counts answering time only (the clock pauses
// while audio plays).
export const MODULE_TIME = {
  listening: { m1: 6 * 60, hard: 6 * 60, easy: 6 * 60 },
};

// Reading pace per task. ETS publishes only module totals, so this follows the
// common 2026 pacing guide: Complete the Words 2:00, a 2-question Daily Life
// text 1:30, every other set 1:00 per question. An ETS-shaped module
// (10 + 2 + 3 + 5 items) gets 11:30.
export function readingBlockTime(block) {
  if (block.task === 'reading_ctw') return 120;
  const n = block.item.questions.length;
  return block.task === 'reading_daily' && n <= 2 ? 90 : n * 60;
}

export function moduleTime(test, section, key) {
  if (section !== 'reading') return MODULE_TIME[section][key];
  return moduleBlocks(test, section, key).reduce((s, b) => s + readingBlockTime(b), 0);
}

// The most minutes a section of THIS test can take. Reading runs on its own clock. In Listening the clock stops
// while audio plays, so the recordings are added: 2.5 words a second, measured on our clips with their pauses.
export function sectionMinutes(test, section) {
  if (section !== 'reading' && section !== 'listening') return SECTIONS[section].minutes;
  const words = (b) => (b.item.lines || b.item.items || []).reduce((n, l) => n + (l.text || l.prompt).split(/\s+/).length, 0);
  const secs = (key) => moduleTime(test, section, key)
    + (section === 'listening' ? moduleBlocks(test, section, key).reduce((n, b) => n + words(b), 0) / 2.5 : 0);
  return Math.ceil((secs('m1') + Math.max(secs('easy'), secs('hard'))) / 60);
}

export function moduleBlocks(test, section, key) {
  const blocks = test[section]?.[key] || [];
  const out = [];
  blocks.forEach((b, i) => {
    if (b.task === 'listening_response' && b.item.items.length > 1) {
      b.item.items.forEach((p, k) => out.push({ task: b.task, item: { id: `${b.item.id}-${k}`, items: [p] }, ref: `${section}.${key}.${i}.${k}` }));
    } else {
      out.push({ task: b.task, item: b.item, ref: `${section}.${key}.${i}` });
    }
  });
  return out;
}

export function productiveBlocks(test, section) {
  return (test[section] || []).map((b, i) => ({ task: b.task, item: b.item, ref: `${section}.${i}` }));
}

export function resolve(test, ref) {
  const [section, a, b, c] = ref.split('.');
  if (section === 'writing' || section === 'speaking') {
    const block = test[section][Number(a)];
    return { task: block.task, item: block.item };
  }
  const block = test[section][a][Number(b)];
  if (c != null) return { task: block.task, item: { id: `${block.item.id}-${c}`, items: [block.item.items[Number(c)]] } };
  return { task: block.task, item: block.item };
}

export function questionCount(task, item) {
  const e = TASKS[task].engine;
  return e.count ? e.count(item) : 1;
}

export function gradeObjective(test, refs, responses) {
  let correct = 0, total = 0;
  refs.forEach((ref) => {
    const { task, item } = resolve(test, ref);
    const g = TASKS[task].engine.grade(item, responses[ref]);
    correct += g.correct;
    total += g.total;
  });
  return { correct, total };
}

// Computes section and overall bands from a stored test attempt detail.
export function scoreTest(test, detail) {
  const out = { sections: {}, overall: null };
  const refsOf = (section) => Object.keys(detail.responses).filter((r) => r.startsWith(`${section}.`));

  for (const section of ['reading', 'listening']) {
    if (!detail.sections.includes(section)) continue;
    const refs = refsOf(section);
    const g = gradeObjective(test, refs, detail.responses);
    const route = detail.routes?.[section] || 'hard';
    out.sections[section] = { ...g, route, band: objectiveSectionBand(section, g.correct, g.total, route) };
  }

  if (detail.sections.includes('writing')) {
    const w = { sentence: null, email: null, discussion: null };
    productiveBlocks(test, 'writing').forEach(({ task, item, ref }) => {
      if (task === 'writing_sentence') {
        const g = TASKS[task].engine.grade(item, detail.responses[ref]);
        w.sentence = g;
      } else {
        const a = detail.assess?.[ref];
        w[task === 'writing_email' ? 'email' : 'discussion'] = a ? a.overall : 0;
      }
    });
    const wb = writingBand({ sentenceCorrect: w.sentence?.correct || 0, sentenceTotal: w.sentence?.total || 10, email: w.email, discussion: w.discussion });
    out.sections.writing = { ...w, avg: wb?.avg, band: wb?.band };
  }

  if (detail.sections.includes('speaking')) {
    const scores = [];
    productiveBlocks(test, 'speaking').forEach(({ ref }) => {
      const a = detail.assess?.[ref];
      (a?.items || []).forEach((r) => { if (!r.lost) scores.push(r.score ?? r.overall ?? 0); }); // lost: the speech service failed, not the learner
    });
    const avg = scores.length ? scores.reduce((x, y) => x + y, 0) / scores.length : 0;
    // Not one word recognized in the whole section means the browser cannot turn speech into text
    // (or the microphone was silent). That is "no score", not a band 1 that pulls the total down.
    const heard = refsOf('speaking').some((r) => (detail.responses[r] || []).some((c) => c?.transcript?.trim()));
    out.sections.speaking = heard ? { items: scores.length, avg: Math.round(avg * 100) / 100, band: rubricToBand(avg) } : { items: 0, avg: null, band: null };
  }

  const bands = Object.fromEntries(Object.entries(out.sections).map(([k, v]) => [k, v.band]));
  out.overall = overallBand(bands);
  out.bands = bands;
  return out;
}

export function testSummaryBand(result) {
  if (result.overall != null) return result.overall;
  const vals = Object.values(result.bands || {}).filter((v) => v != null);
  return vals.length ? roundHalf(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}
