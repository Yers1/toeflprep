// TOEFL ITP Level 1: list of sets, the test itself, and the result with every answer explained.
import { weakRows, weakSeen } from './itp-weak.js';
import { html, mount, $, on, fmtDate, confirmDialog, uid, pct, dial, listRow, examSwitch } from '../core/ui.js';
import { speakScript, stopSpeaking, unlockAudio, wait } from '../core/audio.js';
import { Countdown, timerPill, hideTimeButton } from '../core/timer.js';
import { mcqTemplate, mcqReview, collectMcq } from '../tasks/common.js';
import { marked } from '../tasks/marked.js';
import { track } from '../core/track.js';
import { remindRow } from './remind-row.js';
import { onSeen } from './on-seen.js';
import { againRow, againNote } from '../core/again.js';
import { isPro, lockScreen, askUnpaid } from '../core/access.js';
import { ITP_SETS, itpSet, itpData, saveRun, runKey, scoreItp, spoken, ROLE } from '../core/itp.js';

const total = (set) => set.sections.reduce((n, s) => n + s.total, 0);
const minutes = (list) => list.reduce((n, s) => n + s.minutes, 0);

const shown = (questions, blind) => questions.map((q) => ({ ...q, q: blind ? 'Choose the best answer to the question you heard.' : q.sentence ? marked(q.sentence) : q.q }));

export default function itp(outlet, params, query = {}) {
  if (params.report) return report(outlet, params.report);
  if (params.id) return run(outlet, itpSet(params.id), query);
  hub(outlet);
  return weakSeen(outlet, 'home');
}

// Icon and colour of each section; the grammar section borrows the pen of Writing.
const LOOK = { listening: 'listening', structure: 'writing', reading: 'reading' };
const PARTS = [
  ['S', 'Structure', '10 sentences with a gap, 6 min'],
  ['W', 'Written Expression', '10 sentences, find the mistake, 6 min'],
  ['R', 'Reading', 'One passage, 10 questions, 11 min'],
  ['A', 'Listening, Part A', '10 short conversations, 7 min'],
  ['B', 'Listening, Part B', '2 longer conversations, 6 min'],
  ['C', 'Listening, Part C', '2 talks, 6 min'],
];
const short = (s) => s.name.replace(' Comprehension', '');

// The ITP home, laid out like the iBT one: the dial with one next step, then sections, grammar, results, and which test is which.
function hub(outlet) {
  const { runs, done } = itpData();
  const [test, ...rest] = ITP_SETS;
  const sets = rest.filter((s) => !s.kind && !s.pro);
  const second = rest.find((s) => s.pro);
  const open = Object.values(runs).filter((r) => itpSet(r.setId));
  const results = done.map((d) => ({ d, set: itpSet(d.setId), r: scoreItp(itpSet(d.setId), d.answers) }));
  const latest = Object.fromEntries(test.sections.map((s) => [s.id, results.filter((x) => x.set === test).flatMap((x) => x.r.sections).find((x) => x.id === s.id)]));
  const taken = Object.values(latest).filter(Boolean);
  const sum = (list, k) => list.reduce((n, s) => n + s[k], 0);
  const share = taken.length === 3 ? pct(sum(taken, 'correct'), sum(taken, 'total')) : null;
  const weak = weakRows(results[0]?.r.weak || [], 3, (w) => w.skill);
  const value = (s) => (s ? `${s.correct} of ${s.total}` : undefined);
  // One row for each part of the test; it opens the first set that is not done yet.
  const parts = PARTS.map(([kind, title, sub]) => {
    const all = rest.filter((s) => s.kind === kind);
    const ready = all.filter((s) => done.some((d) => d.setId === s.id)).length;
    const next = all.find((s) => !done.some((d) => d.setId === s.id)) || all[0];
    return listRow({ href: `#/itp/${next.id}`, ic: LOOK[next.sections[0].id], title, sub, value: ready ? `${ready} of ${all.length} done` : `${all.length} ${all.length === 1 ? 'set' : 'sets'}`, cls: `sec-${LOOK[next.sections[0].id]}` });
  });
  const sectionHref = (id) => `#/itp/${test.id}?section=${id}`;

  mount(outlet, html`
    <section class="page home">
      <header class="head"><h1>TOEFL ITP</h1>${examSwitch('itp')}</header>
      <div class="js-again"></div>
      ${open.map((r) => html`<section class="card plan-card itp-open"><p><strong>Finish your test</strong><span>${r.only ? `${itpSet(r.setId).sections.find((s) => s.id === r.only)?.name}, one section` : itpSet(r.setId).title}. Your answers and time are saved.</span></p>
        <a class="btn btn-primary" href="#/itp/${r.setId}${r.only ? `?section=${r.only}` : ''}">Continue</a></section>`)}
      <div class="js-unpaid"></div>
      <div class="duo">
        <section class="card main-dial">
          <div class="dial-box">${dial(share == null ? null : 1 + share / 20)}<p><b class="${share == null ? 'is-count' : ''}">${share == null ? `${taken.length} of 3` : `${share}%`}</b><span>${share == null ? 'sections done' : 'correct answers'}</span></p></div>
          <div class="dial-foot"><p>Level 1 practice test: ${total(test)} questions, ${minutes(test.sections)} minutes, free</p>
            <a class="btn btn-primary" href="#/itp/${test.id}">Start the full test</a></div>
        </section>
        <section class="home-col">
          <div><h2>Practice by part</h2>
            <div class="card list">${parts}</div></div>
        </section>
        <section class="home-col">
          <div><h2>Full sections with a timer</h2>
            <div class="card list">${test.sections.map((s) => listRow({ href: sectionHref(s.id), ic: LOOK[s.id], title: short(s), sub: `${s.total} questions, ${s.minutes} min`, value: value(latest[s.id]), cls: `sec-${LOOK[s.id]}` }))}</div></div>
          <div><h2>One more full test</h2>
            <div class="card list">${listRow({ href: `#/itp/${second.id}`, ic: 'tests', title: 'Practice Test 2', sub: `${total(second)} new questions, ${minutes(second.sections)} min`, value: isPro() ? '' : 'Pro' })}
              ${second.sections.map((s) => listRow({ href: `#/itp/${second.id}?section=${s.id}`, ic: LOOK[s.id], title: short(s), sub: `${s.total} questions, ${s.minutes} min`, value: isPro() ? '' : 'Pro', cls: `sec-${LOOK[s.id]}` }))}</div></div>
          <div><h2>Mixed grammar sets</h2>
            <div class="card list">${sets.map((s, i) => listRow({ href: `#/itp/${s.id}`, ic: 'writing', title: `Grammar set ${i + 1}`, sub: `${total(s)} questions, ${minutes(s.sections)} min, a rule for every answer`, value: value(results.find((x) => x.set === s)?.r.sections[0]), cls: 'sec-writing' }))}</div></div>
        </section>
        ${results.length ? html`<section class="home-col">
          ${weak.length ? html`<div><h2>What to work on first</h2>
            <div class="card list">${weak}</div></div>` : ''}
          <div><h2>Your results</h2>
            <div class="card list">${results.slice(0, 5).map(({ d, set, r }) => listRow({ href: `#/itp/report/${d.id}`, ic: 'tests', title: set.kind || set.pro ? set.title : set !== test ? `Grammar set ${sets.indexOf(set) + 1}` : r.sections.length === 3 ? 'Full practice test' : r.sections.map(short).join(', '), sub: fmtDate(d.ts), value: `${sum(r.sections, 'correct')} of ${sum(r.sections, 'total')}` }))}</div></div>
        </section>` : ''}
        <section class="card itp-which ${results.length ? '' : 'is-wide'}"><h2>ITP or iBT?</h2>
          <p>Take the test that your school or program names. ETS says that the ITP does not replace the iBT.</p>
          <table><thead><tr><td></td><th scope="col">ITP, Level 1</th><th scope="col">iBT</th></tr></thead><tbody>
            <tr><th scope="row">Who gives it</th><td>Your school or university</td><td>ETS, at a test center or at home</td></tr>
            <tr><th scope="row">Sections</th><td>Listening, grammar, reading</td><td>Reading, listening, writing, speaking</td></tr>
            <tr><th scope="row">Score</th><td>310–677</td><td>1–6</td></tr></tbody></table>
          <p class="small muted">Our own questions, not from ETS. We show how many answers are correct, not an ITP score: ETS uses its own table for that.</p></section>
      </div>
    </section>`);
  againRow($('.js-again', outlet), 'itp');
  askUnpaid($('.js-unpaid', outlet));
}

function run(outlet, set, query) {
  if (!set) { mount(outlet, html`<section class="page"><h1>Test not found</h1><p><a href="#/itp">Back to TOEFL ITP</a></p></section>`); return undefined; }
  if (set.pro && !isPro()) { mount(outlet, lockScreen('ITP Practice Test 2', '#/itp', `${total(set)} new questions in all 3 sections, ${minutes(set.sections)} minutes, with a reason for every answer.`)); return undefined; }
  const only = query.section || '';
  const key = runKey(set.id, only);
  const sections = set.sections.filter((s) => !only || s.id === only);
  if (!sections.length) { location.replace('#/itp'); return undefined; }
  const st = itpData().runs[key] || { setId: set.id, only, sec: 0, at: 0, heard: -1, left: null, answers: {} };
  let clock = null;
  let ctl = null;
  let over = false;

  const sec = () => sections[st.sec];
  const first = (i) => sec().screens.slice(0, i).reduce((n, s) => n + s.questions.length, 0);
  const save = () => {
    if (over || st.left == null) return; // nothing to keep before the first section starts
    if (clock) st.left = clock.remaining();
    saveRun(key, st);
  };
  const quiet = () => { ctl?.abort(); ctl = null; stopSpeaking(); };

  function intro() {
    const s = sec();
    const parts = [...new Map(s.screens.map((x) => [x.part, x.hint]))];
    mount(outlet, html`<section class="page narrow"><div class="card itp-intro">
      <p class="muted small">${sections.length > 1 ? `Section ${st.sec + 1} of ${sections.length}` : set.title}</p>
      <h1>${s.name}</h1>
      <p>${s.total} questions, ${s.minutes} minutes. Wrong answers do not take points away, so answer every question.</p>
      <dl class="itp-parts">${parts.map(([name, hint]) => html`<dt>${name}</dt><dd>${hint}</dd>`)}</dl>
      ${s.id === 'listening' ? html`<p>You hear everything once. As in the real test, the questions are spoken and not printed. Check that your sound is on.</p>` : ''}
      <div class="row gap-s wrap"><button class="btn btn-primary js-start" type="button">${st.left == null ? 'Start' : 'Continue'}</button>${st.left != null || st.sec ? html`<button class="btn btn-ghost js-over" type="button">Start over</button>` : ''}<a class="btn btn-ghost" href="#/itp">Not now</a></div>
      ${st.left != null ? html`<p class="small muted">Your answers are saved. Time left in this section: ${Math.max(1, Math.round(st.left / 60))} min.</p>` : ''}
    </div></section>`);
    $('.js-start', outlet).addEventListener('click', () => {
      unlockAudio();
      if (st.left == null) { st.left = s.minutes * 60; st.answers[s.id] = Array(s.total).fill(null); track('itp_started', { set: set.id, section: s.id, from: query.from }); }
      frame();
      clock = new Countdown(st.left, { onTick: (l) => { const t = $('.js-timer', outlet); if (t) timerPill(t, l, s.minutes * 60); }, onEnd: endSection });
      clock.start();
      if (!clock) return; // no time was left: the section has ended
      save();
      draw();
    });
    $('.js-over', outlet)?.addEventListener('click', async () => {
      if (!await confirmDialog('Start again? The answers you saved in this test will be deleted.', { okLabel: 'Start over', danger: true }) || over) return;
      Object.assign(st, { sec: 0, at: 0, heard: -1, left: null, answers: {} });
      saveRun(key, null);
      intro();
    });
    window.scrollTo({ top: 0 });
  }

  function frame() {
    mount(outlet, html`<section class="page"><div class="ets-frame itp-run">
      <div class="task-bar"><span class="eyebrow"><b>${sec().name}</b> <span class="js-count"></span></span>
        <span class="bar-tools"><span class="timer-pill js-timer"></span></span></div>
      <div class="task-body js-body" tabindex="-1"></div>
      <div class="itp-foot"><button class="btn btn-ghost js-exit" type="button">Save and exit</button><span class="itp-move"><button class="btn js-back" type="button">Back</button><button class="btn btn-primary js-next" type="button">Next</button></span></div>
    </div></section>`);
    $('.bar-tools', outlet).insertAdjacentHTML('afterbegin', hideTimeButton);
  }

  function draw() {
    quiet();
    const s = sec();
    const scr = s.screens[st.at];
    const from = first(st.at);
    const heard = !!scr.say;
    const lastOne = st.at === s.screens.length - 1;
    $('.js-count', outlet).textContent = `Question${scr.questions.length > 1 ? `s ${from + 1}–${from + scr.questions.length}` : ` ${from + 1}`} of ${s.total}`;
    const questions = html`<p class="instruction">${scr.hint}</p>${mcqTemplate(shown(scr.questions, heard), 'itp', 'itp', { startIndex: from })}`;
    const body = $('.js-body', outlet);
    mount(body, scr.passage
      ? html`<div class="split"><article class="split-left passage" tabindex="0"><h2 class="passage-title">${scr.passage.title}</h2>${scr.passage.text.split('\n\n').map((p) => html`<p>${p}</p>`)}</article><div class="split-right">${questions}</div></div>`
      : heard ? html`<div class="itp-listen"><h2>${scr.title || scr.part}</h2>
          <p class="player-status js-status" aria-live="polite">Listen.</p><button class="btn btn-primary js-play" type="button" hidden>Play the audio</button>
          <div class="transcript js-script" hidden>${spoken(scr).map((l) => html`<p>${l.text}</p>`)}</div><div class="js-ask" hidden>${questions}</div></div>`
        : questions);
    // earlier answers on this screen
    scr.questions.forEach((_, i) => {
      const v = st.answers[s.id][from + i];
      const box = v == null ? null : body.querySelector(`input[name="itp-${i}"][value="${v}"]`);
      if (box) box.checked = true;
    });
    $('.js-back', outlet).hidden = s.id === 'listening' || st.at === 0;
    const next = $('.js-next', outlet);
    next.textContent = lastOne ? 'Finish section' : 'Next';
    next.disabled = heard;
    body.focus({ preventScroll: true }); // the button that was pressed may be gone
    window.scrollTo({ top: 0 });
    if (heard) play(scr, next);
  }

  // Never ask about audio nobody heard: first a tap, then the transcript.
  async function play(scr, next) {
    ctl = new AbortController();
    const { signal } = ctl;
    const status = $('.js-status', outlet);
    const btn = $('.js-play', outlet);
    const ask = () => { $('.js-ask', outlet).hidden = false; next.disabled = false; st.heard = st.at; save(); };
    const lines = st.heard === st.at ? spoken(scr).slice(-1) : spoken(scr); // after a return only the question is repeated
    for (let tries = 0; tries < 2; tries++) {
      await wait(tries ? 0 : 600, signal);
      if (signal.aborted) return;
      status.textContent = 'Listen.';
      const ok = await speakScript(lines, ROLE, { signal });
      if (signal.aborted) return;
      if (ok) { status.textContent = 'Now answer the question.'; ask(); return; }
      if (tries) break;
      status.textContent = 'The audio did not play. Check the sound on your device and tap the button.';
      btn.hidden = false;
      await new Promise((r) => { btn.addEventListener('click', () => { unlockAudio(); r(); }, { once: true }); signal.addEventListener('abort', r, { once: true }); });
      btn.hidden = true;
    }
    status.textContent = 'This browser does not play the audio, so you can read the text instead.';
    $('.js-script', outlet).hidden = false;
    ask();
  }

  function endSection() {
    if (over) return;
    quiet();
    clock?.stop();
    clock = null;
    document.querySelector('dialog.dialog')?.close();
    if (st.sec < sections.length - 1) { st.sec += 1; st.at = 0; st.heard = -1; st.left = null; saveRun(key, st); intro(); return; }
    over = true;
    const entry = { id: uid(), setId: set.id, ts: Date.now(), answers: st.answers };
    const r = scoreItp(set, st.answers);
    track('itp_finished', { set: set.id, sections: r.sections.map((x) => x.id).join(), correct: r.sections.reduce((n, x) => n + x.correct, 0), total: r.sections.reduce((n, x) => n + x.total, 0) });
    saveRun(key, null, { done: [entry, ...itpData().done].slice(0, 50) });
    window.dispatchEvent(new CustomEvent('tp:data')); // the streak and the leaderboard count it now, not on the next visit
    location.replace(`#/itp/report/${entry.id}`);
  }

  on(outlet, 'change', 'input[type="radio"]', () => {
    const scr = sec().screens[st.at];
    collectMcq(outlet, scr.questions, 'itp').forEach((v, i) => { st.answers[sec().id][first(st.at) + i] = v; });
    save();
  });
  on(outlet, 'click', '.js-back', () => { st.at -= 1; save(); draw(); });
  on(outlet, 'click', '.js-next', async () => {
    if (st.at < sec().screens.length - 1) { st.at += 1; save(); draw(); return; }
    const here = sec();
    const empty = st.answers[here.id].filter((v) => v == null).length;
    const text = empty ? `${empty} question${empty > 1 ? 's have' : ' has'} no answer yet. Finish this section anyway?` : 'Finish this section? You cannot come back to it.';
    if (await confirmDialog(text, { okLabel: 'Finish section', cancelLabel: 'Go back' }) && sec() === here && clock) endSection();
  });
  on(outlet, 'click', '.js-exit', () => { location.hash = '#/itp'; });
  window.addEventListener('pagehide', save);
  intro();
  return () => { save(); over = true; quiet(); clock?.stop(); window.removeEventListener('pagehide', save); };
}

let sawOffer = false;
function report(outlet, id) {
  const entry = itpData().done.find((d) => d.id === id);
  const set = entry && itpSet(entry.setId);
  if (!set) { mount(outlet, html`<section class="page"><h1>Result not found</h1><p>Results are kept only in the browser where you took the test. <a href="#/itp">Back to TOEFL ITP</a></p></section>`); return; }
  const r = scoreItp(set, entry.answers);
  const todo = ITP_SETS.filter((s) => s.id !== set.id && !itpData().done.some((d) => d.setId === s.id));
  const next = (set.kind && (todo.find((s) => s.kind === set.kind) || todo.find((s) => s.kind))) || todo[0]; // after a short set comes another short set
  const second = itpSet('l1t2');
  const offer = !isPro() && set !== second && next !== second; // Next stays free; the paid test is one quiet row under it
  const weak = weakRows(r.weak, 6, (w) => (r.sections.length > 1 ? `${r.sections.find((s) => s.id === w.section).name.split(' ')[0]}: ${w.skill.toLowerCase()}` : w.skill));
  mount(outlet, html`<section class="page">
    <header class="page-head"><h1>Your result</h1><p class="muted">${set.title}, ${fmtDate(entry.ts)}</p></header>
    <div class="test-grid">${r.sections.map((s) => html`<article class="test-card itp-score"><h2>${s.name}</h2>
      <p class="itp-num">${s.correct}<small> of ${s.total}</small></p><div class="meter"><span style="width:${pct(s.correct, s.total)}%"></span></div></article>`)}</div>
    <p class="small muted">This is the number of correct answers, not an ITP score. ETS turns correct answers into a score from 310 to 677 with its own table. We do not have that table, so we do not guess.</p>
    ${r.weak.length ? weak.length ? html`<section class="section-block"><h2>What to work on first</h2><div class="card list">${weak}</div></section>` : '' : html`<p><strong>Every answer is correct.</strong></p>`}
    <div class="row gap-s wrap">${next ? html`<a class="btn btn-primary" href="#/itp/${next.id}">Next: ${next.title}${next.pro && !isPro() ? ' · Pro' : ''}</a>` : ''}<a class="btn btn-ghost" href="#/itp">All ITP practice</a></div>
    <div class="js-unpaid"></div>
    ${offer ? html`<div class="card list js-itp2">${listRow({ href: `#/itp/${second.id}`, ic: 'tests', title: 'Practice Test 2', sub: `${total(second)} new questions, ${minutes(second.sections)} min`, value: 'Pro' })}</div>` : ''}
    ${againNote(Object.values(entry.answers).flat().filter((v) => v != null).length > r.sections.reduce((n, s) => n + s.correct, 0))}
    <div class="js-remind-place"></div>
    <section class="section-block"><h2>Your answers</h2>${set.sections.filter((s) => entry.answers[s.id]).map((s) => {
      let n = 0;
      return html`<details class="card itp-review" ${r.sections.length === 1 ? 'open' : ''}><summary>${s.name}</summary>${s.screens.map((x) => {
        const from = n; n += x.questions.length;
        const script = x.script ? (x.lines.length ? x.script : null) : x.lines;
        return html`${x.passage ? html`<h3>${x.passage.title}</h3><details class="itp-text"><summary>Show the passage</summary>${x.passage.text.split('\n\n').map((p) => html`<p>${p}</p>`)}</details>` : ''}
          ${script ? html`<details class="itp-text"><summary>${x.title ? `What you heard: ${x.title.toLowerCase()}` : `What you heard in question ${from + 1}`}</summary>${script.map((l) => html`<p><strong>${l.who === 'W' ? 'Woman' : 'Man'}:</strong> ${l.text}</p>`)}</details>` : ''}
          ${mcqReview(shown(x.questions, false), entry.answers[s.id].slice(from, n), { startIndex: from })}`;
      })}</details>`;
    })}</section>
  </section>`);
  weakSeen(outlet, 'result');
  askUnpaid($('.js-unpaid', outlet));
  const row = $('.js-itp2', outlet);
  if (row) onSeen(row, () => { if (!sawOffer) track('itp_pro_seen', { set: set.id }); sawOffer = true; }); // once per visit
  const free = todo.find((s) => s.kind);
  remindRow($('.js-remind-place', outlet), free ? `/itp/${free.id}` : '/itp/' + set.id, 'itp');
}
