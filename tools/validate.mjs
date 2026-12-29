// Validates the v3 content bank and mock tests before every deploy.
// Run: npm test

import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import assert from 'node:assert/strict';
import { BANK, TESTS } from '../content/index.js';
import { VOCAB, DECKS } from '../content/vocab.js';
import { TASKS } from '../src/tasks/index.js';
import { makeCTest } from '../src/tasks/reading.js';
import { isCorrect } from '../src/tasks/writing.js';
import { moduleBlocks, productiveBlocks } from '../src/core/testmodel.js';
import { runCalibration } from './calibration.mjs';
import { objectiveSectionBand } from '../src/core/scoring.js';
import { HARD } from '../content/bank/hard_repeat.js';
import { COURSE } from '../content/course/index.js';
import { words, analyzeText, scoreEmail, scoreDiscussion } from '../src/analyzers/writing.js';

let checks = 0;
const check = (cond, msg) => { checks++; assert.ok(cond, msg); };

// ---- practice bank ----------------------------------------------------
for (const task of Object.keys(TASKS)) {
  const list = BANK[task] || [];
  check(list.length > 0, `${task}: no practice sets`);
  const ids = new Set();
  for (const item of list) {
    check(item.id && !ids.has(item.id), `${task}: duplicate or missing id (${item.id})`);
    ids.add(item.id);
    validateItem(task, item);
  }
}

// ---- flashcard vocabulary ----------------------------------------------
{
  const deckIds = new Set(DECKS.map((d) => d.id));
  const vocabIds = new Set();
  check(VOCAB.length > 0, 'vocab: no flashcards');
  for (const c of VOCAB) {
    check(c.id && !vocabIds.has(c.id), `vocab: duplicate or missing id (${c.id})`);
    vocabIds.add(c.id);
    check(deckIds.has(c.deck), `vocab ${c.id}: unknown deck "${c.deck}"`);
    check(c.word && c.pos && c.def && c.ex && c.ru, `vocab ${c.id}: missing field`);
    if (DECKS.find((d) => d.id === c.deck)?.mode === 'fix') check(c.word !== c.def, `vocab ${c.id}: answer equals the prompt`);
    else check(c.ex.toLowerCase().includes(c.word.toLowerCase()), `vocab ${c.id}: example does not contain the word`);
  }
}

function validateItem(task, item) {
  if (task === 'reading_ctw') {
    const ct = makeCTest(item.text, item.blanks || 10, item.rule);
    check(ct.blanks.length >= 5, `${item.id}: too few C-test blanks (${ct.blanks.length})`);
    ct.blanks.forEach((b) => check(/^[a-z]+$/.test(b.missing) && b.missing.length >= (item.rule === 'legacy' ? 2 : 1), `${item.id}: bad blank "${b.missing}"`));
  } else if (task === 'reading_daily' || task === 'reading_academic') {
    check(item.questions?.length > 0, `${item.id}: no questions`);
    item.questions.forEach((q, i) => validateMcq(item.id, i, q));
    if (task === 'reading_academic') validateAcademic(item);
  } else if (task === 'listening_response') {
    check(item.items?.length > 0, `${item.id}: no response items`);
    item.items.forEach((p, i) => {
      check(p.prompt, `${item.id}[${i}]: missing prompt`);
      check(p.choices?.length === 4, `${item.id}[${i}]: needs 4 choices`);
      check(p.answer >= 0 && p.answer < 4, `${item.id}[${i}]: bad answer index`);
    });
  } else if (task === 'listening_conversation' || task === 'listening_announcement' || task === 'listening_academic') {
    check(item.lines?.length > 0, `${item.id}: no script lines`);
    item.lines.forEach((l) => check(l.speaker && l.text, `${item.id}: line missing speaker/text`));
    const speakers = new Set(item.lines.map((l) => l.speaker));
    speakers.forEach((s) => check(item.roles?.[s], `${item.id}: no voice role for speaker "${s}"`));
    check(item.questions?.length > 0, `${item.id}: no questions`);
    item.questions.forEach((q, i) => validateMcq(item.id, i, q));
  } else if (task === 'writing_sentence') {
    check(item.items?.length === 10, `${item.id}: expected 10 Build-a-Sentence items, got ${item.items?.length}`);
    item.items.forEach((q, i) => {
      check(q.context?.text, `${item.id}[${i}]: missing context line`);
      check(q.tiles?.length >= 4, `${item.id}[${i}]: too few tiles`);
      check(isCorrect(q, q.tiles.map((_, k) => k)), `${item.id}[${i}]: correct order does not self-validate`);
      Object.keys(q.given || {}).forEach((k) => check(Number(k) > 0 && Number(k) < q.tiles.length, `${item.id}[${i}]: given words must sit between two slots`));
    });
  } else if (task === 'writing_email') {
    check(item.scenario && item.to && item.goals?.length === 3, `${item.id}: incomplete email prompt`);
    check(item.model?.text?.length > 150, `${item.id}: missing/short model response`);
  } else if (task === 'writing_discussion') {
    check(item.professor?.text && item.students?.length === 2, `${item.id}: incomplete discussion prompt`);
  } else if (task === 'speaking_repeat') {
    check(item.sentences?.length === 7, `${item.id}: expected 7 sentences, got ${item.sentences?.length}`);
  } else if (task === 'speaking_interview') {
    check(item.questions?.length === 4, `${item.id}: expected 4 questions, got ${item.questions?.length}`);
  }
}

// Read an Academic Passage, as in the seven ETS 2026 practice tests: a titled passage
// of about 200–240 words, five questions, one vocabulary item, mixed question types.
function validateAcademic(item) {
  const ACAD_TYPES = ['main', 'detail', 'vocab', 'purpose', 'inference', 'except', 'insert'];
  const n = item.text.replace(/\[[A-D]\]/g, '').split(/\s+/).filter((w) => /[a-z]/i.test(w)).length;
  check(item.title && n >= 190 && n <= 250, `${item.id}: academic passage needs a title and 190–250 words (has ${n})`);
  check(item.questions.length === 5, `${item.id}: academic passage needs 5 questions`);
  item.questions.forEach((q, i) => check(ACAD_TYPES.includes(q.type), `${item.id} q${i}: type must be one of ${ACAD_TYPES.join('/')}`));
  const types = item.questions.map((q) => q.type);
  check(types.filter((t) => t === 'vocab').length === 1, `${item.id}: needs exactly one vocabulary question`);
  check(new Set(types).size >= 4, `${item.id}: needs at least 4 different question types`);
  const marks = (item.text.match(/\[[A-D]\]/g) || []).join('');
  const ins = item.questions.filter((q) => q.type === 'insert');
  check(ins.length <= 1, `${item.id}: at most one insert-sentence question`);
  if (ins.length) {
    const q = ins[0];
    check(marks === '[A][B][C][D]', `${item.id}: insert question needs [A] [B] [C] [D] once each, in order, in the text`);
    check(q.fixed === true && q.insert && q.choices.join('|') === 'Location A|Location B|Location C|Location D', `${item.id}: insert question needs fixed: true, an insert sentence and choices Location A–D`);
  } else check(!marks, `${item.id}: [A]–[D] markers without an insert question`);
  item.questions.filter((q) => q.type === 'except').forEach((q) => check(/EXCEPT|NOT/.test(q.q), `${item.id}: except question must say EXCEPT or NOT`));
  item.questions.filter((q) => q.type === 'vocab').forEach((q) => check(/closest in meaning/.test(q.q), `${item.id}: vocabulary question must ask what a word is closest in meaning to`));
  // The key must not give itself away by being clearly the longest option.
  item.questions.filter((q) => q.type !== 'insert').forEach((q, i) => {
    const others = Math.max(...q.choices.filter((_, k) => k !== q.answer).map((c) => c.length));
    check(q.choices[q.answer].length <= others * 1.12, `${item.id} q${i}: key is clearly the longest option`);
  });
}

function validateMcq(id, i, q) {
  check(q.q && q.choices?.length === 4, `${id} q${i}: needs a question and 4 choices`);
  check(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `${id} q${i}: bad answer index`);
  check(new Set(q.choices).size === 4, `${id} q${i}: duplicate choices`);
}

// ---- mock tests ---------------------------------------------------------
check(TESTS.length >= 2, 'need at least 2 full mock tests');
const testIds = new Set();
for (const t of TESTS) {
  check(t.id && !testIds.has(t.id), `duplicate test id ${t.id}`);
  testIds.add(t.id);
  check(t.title && t.description, `${t.id}: missing title/description`);

  for (const key of ['m1', 'hard', 'easy']) {
    const blocks = moduleBlocks(t, 'reading', key);
    const q = blocks.reduce((s, b) => s + TASKS[b.task].engine.count(b.item), 0);
    check(q >= 8, `${t.id} reading.${key}: only ${q} questions`);
    blocks.forEach((b) => validateItem(b.task, b.item));
  }
  for (const key of ['m1', 'hard', 'easy']) {
    const blocks = moduleBlocks(t, 'listening', key);
    const q = blocks.reduce((s, b) => s + TASKS[b.task].engine.count(b.item), 0);
    check(q >= 8, `${t.id} listening.${key}: only ${q} questions`);
    blocks.forEach((b) => validateItem(b.task, b.item));
  }
  const wr = productiveBlocks(t, 'writing');
  check(wr.length === 3 && wr.map((b) => b.task).join(',') === 'writing_sentence,writing_email,writing_discussion', `${t.id}: writing block order/count wrong`);
  wr.forEach((b) => validateItem(b.task, b.item));
  const sp = productiveBlocks(t, 'speaking');
  check(sp.length === 2 && sp.map((b) => b.task).join(',') === 'speaking_repeat,speaking_interview', `${t.id}: speaking block order/count wrong`);
  sp.forEach((b) => validateItem(b.task, b.item));
}

// ---- Hard Repeat: every sentence must beat the longest real 7th sentence ----
{
  const longest7 = Math.max(...BANK.speaking_repeat.map((s) => words(s.sentences.at(-1)).length));
  const ids = new Set();
  for (const s of HARD) {
    check(s.id && !ids.has(s.id), `hard: duplicate or missing id (${s.id})`);
    ids.add(s.id);
    check(s.sentences?.length === 7 && s.scene && s.intro, `${s.id}: needs scene, intro and 7 sentences`);
    s.sentences.forEach((t) => check(words(t).length > longest7, `${s.id}: "${t.slice(0, 40)}…" is not longer than the longest real sentence (${longest7} words)`));
  }
}

// ---- mechanics: model answers are clean, real slips still flag -------------
for (const task of ['writing_email', 'writing_discussion']) {
  for (const item of BANK[task] || []) {
    if (!item.model?.text) continue;
    const issues = analyzeText(item.model.text).issues;
    check(issues.length === 0, `${item.id}: model answer flagged: ${issues.map((i) => `${i.type} "${i.sample}"`).join('; ')}`);
    const score = (task === 'writing_email' ? scoreEmail : scoreDiscussion)(item, item.model.text);
    check(score.overall >= 4, `${item.id}: model answer scores only ${score.overall}`);
  }
}
const slips = (t) => analyzeText(t).issues.map((i) => i.type);
check(slips('I can come at 3 p.m. on Friday. Kind regards,\nAli').length === 0, 'a.m./p.m. and "Kind regards," must not flag');
for (const end of ['What do you think?', 'I will wait for your answer.', 'See you on Friday!']) for (const gap of [' ', '\n\n']) {
  check(slips(`The food was cold. ${end}${gap}Best regards, Alex`).length === 0, `a sign-off after "${end}" must not flag`);
}
check(slips('The food was cold.\nThank you for your help').includes('punctuation'), 'a last sentence without a full stop must flag');
check(slips('I came late.the bus broke down. then i walked').includes('spacing'), 'missing space must flag');
check(slips('I came late. then I walked.').includes('capital'), 'lowercase sentence start must flag');

// ---- writing course -------------------------------------------------------
{
  const lessonIds = new Set();
  const words = new Set();
  for (const m of COURSE) {
    check(m.id && m.title, `course module missing id/title`);
    for (const l of m.lessons) {
      check(l.id && !lessonIds.has(l.id) && !l.id.startsWith('exam-') && l.id !== 'review', `course: bad or duplicate lesson id (${l.id})`);
      lessonIds.add(l.id);
      check(l.title && l.exercises?.length >= 12, `${l.id}: needs a title and at least 12 exercises`);
      (l.words || []).forEach(([w, ru, ex, use]) => {
        check(w && ru && ex && use, `${l.id}: word "${w}" missing a field`);
        check(!words.has(w.toLowerCase()), `${l.id}: word "${w}" already used in the course`);
        words.add(w.toLowerCase());
        [ex, use].forEach((t) => check(t.toLowerCase().includes(w.toLowerCase()), `${l.id}: example "${t}" does not contain "${w}"`));
      });
      l.exercises.forEach((ex, i) => {
        const at = `${l.id}[${i}]`;
        check(ex.why, `${at}: missing why`);
        if (m.id === 'diagnostic') check(COURSE.some((x) => x.id === ex.tag), `${at}: diagnostic tag "${ex.tag}" is not a module`);
        if (ex.type === 'gap') check(ex.q.split('___').length === 2 && ex.a?.length, `${at}: gap needs exactly one ___ and answers`);
        else if (ex.type === 'fix') check(ex.a?.length && ex.a.every((a) => a.trim() !== ex.q.trim()), `${at}: fix needs answers that differ from the prompt`);
        else if (ex.type === 'choice') check(ex.choices?.length === 4 && new Set(ex.choices).size === 4 && Number.isInteger(ex.answer) && ex.answer >= 0 && ex.answer < 4, `${at}: choice needs 4 distinct options and an answer index`);
        else if (ex.type === 'order') check(ex.tiles?.length >= 3 && isCorrect(ex, ex.tiles.map((_, k) => k)), `${at}: order does not self-validate`);
        else check(false, `${at}: unknown type ${ex.type}`);
      });
    }
  }
}

// ---- Pro codes and the error tracker ------------------------------------
{
  const { makeProCode, checkProCode } = await import('../api/evaluate.js');
  const { errorStats } = await import('../src/views/errors.js');
  const now = new Date('2026-12-01T10:00:00Z');
  const code = makeProCode(30, 'kaspi01', 's3cret', now);
  check(checkProCode(code, 's3cret', now) > now.getTime(), 'pro: a fresh code must be valid');
  check(checkProCode(code, 'other', now) === null, 'pro: a code must fail with another secret');
  check(checkProCode(code.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), 's3cret', now) === null, 'pro: a tampered code must fail');
  check(checkProCode(code, 's3cret', new Date('2027-02-01')) === null, 'pro: an expired code must fail');
  const t = now.getTime(), D = 86400000;
  const att = (ts, words, types) => ({ ts, detail: { words, result: { method: 'ai', corrections: types.map((type) => ({ original: 'x', corrected: 'y', type })) } } });
  const st = errorStats([att(t - D, 100, ['article']), att(t - 8 * D, 100, ['article', 'article', 'bogus']), { ts: t, detail: { words: 50, result: { method: 'local' } } }], t);
  const art = st.types.find((g) => g.type === 'article');
  check(st.responses === 2 && art.total === 3 && art.rateNow === 1 && art.ratePrev === 2, 'errors: per-100-word rates this week vs last week');
  check(st.types.some((g) => g.type === 'other'), 'errors: unknown types fall back to other');
  const saved = (original, corrected) => ({ ts: t, detail: { words: 50, result: { method: 'ai', corrections: [{ original, corrected, type: 'spelling' }] } } });
  check(errorStats([saved('the  cafe ', 'the cafe'), saved('i went', 'I went')], t).types[0].total === 1, 'errors: a saved correction that changes nothing is not counted');
}

// ---- AI feedback must not quote words the learner never wrote --------------
{
  const { normalizeResult, buildPrompt, EXPLAIN } = await import('../src/shared/prompt.js');
  // The rule under each correction: named in the system text and twice in the schema; an unknown language means plain English.
  const inLang = (lang) => { const p = buildPrompt({ task: 'writing_email', item: { scenario: '', to: '', goals: [] }, response: 'Hi', lang }); return p.system + p.user; };
  for (const [id, [, , tongue]] of Object.entries(EXPLAIN)) check(inLang(id).split(tongue).length === 4, `ai: explanations in ${id}`);
  check(inLang('constructor') === inLang('en') && !/learner is an? \w+ speaker/.test(inLang('en')), 'ai: unknown language stays English');
  const response = 'Hi Kevin,\nThe restaurant very expensive, and I don’t like it. What you think about it?';
  const raw = {
    score: 3, level_summary: "Basic. 'Yesterday was very expensive' is vague.",
    criteria: [{ id: 'language', score: 3, comment: "Simple words like 'very expensive'. Odd: 'That you think about it'." }, { id: 'accuracy', score: 2, comment: "It's weak: you don't use 'was' in 'The restaurant very expensive'." }],
    corrections: [{ original: 'the restaurant very expensive.', corrected: 'The restaurant was very expensive' }, { original: "I don't like it", corrected: 'I did not like it' }, { original: 'waiter was be rude', corrected: 'the waiter was rude' }],
  };
  const r = normalizeResult(raw, 'writing_email', { response, item: {} });
  check(r.corrections.length === 2, 'ai: a correction of words the learner never wrote must go');
  check(r.summary === 'Basic.', `ai: summary keeps only honest sentences, got "${r.summary}"`);
  check(r.comments.language === "Simple words like 'very expensive'." && r.comments.accuracy === raw.criteria[1].comment, `ai: real quotes stay, invented ones go: ${JSON.stringify(r.comments)}`);
  check(normalizeResult(raw, 'writing_email').corrections.length === 3, 'ai: without the response nothing is filtered');

  const pair = (original, corrected) => ({ original, corrected });
  const kept = normalizeResult({ corrections: [pair('very  slow ', 'very slow'), pair('the cafe', 'the café'), pair('i went', 'I went'), pair('Hi Kevin I', 'Hi Kevin, I'), pair('really', '')] }, 'writing_email').corrections;
  check(kept.map((c) => c.original).join('|') === 'i went|Hi Kevin I|really', `ai: only corrections that change nothing go, got ${JSON.stringify(kept)}`);
  const how = (text) => normalizeResult({ fixes: [{ issue: 'Accuracy', how: text }] }, 'writing_email').fixes[0]?.how;
  check(how("Use 'The service was very slow' instead of 'the service was very slow' (already okay).") === undefined, 'ai: advice to replace a phrase with itself must go');
  check(how("Use 'The soup was cold.' instead of 'the soup was cold'. Add a closing line.") === 'Add a closing line.', 'ai: the rest of such advice stays');
  check(how('One. Two (see it) three; four') === 'One. Two (see it) three; four', 'ai: advice text comes back unchanged');
  const { readdirSync, readFileSync } = await import('node:fs');
  const old = readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((f) => String(f).endsWith('.js') && /\(\?<[=!]/.test(readFileSync(new URL(`../src/${String(f).replaceAll('\\', '/')}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')));
  check(!old.length, `src: a regex lookbehind stops the app on Safari before 16.4: ${old}`);
  check(how("Use 'the whole team' instead of 'all team'.") !== undefined &&how("'very good' is repeated: write 'very good' once.") !== undefined, 'ai: real advice stays');
}

// ---- the answer key of an ETS paper test, as different PDF viewers copy it ----
{
  const { parseKey } = await import('../src/views/official.js');
  const same = (raw, want, sentences) => check(parseKey(raw, sentences).join('|') === want, `ETS key: got ${parseKey(raw, sentences).join('|')}`);
  same('Question            Reading Section, Module 1\nNumber                      Answer Key\n\n 1  Answer\n 2\n 3  at\n 4  ing\n 5  C\n    D\n\nTOEFL iBT® Practice Test 1    12', 'at|ing|C|D');
  same('Listening Section, Module 1\nAnswer Key\nQuestion  Answer\n Number\n1  A\n2  C\n3  B', 'A|C|B');
  same('Question\nNumber\nAnswer\n1 A\n2 C', 'A|C');
  same('Question   Answer\nNumber\n   Where is the bus stop?\n1  She asked a question about the number of rooms.\n2', 'Where is the bus stop?|1  She asked a question about the number of rooms.', true);
}

// ---- a finished task opened again from History -------------------------------
{
  const { savedAttempt } = await import('../src/views/attempt.js');
  const { BANK } = await import('../content/index.js');
  const saved = (task, item, score, detail) => savedAttempt({ id: 'a', ts: 1, kind: 'task', task, setId: item.id, title: 't', score, detail });
  const mcq = BANK.reading_daily[0];
  const right = mcq.questions.map((q) => q.answer);
  const obj = saved('reading_daily', mcq, { correct: right.length, total: right.length }, { response: right });
  check(obj.item === mcq && obj.index === 0 && obj.result.correct === right.length && !obj.changed, 'attempt: saved answers are graded against the same set');
  check(saved('reading_daily', mcq, { correct: 0, total: right.length }, { response: right }).changed, 'attempt: says when the set was corrected after the attempt');
  check(saved('reading_daily', mcq, { correct: 1, total: 2 }, undefined).response === null, 'attempt: an old attempt without answers');
  const drill = saved('reading_academic', { id: `inf-${BANK.reading_academic.find((s) => s.questions.some((q) => q.type === 'inference')).id}` }, {}, { response: [0] });
  check(drill.item && drill.again.includes('focus=inference'), 'attempt: a set of the inference drill is found');
  const ai = { method: 'ai', overall: 3, corrections: [{ original: 'a team', corrected: 'the team' }, { original: 'cafe', corrected: 'café' }] };
  const mail = saved('writing_email', BANK.writing_email[0], { rubric: 3 }, { response: 'Hi', result: ai });
  check(mail.response === 'Hi' && mail.result.method === 'ai' && mail.result.corrections.length === 1, 'attempt: the saved AI check of an email, without empty corrections');
  const rep = BANK.speaking_repeat[0];
  const said = rep.sentences.map((s, i) => (i ? s : ''));
  const r1 = saved('speaking_repeat', rep, { rubric: 4.5 }, { transcripts: said, scores: said.map((s) => (s ? 4 : null)) });
  check(r1.result.overall === 4.5 && r1.result.items[0].score === null && r1.result.items[1].score === 4, 'attempt: Listen and Repeat keeps its saved scores');
  check(saved('speaking_repeat', rep, { rubric: 5 }, { transcripts: rep.sentences }).result.items.every((x) => x.score === 5), 'attempt: Listen and Repeat from before the scores were saved');
  check(saved('speaking_repeat', rep, { rubric: null }, { transcripts: ['', ''] }).response === null, 'attempt: Speaking in which nothing was heard');
  const iv = BANK.speaking_interview[0];
  const r2 = saved('speaking_interview', iv, { rubric: 3 }, { transcripts: ['I like tea'], items: [{ overall: 3, criteria: {} }] });
  const r3 = saved('speaking_interview', iv, { rubric: 3 }, { transcripts: ['I like tea', ''], items: [{ overall: 3, criteria: {} }, { overall: 0, lost: true }] });
  check(r3.result.items[1].lost && !r3.result.items[0].lost, 'attempt: History knows which answer the speech service lost');
  check(r2.result.overall === 3 && r2.result.items.length === iv.questions.length && r2.result.items[0].metrics.words === 3, 'attempt: an old interview without metrics');
  check(r2.result.items[0].metrics.wpm === undefined && !r2.result.items[0].notes.length, 'attempt: no pace or advice made up from a missing recording');
  const gone = saved('writing_email', { id: 'removed-set' }, { rubric: 3 }, { response: 'Hi', result: ai });
  check(!gone.item && !gone.again && gone.response === 'Hi' && gone.result.overall === 3, 'attempt: a removed set still shows the text and the check');
  check(savedAttempt(undefined) === null && savedAttempt({ kind: 'task', task: 'old_task' }) === null && savedAttempt({ kind: 'test' }) === null, 'attempt: nothing to open');
}

// ---- what the app loads at start --------------------------------------------
{
  const { ALL_TESTS, ALL_MODULES } = await import('../src/core/access.js');
  check(ALL_TESTS === TESTS.length && ALL_MODULES === COURSE.length, 'access.js: ALL_TESTS / ALL_MODULES are out of date');
  check(TESTS[0].id === 'pt1', 'home.js links to the first mock test as pt1');
  // Every module the dashboard needs, so the browser asks for all of them at once.
  const graph = new Set();
  const walk = (file) => {
    if (graph.has(file)) return;
    graph.add(file);
    for (const [, dep] of readFileSync(file, 'utf8').matchAll(/^import [^;]*?'(\.[^']+)'/gm)) walk(posix.join(posix.dirname(file), dep));
  };
  walk('src/main.js'); walk('src/views/home.js');
  const listed = [...readFileSync('app.html', 'utf8').matchAll(/rel="modulepreload" href="(?:\/v\/\w+\/)?([^"]+)"/g)].map((m) => m[1]);
  // A tab from before 22 Dec 2026 gets the reload file instead of a new screen; the app itself must never use that address.
  check(JSON.parse(readFileSync('vercel.json', 'utf8')).redirects.some((r) => r.source === '/src/views/:path*' && r.destination === '/src/old-tab.js'), 'vercel.json: old tabs are sent to src/old-tab.js');
  check(!/["']\/?src\//.test(readFileSync('app.html', 'utf8')), 'app.html: every app file is under /v/<hash>/');
  check((await import('./stamp.mjs')).stamped() === readFileSync('app.html', 'utf8'), 'app.html: app files changed, run: npm run stamp');
  check([...graph].sort().join() === [...listed].sort().join(), `app.html: modulepreload list must be:\n${[...graph].sort().join('\n')}`);
  check(![...graph].some((f) => f.startsWith('content/')), 'the dashboard must not load study content at start');
  // The screens an outside link opens: app.html asks for their files at once, in two lists.
  const start = [...graph];
  for (const [route, view] of [['practice', 'practice-task'], ['test', 'test-runner']]) {
    graph.clear(); start.forEach((f) => graph.add(f)); walk(`src/views/${view}.js`);
    const need = [...graph].filter((f) => !start.includes(f)).sort().join(' ');
    const has = readFileSync('app.html', 'utf8').split(`${route}\\/./.test(location.hash) ? '`)[1]?.split("'")[0].split(' ').sort().join(' ');
    check(need === has, `app.html: the files for #/${route}/ must be:\n${need}`);
  }
}

// ---- landing pages ---------------------------------------------------------
{
  const { pages } = await import('./build-landing.mjs');
  for (const [file, html] of Object.entries(pages)) {
    check(readFileSync(file, 'utf8').replace(/\r\n/g, '\n') === html, `landing: ${file} is out of date, run: npm run landing`);
    check(!/<span lang="(ru|en)"/.test(html), `landing: ${file} must hold one language only`);
  }
  check(!/[а-яё]/i.test(pages['index.html'].replace('>Русский</a>', '')), 'landing: no Russian text on /');
}

// ---- own Reading band: discounted up to 79%, full scale at the top ---------
{
  const own = (n) => objectiveSectionBand('reading', n, 43, 'hard');
  check([22, 30, 34, 36, 39, 41, 43].map(own).join() === '3.5,4,4,4.5,5,5.5,6', 'scoring: own Reading bands changed');
  for (let n = 1; n <= 43; n++) check(own(n) >= own(n - 1), `scoring: Reading band drops at ${n}/43`);
  check(objectiveSectionBand('reading', 43, 43, 'easy') === 4, 'scoring: easier Reading route is capped at 4.0');
}

// ---- TOEFL ITP Level 1 (its own sections, no iBT bands) ---------------------
{
  const { ITP_SETS, scoreItp, spoken, ROLE } = await import('../src/core/itp.js');
  const { weakSet } = await import('../src/views/itp-weak.js');
  const { clipKey } = await import('../src/core/audio.js');
  const recorded = new Set(JSON.parse(readFileSync('audio/manifest.json', 'utf8')).clips);
  const full = ITP_SETS[0].sections.map((s) => `${s.id} ${s.total}/${s.minutes}`).join();
  check(full === 'listening 50/35,structure 40/25,reading 50/55', `ITP: the full test must match the ETS format, got ${full}`);
  const seen = new Set();
  for (const set of ITP_SETS) {
    const right = {};
    for (const s of set.sections) {
      const qs = s.screens.flatMap((x) => x.questions);
      right[s.id] = qs.map((q) => q.answer);
      const letters = [0, 0, 0, 0];
      qs.forEach((q, i) => {
        const at = `ITP ${set.id} ${s.id} ${i + 1}`;
        const text = q.sentence || `${q.q} ${q.choices.join()}`;
        check(!seen.has(text), `${at}: repeated question`);
        seen.add(text);
        check(q.choices.length === 4 && q.choices.every(Boolean), `${at}: needs four choices`);
        check(q.sentence || new Set(q.choices).size === 4, `${at}: two equal choices`);
        check(q.choices[q.answer] && q.skill && q.explanation && !/undefined/.test(q.explanation), `${at}: no answer, skill or explanation`);
        check(s.id !== 'structure' || q.sentence || q.q.split('___').length === 2, `${at}: needs one gap`);
        letters[q.answer]++;
      });
      check(Math.max(...letters) <= qs.length * 0.4, `ITP ${set.id} ${s.id}: one letter is right too often (${letters})`);
      for (const x of s.screens) for (const l of x.say ? spoken(x) : []) check(recorded.has(clipKey(ROLE[l.speaker], l.text)), `ITP audio: no recording of "${l.text.slice(0, 60)}", run: npm run audio`);
    }
    const all = scoreItp(set, right);
    check(all.sections.every((s) => s.correct === s.total) && !all.weak.length, `ITP ${set.id}: right answers must give a full result`);
    const none = scoreItp(set, Object.fromEntries(set.sections.map((s) => [s.id, Array(s.total).fill(null)])));
    check(none.sections.every((s) => s.correct === 0) && none.weak.length > 0, `ITP ${set.id}: empty answers must give 0`);
    // a weak place opens a free set that has it: a new one first, then the one done longest ago
    for (const w of none.weak) {
      const go = weakSet(w, []);
      if (!go) continue;
      check(!go.pro && go.sections[0].id === w.section && go.sections[0].screens.some((x) => x.questions.some((q) => q.skill === w.skill)), `ITP weak place ${w.skill}: wrong set ${go.id}`);
      const same = ITP_SETS.filter((s) => s.kind && s.sections[0].id === w.section && s.sections[0].screens.some((x) => x.questions.some((q) => q.skill === w.skill)));
      check(same.length < 2 || weakSet(w, [{ setId: go.id, ts: 9 }]).id !== go.id, `ITP weak place ${w.skill}: a done set came before a new one`);
      check(weakSet(w, same.map((s, i) => ({ setId: s.id, ts: 9 - i }))).id === same.at(-1).id, `ITP weak place ${w.skill}: not the oldest set`);
    }
  }
  check(ITP_SETS[0].sections.every((s) => scoreItp(ITP_SETS[0], { [s.id]: Array(s.total).fill(null) }).weak.slice(0, 6).every((w) => weakSet(w, []))), 'ITP: a main weak place has no set to practise');
}

// ---- scoring calibration --------------------------------------------------
const cal = runCalibration(check);

console.log(`OK — ${checks} checks passed across ${Object.keys(TASKS).length} task types and ${TESTS.length} mock tests.`);
console.log(`Calibration: interview weak ${cal.weak} / model ${cal.strong}; discussion learner ${cal.learner} / model ${cal.model}.`);
