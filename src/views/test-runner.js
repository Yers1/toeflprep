// Exam-mode runner: adaptive Reading and Listening modules, timed Writing and
// Speaking tasks, then a score report.

import { html, mount, $, confirmDialog } from '../core/ui.js';
import { addAttempt } from '../core/store.js';
import { getMic, micErrorMessage, support, stopSpeaking, unlockAudio } from '../core/audio.js';
import { Countdown, timerPill } from '../core/timer.js';
import { TASKS, SECTIONS } from '../tasks/index.js';
import { TESTS } from '../../content/tests.js';
import { testLocked, lockScreen } from '../core/access.js';
import { track } from '../core/track.js';
import {
  SECTION_ORDER, moduleTime, sectionMinutes, readingBlockTime, ROUTE_THRESHOLD, moduleBlocks, productiveBlocks,
  questionCount, gradeObjective, scoreTest, testSummaryBand,
} from '../core/testmodel.js';
import { sessionAudio } from './session-audio.js';

// Some Firefox versions list speech recognition but never start it, so the feature check alone is not enough (Dec 2026).
const DEAF = !support.asr || /firefox/i.test(navigator.userAgent);

const DIRECTIONS = {
  reading: 'In this section you will read texts from academic and daily-life contexts and answer questions. The section has two modules. The second module is chosen based on your performance in the first.',
  listening: 'In this section you will hear conversations, announcements and short talks, and choose the best response to spoken sentences. Each recording plays once. The clock only runs while you answer.',
  writing: 'In this section you will complete three tasks: Build a Sentence (10 items), Write an Email (7 minutes) and Write for an Academic Discussion (10 minutes).',
  speaking: 'In this section you will complete two tasks: Listen and Repeat (7 sentences) and Take an Interview (4 questions). There is no preparation time. Speak after the beep.',
  writing_sentence: 'Put the words in the correct order to complete the response. You have 5 minutes 50 seconds for 10 items.',
  writing_email: 'Read the situation and write an email. You have 7 minutes. Address all three points.',
  writing_discussion: 'Read the professor’s question and your classmates’ posts, then write your contribution. You have 10 minutes.',
  speaking_repeat: 'You will hear 7 sentences. Repeat each sentence exactly as you heard it after the beep.',
  speaking_interview: 'An interviewer will ask you 4 questions. You have 45 seconds to answer each. There is no preparation time.',
};

export default function testRunner(outlet, { id }, query) {
  const test = TESTS.find((t) => t.id === id);
  if (!test) {
    mount(outlet, html`<section class="page"><h1>Test not found</h1><p><a href="#/tests">All tests</a></p></section>`);
    return;
  }
  if (testLocked(TESTS.indexOf(test))) {
    mount(outlet, lockScreen(test.title, '#/tests', true));
    return;
  }
  const sections = query.section && SECTION_ORDER.includes(query.section) ? [query.section] : SECTION_ORDER;
  const full = sections.length === 4;
  let detail = { testId: test.id, sections, responses: {}, routes: {}, assess: {}, startedAt: Date.now(), plan: query.plan };
  // The run is saved after every module and task, so a reload or Exit costs one part, not 90 minutes.
  // ponytail: the part in progress restarts; saving inside it needs every task engine to restore its answers.
  const saveKey = `tp3:run:${test.id}:${full ? 'all' : sections[0]}`;
  let started = false;
  let resumed = false;
  const keep = (part) => {
    track('test_part_done', { test: test.id, part });
    // Recordings live only in this page: their links are dead after a reload.
    try { localStorage.setItem(saveKey, JSON.stringify({ at: Date.now(), detail }, (k, v) => (k === 'url' ? undefined : v))); } catch { /* storage full: the test still runs */ }
  };
  const forget = () => { try { localStorage.removeItem(saveKey); } catch { /* ignore */ } };
  const saved = () => {
    try {
      const s = JSON.parse(localStorage.getItem(saveKey));
      return s && Date.now() - s.at < 7 * 864e5 ? s.detail : null;
    } catch { return null; }
  };
  const has = (d, blocks) => blocks.every((b) => b.ref in d.responses);
  const sectionDone = (d, s) => (s === 'reading' || s === 'listening'
    ? !!d.routes[s] && has(d, moduleBlocks(test, s, d.routes[s]))
    : has(d, productiveBlocks(test, s)));
  const warnLeave = (e) => e.preventDefault();
  const audio = {};
  let controller = null;
  let moduleTimer = null;
  let aborted = false;

  mount(outlet, html`
    <section class="exam">
      <header class="exam-bar">
        <button class="ets-btn js-exit" type="button">Exit</button><span class="js-count"></span>
        <div class="exam-where">
          <strong class="js-where">${test.title}</strong>
          <span class="js-hint"></span>
        </div>
        <div class="exam-tools">
          <span class="timer-pill js-timer" hidden></span>
          <button class="ets-btn js-hide" type="button" hidden>Hide Time</button>
          <button class="ets-btn js-review" type="button" hidden>Review</button>
          <button class="ets-btn js-back" type="button" hidden>Back</button>
          <button class="ets-btn ets-next js-next" type="button" hidden>Next</button>
        </div>
      </header>
      <div class="exam-stage"></div>
    </section>`);

  const stage = $('.exam-stage', outlet);
  const nextBtn = $('.js-next', outlet);
  const backBtn = $('.js-back', outlet);
  const reviewBtn = $('.js-review', outlet);
  const hideBtn = $('.js-hide', outlet);
  // Next lives in the top bar like on the real test; foot.hidden toggles it.
  const foot = { set hidden(v) { nextBtn.hidden = v; } };
  const timerEl = $('.js-timer', outlet);
  const where = $('.js-where', outlet);
  const countEl = $('.js-count', outlet);
  const hint = $('.js-hint', outlet);

  $('.js-exit', outlet).addEventListener('click', async () => {
    if (!started || await confirmDialog('Exit the test? The parts you finished are saved for 7 days. The part you are on now will start again.', { okLabel: 'Exit test', danger: true })) {
      if (started) track('test_exited', { test: test.id, at: where.textContent });
      teardown();
      location.hash = '#/tests?left=1';
    }
  });

  hideBtn.addEventListener('click', () => {
    const off = timerEl.classList.toggle('is-hidden');
    hideBtn.textContent = off ? 'Show Time' : 'Hide Time';
  });

  function teardown() {
    aborted = true;
    window.removeEventListener('beforeunload', warnLeave);
    controller?.destroy?.();
    moduleTimer?.stop();
    stopSpeaking();
  }

  function screen(template, { button = 'Continue', hideTimer = true, after = '', setup } = {}) {
    return new Promise((resolve) => {
      if (hideTimer) { timerEl.hidden = true; hideBtn.hidden = true; }
      backBtn.hidden = true;
      reviewBtn.hidden = true;
      countEl.textContent = '';
      foot.hidden = true;
      mount(stage, html`<div class="exam-card">${template}<div class="row end"><button class="btn btn-primary js-go" type="button">${button}</button></div>${after}</div>`);
      where.textContent = $('h1, h2', stage)?.textContent || test.title; // the bar names this card, not the part before it
      hint.textContent = '';
      $('.js-go', stage).addEventListener('click', () => { unlockAudio(); resolve(); }, { once: true }); // the tap lets iOS start the next audio by itself
      setup?.(resolve);
      $('.js-go', stage).focus({ preventScroll: true });
    });
  }

  // ------------------------------------------------------------ intro ---
  async function intro() {
    const mins = (s) => sectionMinutes(test, s); // this test's own time: Reading and Listening are shorter than on the exam
    const minutes = sections.reduce((sum, s) => sum + mins(s), 0);
    const old = saved();
    const next = old && sections.find((s) => !sectionDone(old, s));
    const from = next && `${SECTIONS[next].name}${old.routes[next] ? ', Module 2' : ''}`; // a route is set once Module 1 is done
    const rules = html`
      <div class="checklist">
        <p class="strong">Good to know</p>
        <ul>
          ${sections.some((s) => s === 'listening' || s === 'speaking') ? html`<li>Use headphones in a quiet room.</li>` : ''}
          ${sections.includes('speaking') ? html`<li>${full ? 'Speaking comes last and needs' : 'You need'} a microphone.</li>` : ''}
          ${sections.includes('reading') ? html`<li>Reading: you can go back inside a module, but not to Module 1 from Module 2.</li>` : ''}
          ${sections.some((s) => s !== 'reading') ? html`<li>${full ? 'Other sections: you' : 'You'} cannot go back, as on the real test.</li>` : ''}
          ${sections.includes('speaking') && DEAF ? html`<li class="warn">Speaking may get no score in this browser: it often cannot turn speech into text. Use Chrome or Edge.</li>` : ''}
        </ul>
      </div>`;
    await screen(html`
      <p class="eyebrow">${full ? 'Full practice test' : `${SECTIONS[sections[0]].name} section test`}</p>
      <h1>${test.title}</h1>
      <p class="lead">${next
        ? `You stopped before the end. Your finished parts are saved: continue with ${from}.`
        : `${minutes} minutes, and you get your level on the 1–6 scale. Every finished part is saved, so you can stop and come back.`}</p>`, {
      button: next ? `Continue with ${from}` : `Start ${full ? 'the full test' : SECTIONS[sections[0]].name} · ${minutes} min`,
      after: html`
        ${next ? html`<p><button class="link-btn js-over" type="button">Start over from the beginning</button></p>` : ''}
        ${full && !next ? html`
          <h2 class="exam-short">Short on time? Take one section</h2>
          <ul class="exam-sections">
            ${sections.map((s) => html`<li><a href="#/test/${test.id}?section=${s}${query.plan ? `&plan=${encodeURIComponent(query.plan)}` : ''}">${SECTIONS[s].name}</a><span>${mins(s)} min</span></li>`)}
          </ul>` : ''}
        ${rules}`,
      setup: (go) => $('.js-over', stage)?.addEventListener('click', async () => {
        if (!await confirmDialog('Start again? The finished parts of this test will be deleted.', { okLabel: 'Start over', danger: true }) || aborted) return;
        forget();
        go('over');
      }),
    }).then((how) => { if (next && how !== 'over') { detail = { ...old, plan: query.plan || old.plan }; resumed = true; } });
    started = true;
    window.addEventListener('beforeunload', warnLeave);
    track('test_started', { test: test.id, sections: full ? 'all' : sections[0], resumed });
  }

  // ---------------------------------------------------------- modules ---
  // Every block of the module stays mounted (hidden when not current), so Reading
  // can go Back and jump from Review like the real test. Listening only moves on.
  function runModule(section, key, moduleNo) {
    return new Promise((resolve) => {
      const blocks = moduleBlocks(test, section, key);
      const counts = blocks.map((b) => questionCount(b.task, b.item));
      const starts = counts.map((_, k) => counts.slice(0, k).reduce((a, n) => a + n, 0));
      const totalQ = counts.reduce((a, n) => a + n, 0);
      const free = section === 'reading';
      const ctls = [];
      const seen = [];
      let i = -1;
      let ended = false;
      let reviewClose = null;
      where.textContent = `${SECTIONS[section].name} · Module ${moduleNo}`;
      foot.hidden = false;
      timerEl.hidden = false;
      hideBtn.hidden = false;
      backBtn.hidden = !free;
      reviewBtn.hidden = !free;
      hint.textContent = section === 'listening' ? 'The clock pauses while audio plays.' : '';
      mount(stage, html`${blocks.map((b, k) => html`<div class="exam-block" data-blk="${k}" hidden>${free ? html`<p class="eyebrow">${TASKS[b.task].name}</p>` : ''}<div class="js-block"></div></div>`)}`);

      const collect = (k) => ctls[k]?.collect?.() ?? null;
      const end = () => {
        if (ended) return;
        ended = true;
        moduleTimer.stop();
        blocks.forEach((b, k) => { detail.responses[b.ref] = seen[k] ? collect(k) : null; ctls[k]?.destroy?.(); });
        controller = null;
        reviewClose?.();
        resolve(blocks.map((b) => b.ref));
      };

      moduleTimer = new Countdown(moduleTime(test, section, key), {
        onTick: (left, total) => timerPill(timerEl, left, total),
        onEnd: end,
      }).start();

      const nameNext = () => { nextBtn.innerHTML = i + 1 < blocks.length || ctls[i].more?.() ? 'Next' : 'Finish<span class="not-phone"> module</span>'; };

      const show = (k) => {
        if (aborted || ended) return;
        if (i >= 0) $(`[data-blk="${i}"]`, stage).hidden = true;
        i = k;
        const box = $(`[data-blk="${k}"]`, stage);
        box.hidden = false;
        const b = blocks[k];
        const n = counts[k];
        countEl.innerHTML = `<span class="not-phone">Question${n > 1 ? 's' : ''} </span>${starts[k] + 1}${n > 1 ? `–${starts[k] + n}` : ''} of ${totalQ}`;
        if (section === 'reading') {
          const s = readingBlockTime(b);
          hint.textContent = `Pace: about ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} for this task`;
        }
        nextBtn.disabled = false;
        backBtn.disabled = k === 0;
        if (!seen[k]) {
          seen[k] = true;
          ctls[k] = TASKS[b.task].engine.render($('.js-block', box), b.item, {
            mode: 'test',
            seed: `${detail.startedAt}:${b.ref}`,
            startIndex: starts[k],
            setCount: (q) => { if (i === k) countEl.textContent = `Question ${starts[k] + q + 1} of ${totalQ}`; },
            setCanAdvance: (ok) => {
              if (i !== k) return;
              nextBtn.disabled = !ok;
              if (section === 'listening') { if (ok) moduleTimer.start(); else moduleTimer.pause(); }
            },
          });
        }
        controller = ctls[k];
        nameNext();
        window.scrollTo(0, 0);
      };

      // Per-question state for the Review grid.
      const states = () => blocks.flatMap((b, k) => {
        if (!seen[k]) return Array(counts[k]).fill('unseen');
        const r = collect(k) || [];
        return Array.from({ length: counts[k] }, (_, q) => (r[q] != null && r[q] !== '' ? 'answered' : 'unanswered'));
      });

      reviewBtn.onclick = () => {
        const st = states();
        const modal = document.createElement('div');
        modal.className = 'ets-modal';
        mount(modal, html`<div class="ets-dialog" role="dialog" aria-modal="true" aria-label="Review questions">
          <h2>Review Questions</h2>
          <p class="muted small">${SECTIONS[section].name} · Module ${moduleNo} · ${st.filter((x) => x === 'answered').length} of ${totalQ} answered</p>
          <p class="ets-legend"><span class="answered">Answered</span><span class="unanswered">Unanswered</span><span class="unseen">Not seen</span></p>
          <div class="ets-grid">${st.map((x, q) => html`<button type="button" class="${x}${q >= starts[i] && q < starts[i] + counts[i] ? ' current' : ''}" data-q="${q}">${q + 1}</button>`)}</div>
          <div class="row end"><button class="btn btn-primary js-close" type="button">Close</button></div>
        </div>`);
        document.body.appendChild(modal);
        reviewClose = () => { modal.remove(); reviewClose = null; };
        modal.addEventListener('click', (e) => {
          const q = e.target.closest('[data-q]');
          if (q) { show(starts.findLastIndex((s0) => s0 <= Number(q.dataset.q))); reviewClose(); }
          else if (e.target === modal || e.target.closest('.js-close')) reviewClose();
        });
        $('.js-close', modal).focus();
      };

      backBtn.onclick = () => { if (i > 0) show(i - 1); };
      nextBtn.onclick = async () => {
        if (ended) return;
        if (ctls[i].more?.()) { ctls[i].step(); nameNext(); window.scrollTo(0, 0); return; } // a talk asks one question at a time
        if (i + 1 < blocks.length) { show(i + 1); return; }
        const open = free ? states().filter((x) => x !== 'answered').length : 0;
        if (open && !(await confirmDialog(`${open} question${open > 1 ? 's are' : ' is'} not answered. Finish the module anyway? You cannot return to it.`, { okLabel: 'Finish module' }))) return;
        end();
      };
      show(0);
    });
  }

  async function runAdaptive(section) {
    if (sectionDone(detail, section)) return;
    if (!detail.routes[section]) {
      await screen(html`<p class="eyebrow">Section</p><h2>${SECTIONS[section].name}</h2><p>${DIRECTIONS[section]}</p>`, { button: 'Start module 1' });
      const refs1 = await runModule(section, 'm1', 1);
      if (aborted) return;
      const g = gradeObjective(test, refs1, detail.responses);
      detail.routes[section] = g.total && g.correct / g.total >= ROUTE_THRESHOLD ? 'hard' : 'easy';
      keep(`${section} m1`);
    }
    await screen(html`<p class="eyebrow">${SECTIONS[section].name}</p><h2>Module 2</h2><p>Module 1 is complete and saved. The next module has been selected for you.</p>`, { button: 'Start module 2' });
    await runModule(section, detail.routes[section], 2);
    if (!aborted) keep(`${section} m2`);
  }

  // ------------------------------------------------------ productive ----
  function runProductive(block) {
    return new Promise((resolve) => {
      const task = TASKS[block.task];
      where.innerHTML = `<span class="not-phone">${SECTIONS[task.section].name} · </span>${task.name}`; // the name alone fits a phone next to the clock
      countEl.textContent = '';
      const speaking = task.section === 'speaking';
      timerEl.hidden = speaking;
      hideBtn.hidden = speaking;
      foot.hidden = speaking || block.task === 'writing_sentence';
      hint.textContent = speaking ? '' : 'You can submit early. The task ends automatically when time runs out.';
      nextBtn.disabled = false;
      nextBtn.textContent = 'Submit and continue';
      let done = false;
      const finish = (response) => {
        if (done) return;
        done = true;
        controller?.destroy?.();
        controller = null;
        detail.responses[block.ref] = response ?? null;
        keep(block.task);
        resolve();
      };
      mount(stage, html`<div class="exam-block js-block"></div>`);
      controller = task.engine.render($('.js-block', stage), block.item, {
        mode: 'test',
        seed: `${detail.startedAt}:${block.ref}`,
        onDone: finish,
        timerEl: speaking ? null : timerEl,
        setCount: (t) => { countEl.textContent = t; },
      });
      nextBtn.onclick = async () => {
        if (await confirmDialog('Submit this task now? You cannot return to it.', { okLabel: 'Submit' })) finish(controller?.collect?.());
      };
    });
  }

  async function runLinear(section) {
    if (sectionDone(detail, section)) return;
    const deaf = section === 'speaking' && DEAF;
    const go = await screen(html`<p class="eyebrow">Section</p><h2>${SECTIONS[section].name}</h2><p>${DIRECTIONS[section]}</p>
      ${deaf ? html`<p class="notice"><b>You may get no score here.</b> This browser often cannot turn speech into text. For a score, open 6climb.com in Chrome or Edge and take Speaking there${full ? ' as a separate section' : ''}.</p>` : ''}`, {
      button: 'Continue',
      after: deaf && full ? html`<p><button class="link-btn js-skip" type="button">Finish without Speaking</button></p>` : '',
      setup: (done) => $('.js-skip', stage)?.addEventListener('click', () => done('skip')),
    });
    if (go === 'skip') { detail.sections = detail.sections.filter((s) => s !== section); return; }
    if (section === 'speaking' && !aborted) {
      for (let ok = false; !ok && !aborted;) {
        try { await getMic(); ok = true; } catch (err) {
          const how = await screen(html`<h2>Microphone unavailable</h2><p class="error">${micErrorMessage(err)}</p>
            <p>${full ? 'Allow the microphone and try again. Or finish now: your report will cover Reading, Listening and Writing, and you can take Speaking later as a separate section.' : 'Speaking cannot be scored without a microphone. Allow it and try again.'}</p>`, {
            button: 'Try again',
            after: full ? html`<p><button class="link-btn js-skip" type="button">Finish without Speaking</button></p>` : '',
            setup: (go) => $('.js-skip', stage)?.addEventListener('click', () => go('skip')),
          });
          if (how === 'skip') { detail.sections = detail.sections.filter((s) => s !== section); return; }
        }
      }
    }
    for (const block of productiveBlocks(test, section)) {
      if (aborted) return;
      if (has(detail, [block])) continue;
      await screen(html`<p class="eyebrow">${SECTIONS[section].name}</p><h2>${TASKS[block.task].name}</h2><p>${DIRECTIONS[block.task]}</p>`, { button: 'Start task' });
      await runProductive(block);
    }
  }

  // ---------------------------------------------------------- scoring ---
  function assessAll() {
    for (const section of ['writing', 'speaking']) {
      if (!detail.sections.includes(section)) continue;
      productiveBlocks(test, section).forEach(({ task, item, ref }) => {
        if (task === 'writing_sentence') return;
        const response = detail.responses[ref];
        if (section === 'speaking') {
          audio[ref] = (response || []).map((r) => r?.url || null);
          detail.responses[ref] = (response || []).map((r) => r && { transcript: r.transcript || '', alts: r.alts, timing: r.timing, confidence: r.confidence, duration: r.duration, asr: r.asr, noService: r.noService });
        }
        const a = TASKS[task].engine.assess(item, detail.responses[ref] || (section === 'writing' ? '' : []));
        detail.assess[ref] = task === 'speaking_repeat'
          ? { overall: a.overall, items: a.items.map((r) => ({ score: r.score, lost: r.lost })), method: 'local' }
          : task === 'speaking_interview'
            ? { overall: a.overall ?? 0, items: a.items.map((r) => ({ overall: r.overall, criteria: r.criteria, metrics: r.metrics, notes: r.notes, lost: r.lost, method: 'local' })), method: 'local' }
            : { overall: a.overall, criteria: a.criteria, notes: a.notes, method: 'local' };
      });
    }
  }

  async function run() {
    await intro();
    for (const section of sections) {
      if (aborted) return;
      if (section === 'reading' || section === 'listening') await runAdaptive(section);
      else await runLinear(section);
    }
    if (aborted) return;
    timerEl.hidden = true;
    foot.hidden = true;
    where.textContent = test.title;
    mount(stage, html`<div class="exam-card"><h2>Scoring your test…</h2></div>`);
    assessAll();
    if (!resumed) detail.finishedAt = Date.now(); // the report shows minutes only for one sitting
    const result = scoreTest(test, detail);
    const partial = detail.sections.length < sections.length; // Speaking skipped: no microphone
    const attempt = addAttempt({
      kind: 'test',
      task: null,
      section: partial ? 'partial' : full ? 'all' : sections[0],
      setId: test.id,
      plan: detail.plan, // the item of the study plan it was opened from, kept through Exit and a reload
      title: partial ? `${test.title} (without Speaking)` : full ? test.title : `${test.title} — ${SECTIONS[sections[0]].name}`,
      score: { band: testSummaryBand(result), sections: result.bands },
      detail,
    }, ['reading', 'listening'].reduce((n, s) => ({ correct: n.correct + (result.sections[s]?.correct || 0), total: n.total + (result.sections[s]?.total || 0) }), { correct: 0, total: 0 }));
    sessionAudio.set(attempt.id, audio);
    forget();
    window.removeEventListener('beforeunload', warnLeave);
    location.hash = `#/report/${attempt.id}`;
  }

  run();
  return teardown;
}

