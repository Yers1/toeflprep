// "Your mistakes": a question answered wrong comes back the next day, until it is answered right on a later day.
// The wrong answers are read from the saved tasks, tests and ITP results; only the second tries are kept here.
// ponytail: second tries stay in this browser, like the ITP results; move them to store.js when people use two devices.
import { attempts } from './store.js';
import { iso, shift } from './streak.js';
import { html, mount, $, listRow } from './ui.js';
import { track } from './track.js';

const KEY = 'tp3:again';
// Complete the Words is not here: a word without its paragraph is another task.
const TYPES = ['reading_daily', 'reading_academic', 'listening_response', 'listening_conversation', 'listening_announcement', 'listening_academic', 'writing_sentence'];
export const PER_DAY = 10;

// tries: key -> { ts, ok }. For each exam: at = when the list was last worked out, wait = the first day with something to do.
export function againData() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* broken or blocked */ }
  return { ...d, tries: d?.tries || {} };
}
const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* blocked: the same questions come again */ } };
export function saveTry(key, ok, ts = Date.now()) {
  const d = againData();
  d.tries[key] = { ts, ok };
  save(d);
}

const day = (ts) => iso(new Date(ts));
const itpDone = () => { try { return JSON.parse(localStorage.getItem('tp3:itp')).done || []; } catch { return []; } };

// For Home: is there probably something to do today? It does not load the questions, so it can be wrong: againRow() then checks.
export function againReady(exam, now = Date.now()) {
  const { at = 0, wait = '' } = againData()[exam] || {}, today = day(now);
  if (wait && wait <= today) return true;
  const old = (x) => x.ts > at && day(x.ts) < today;
  return exam === 'itp' ? itpDone().some(old) : attempts().some((a) => old(a) && (a.kind === 'test' || (TYPES.includes(a.task) && a.score?.correct < a.score?.total)));
}

const listOf = (item) => item.questions || item.items;
const part = (item, idx) => ({ ...item, [item.questions ? 'questions' : 'items']: idx.map((i) => listOf(item)[i]) });

// An ITP screen as a task that the iBT engines can show. The sentences have no passage: task 'itp_sentence'.
const WHO = { W: 'Woman', M: 'Man', N: 'Narrator' };
function itpItems(set, answers) {
  const out = [];
  for (const s of set.sections) {
    if (answers[s.id]?.length !== s.total) continue; // not taken, or the set has changed since
    let n = 0;
    for (const scr of s.screens) {
      const given = answers[s.id].slice(n, n + scr.questions.length);
      const talk = scr.script || scr.lines;
      const last = out.at(-1);
      if (talk && scr.title && last?.item.title === scr.title) { last.item.questions.push(...scr.questions); last.given.push(...given); } // the next question of the same talk
      else {
        const id = `${set.id}-${s.id}-${n}`;
        const questions = [...scr.questions];
        out.push({ src: `itp:${id}`, given,
          task: scr.passage ? 'reading_academic' : talk ? 'listening_conversation' : 'itp_sentence',
          item: scr.passage ? { id, ...scr.passage, questions } : talk ? { id, title: scr.title, context: scr.title || scr.part, questions, roles: { Woman: 'A', Man: 'B', Narrator: 'N' }, lines: talk.map((l) => ({ speaker: WHO[l.who], text: l.text })) } : { id, hint: scr.hint, questions } });
      }
      n += scr.questions.length;
    }
  }
  return out;
}

// Everything answered wrong and not yet solved: { due: [block], later: number of questions }.
// block = { task, item with only the wrong questions, keys }. The content is loaded only for what the learner has done.
export async function mistakes(exam, now = Date.now()) {
  const today = day(now);
  const ibt = exam !== 'itp';
  const tasks = attempts({ kind: 'task' }).filter((a) => ibt && TYPES.includes(a.task));
  const tests = attempts({ kind: 'test' }).filter(() => ibt);
  const itp = ibt ? [] : itpDone();
  const [{ isCorrect }, bank, full, itpCore] = await Promise.all([
    import('../tasks/writing.js'),
    tasks.length && import('../../content/bank.js'),
    tests.length && Promise.all([import('../../content/tests.js'), import('./testmodel.js')]),
    itp.length && import('./itp.js'),
  ]);
  const seen = []; // { ts, src, task, item, given }
  for (const a of tasks) {
    const item = bank.BANK[a.task].find((s) => s.id === a.setId);
    if (item) seen.push({ ts: a.ts, src: `${a.task}:${a.setId}`, task: a.task, item, given: a.detail?.response });
  }
  for (const a of tests) {
    const test = full[0].TESTS.find((t) => t.id === a.setId);
    if (test) for (const [ref, given] of Object.entries(a.detail?.responses || {})) {
      let b = null;
      try { b = full[1].resolve(test, ref); } catch { /* a test saved before its content changed */ }
      if (b?.item && TYPES.includes(b.task)) seen.push({ ts: a.ts, src: `${test.id}:${ref}`, ...b, given });
    }
  }
  for (const d of itp) {
    const set = itpCore.itpSet(d.setId);
    if (set) seen.push(...itpItems(set, d.answers || {}).map((x) => ({ ts: +new Date(d.ts), ...x })));
  }

  const { tries } = againData();
  const done = new Set(); // only the newest answer to a question counts
  const blocks = [];
  let later = 0;
  for (const x of seen.sort((a, b) => b.ts - a.ts)) {
    if (x.given?.length !== listOf(x.item).length) continue; // the set has changed since
    const wrong = [];
    listOf(x.item).forEach((q, i) => {
      const key = `${x.src}:${i}`, v = x.given[i];
      if (done.has(key) || v == null || v.length === 0) return; // no answer is not a mistake
      done.add(key);
      const again = tries[key]?.ts > x.ts ? tries[key] : null;
      if (again ? again.ok : x.task === 'writing_sentence' ? isCorrect(q, v) : v === q.answer) return;
      if (day(again?.ts || x.ts) < today) wrong.push(i); else later++;
    });
    // One sentence or one spoken line at a time; the questions of one text stay together.
    const groups = x.item.items || x.task === 'itp_sentence' ? wrong.map((i) => [i]) : wrong.length ? [wrong] : [];
    groups.forEach((g) => blocks.push({ task: x.task, item: part(x.item, g), keys: g.map((i) => `${x.src}:${i}`) }));
  }
  save({ ...againData(), [exam]: { at: now, wait: blocks.length ? today : later ? shift(today, 1) : '' } });
  return { due: blocks, later };
}

// The next portion: whole blocks, at most PER_DAY questions.
export function portion(blocks) {
  let n = 0;
  return blocks.filter((b) => { const take = n + b.keys.length <= PER_DAY; if (take) n += b.keys.length; return take; });
}

// Half a minute for a question, one more for a text and two for a talk that is played.
export const minutes = (blocks) => Math.ceil(blocks.reduce((n, b) => n + b.keys.length / 2 + (b.item.lines ? (b.item.lines.length > 4 ? 2 : 0.5) : b.item.text ? 1 : 0), 0));

// Home of both tests: one line, only on the days when something is waiting. It says what the press will take.
// The questions load after the page is drawn; nothing to solve after all: the line goes away.
const seen = {};
export function againRow(el, exam) {
  if (!againReady(exam)) return;
  mount(el, html`<div class="card list itp-open" data-block="again">${listRow({ href: `#/again?exam=${exam}`, ic: 'errors', title: 'Your mistakes', sub: 'Solve the questions you got wrong' })}</div>`);
  mistakes(exam).then(({ due }) => {
    if (!due.length) { el.replaceChildren(); return; }
    const now = portion(due), n = now.reduce((sum, b) => sum + b.keys.length, 0);
    $('small', el).textContent = `${n} question${n === 1 ? '' : 's'}, about ${minutes(now)} min`;
    if (!seen[exam]) track('again_shown', { exam, total: n }); // once per visit
    seen[exam] = true;
  }).catch(() => {}); // offline: the line stays without the number
}

// Under a result with wrong answers: the reason to come back.
export const againNote = (wrong) => (wrong ? html`<p class="small muted">Tomorrow you can solve your wrong answers again. They will be on Home.</p>` : '');
