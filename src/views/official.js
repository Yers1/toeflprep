// Official ETS paper tests: links to the PDF and audio, an answer sheet with a
// section timer, and checking against the key the learner pastes from the PDF.

import { html, mount, $, $$, on, pct, toast } from '../core/ui.js';
import { Countdown, timerPill } from '../core/timer.js';
import { officialState, officialSave } from '../core/store.js';
import { track } from '../core/track.js';
import { OFFICIAL_TESTS, OFFICIAL_MODULES } from '../data/official.js';
import { officialLocked, lockScreen } from '../core/access.js';
import { objectiveSectionBand, fmtBand, CEFR } from '../core/scoring.js';

// Reading: each ETS practice module is 10 + 2 + 3 + 5 items, 11:30 at exam
// pace (see readingBlockTime), so 23 min for both; Build a Sentence 5:50.
// Listening has no clock here: the audio sets the pace.
const TIMES = { Reading: 23 * 60, Writing: 350 };
const SECTIONS = ['Reading', 'Listening', 'Writing'];

export default function official(outlet, { id }) {
  if (!id) return list(outlet);
  const test = OFFICIAL_TESTS.find((t) => t.id === id);
  if (!test) {
    mount(outlet, html`<section class="page"><h1>Test not found</h1><p><a href="#/official">All ETS tests</a></p></section>`);
    return;
  }
  if (officialLocked(OFFICIAL_TESTS.indexOf(test))) {
    mount(outlet, lockScreen(test.name, '#/official'));
    return;
  }
  return sheet(outlet, test);
}

// Key pasted from the PDF: drop headings, page headers and question numbers,
// keep the answers in order. Build a Sentence answers are whole sentences.
export function parseKey(text, sentences) {
  const t = String(text || '')
    .replace(/TOEFL\s*iBT\S*|Teacher Resources|Practice Test\s*\d+|Question Number|Answer Key|Answer|(Reading|Listening|Writing) Section|Module\s*\d|[–—•�]/gi, ' ')
    .replace(/Question[\s,]+Number/gi, ' '); // the table heading, which a PDF viewer copies in pieces
  if (sentences) return t.replace(/([.?!])\s+/g, '$1\u0001').split('\u0001').map((s) => s.trim()).filter((s) => s.split(/\s+/).length > 2);
  return t.split(/\s+/).filter((x) => /[a-z]/i.test(x));
}

const norm = (s, sentences) => (sentences
  ? String(s).toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim()
  : String(s).toLowerCase().replace(/[^a-z]/g, ''));

function result(mod, saved = {}) {
  const key = parseKey(saved.key, mod.sentences);
  if (!key.length) return null;
  const answers = saved.answers || [];
  const marks = key.map((k, i) => !!answers[i] && norm(answers[i], mod.sentences) === norm(k, mod.sentences));
  return { key, marks, ok: marks.filter(Boolean).length, n: key.length };
}

// Section totals; the band is predicted only once every module of the section is checked.
// Paper tests have no routing, so the full 1–6 scale applies (same model as our mock tests).
function sectionScore(saved, sec) {
  const mods = OFFICIAL_MODULES.filter((m) => m.section === sec);
  const rs = mods.map((m) => result(m, saved[m.id])).filter(Boolean);
  if (!rs.length) return null;
  const ok = rs.reduce((a, r) => a + r.ok, 0);
  const n = rs.reduce((a, r) => a + r.n, 0);
  const complete = rs.length === mods.length && sec !== 'Writing';
  return { ok, n, band: complete ? objectiveSectionBand(sec.toLowerCase(), ok, n, undefined, true) : null };
}

function summary(testId) {
  const saved = officialState()[testId] || {};
  const parts = SECTIONS.map((sec) => {
    const s = sectionScore(saved, sec);
    return s ? `${sec} ${s.ok}/${s.n}${s.band ? ` ≈ ${fmtBand(s.band)}` : ''}` : '';
  }).filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Not started';
}

function list(outlet) {
  mount(outlet, html`
    <section class="page">
      <header class="page-head">
        <p class="eyebrow">Official · free · 2026 format</p>
        <h1>ETS practice tests</h1>
        <p class="lead">Seven official ETS tests in the January 2026 format: a PDF with the tasks, audio, and answer keys for Reading, Listening and Build a Sentence. Answer here, then paste the key from the PDF to see your mistakes.</p>
      </header>
      <div class="off-list">
        ${OFFICIAL_TESTS.map((t, k) => html`
          <a class="card off-card" href="#/official/${t.id}">
            <h3>${t.name}</h3>
            <p class="small muted">${officialLocked(k) ? '🔒 Pro' : summary(t.id)}</p>
          </a>`)}
      </div>
      <p class="small muted">The tests and keys belong to ETS, so this page only links to ets.org. Your answers and the keys you paste are saved with your progress.</p>
    </section>`);
}

function sheet(outlet, test) {
  const saved = () => officialState()[test.id] || {};
  const timers = {};

  mount(outlet, html`
    <section class="page">
      <header class="page-head">
        <p class="eyebrow"><a href="#/official">ETS practice tests</a></p>
        <h1>${test.name}</h1>
        <div class="row gap-s wrap">
          <a class="btn btn-primary" href="${test.pdf}" target="_blank" rel="noopener">Open the PDF ↗</a>
          <a class="btn btn-ghost" href="${test.audio}" target="_blank" rel="noopener">Download the audio (zip) ↗</a>
        </div>
      </header>
      <details class="card">
        <summary><strong>How to take it</strong></summary>
        <ol class="off-howto">
          <li>Open the PDF and unzip the audio. Do not look at the keys before you finish a section.</li>
          <li>Reading: press Start next to the timer and answer below. In Complete the Words, type only the missing letters, as in the key (for example, <em>ght</em>). For the other questions, type A, B, C or D.</li>
          <li>Listening: play the recordings in order, once each and without pauses. Answer right away.</li>
          <li>Build a Sentence: type the whole sentence.</li>
          <li>After a module, find its table in the PDF (for example, “Module 1 Answer Key”), copy it and paste it under “Check with the key”.</li>
          <li>Write the Email and the Academic Discussion from the PDF with a timer: 7 and 10 minutes.</li>
        </ol>
      </details>
      ${SECTIONS.map((sec) => html`
        <section class="section-block">
          <div class="section-title">
            <h2>${sec}</h2>
            ${TIMES[sec] ? html`<span class="row gap-s"><span class="timer-pill js-pill" data-sec="${sec}"></span><button class="btn btn-ghost btn-sm js-timer" type="button" data-sec="${sec}">Start</button></span>` : html`<span class="muted small">the audio sets the pace</span>`}
          </div>
          ${OFFICIAL_MODULES.filter((m) => m.section === sec).map((m) => html`
            <div class="card off-mod" data-mod="${m.id}">
              <h3>${m.name}</h3>
              <div class="off-grid ${m.sentences ? 'wide' : ''}">
                ${Array.from({ length: m.rows }, (_, i) => html`
                  <label class="off-row"><span>${i + 1}</span><input class="js-ans" data-i="${i}" value="${saved()[m.id]?.answers?.[i] || ''}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`)}
              </div>
              <details class="off-key" ${saved()[m.id]?.key ? 'open' : ''}>
                <summary>Check with the key</summary>
                <textarea class="js-key" rows="3" placeholder="Paste this module’s answer key table from the PDF">${saved()[m.id]?.key || ''}</textarea>
                <button class="btn btn-primary btn-sm js-check" type="button">Check</button>
              </details>
              <div class="js-res"></div>
            </div>`)}
          ${sec !== 'Writing' ? html`<div class="js-pred" data-sec="${sec}"></div>` : ''}
        </section>`)}
    </section>`);

  const root = $('.page', outlet); // listeners go on the page, which is replaced on navigation
  const modOf = (el) => OFFICIAL_MODULES.find((m) => m.id === el.closest('[data-mod]').dataset.mod);

  function paint(mod) {
    const box = $(`[data-mod="${mod.id}"]`, outlet);
    const r = result(mod, saved()[mod.id]);
    $$('.off-row', box).forEach((row, i) => {
      row.classList.toggle('ok', !!r && i < r.n && r.marks[i]);
      row.classList.toggle('bad', !!r && i < r.n && !r.marks[i]);
      row.classList.toggle('extra', !!r && i >= r.n);
      $('.off-fix', row)?.remove();
      if (r && i < r.n && !r.marks[i]) row.insertAdjacentHTML('beforeend', '<small class="off-fix"></small>');
      if (r && i < r.n && !r.marks[i]) $('.off-fix', row).textContent = r.key[i];
    });
    const p = r && pct(r.ok, r.n);
    mount($('.js-res', box), r ? html`<div class="result-banner ${p >= 85 ? 'good' : p >= 60 ? 'mid' : 'low'}"><strong>${r.ok} / ${r.n}</strong><span>${p}%</span></div>
      <p class="small muted">${r.n} answers found in the key. If the module has a different number of questions, check that you pasted the whole table.</p>` : '');
  }

  function predict(sec) {
    const box = $(`.js-pred[data-sec="${sec}"]`, outlet);
    if (!box) return;
    const s = sectionScore(saved(), sec);
    mount(box, s?.band
      ? html`<div class="card off-pred"><p class="eyebrow">${sec} estimate</p><p class="off-pred-num">${fmtBand(s.band)} <span>/ 6 · ${CEFR[s.band]}</span></p>
          <p class="small muted">${s.ok} of ${s.n} correct. This is our estimate, not an ETS score. We turn your share of correct answers into a 0–30 score ourselves, then use the ETS table that matches 0–30 to the 1–6 scale. The real test is adaptive, so your result there may differ.</p></div>`
      : html`<p class="small muted">Your ${sec} estimate appears after you check both modules.</p>`);
  }

  OFFICIAL_MODULES.forEach(paint);
  ['Reading', 'Listening'].forEach(predict);

  on(root, 'input', '.js-ans', (e) => {
    const mod = modOf(e.target);
    const answers = $$('.js-ans', e.target.closest('[data-mod]')).map((i) => i.value.trim());
    officialSave(test.id, mod.id, { answers });
  });
  on(root, 'click', '.js-check', (e) => {
    const mod = modOf(e.target);
    const key = $('.js-key', e.target.closest('[data-mod]')).value;
    if (!parseKey(key, mod.sentences).length) { toast('No answers found. Paste the Answer Key table from the PDF.', 'error'); return; }
    officialSave(test.id, mod.id, { key });
    const r = result(mod, saved()[mod.id]);
    track('official_check', { test: test.id, module: mod.id, answered: (saved()[mod.id].answers || []).filter(Boolean).length, correct: r.ok, total: r.n });
    paint(mod);
    predict(mod.section);
  });
  on(root, 'click', '.js-timer', (e) => {
    const sec = e.target.dataset.sec;
    const pill = $(`.js-pill[data-sec="${sec}"]`, outlet);
    const t = timers[sec] ||= new Countdown(TIMES[sec], {
      onTick: (left, total) => timerPill(pill, left, total),
      onEnd: () => { toast(`${sec}: time is up.`); e.target.disabled = true; },
    });
    if (t.running) { t.pause(); e.target.textContent = 'Continue'; } else { t.start(); e.target.textContent = 'Pause'; }
  });
  $$('.js-pill', outlet).forEach((p) => timerPill(p, TIMES[p.dataset.sec], TIMES[p.dataset.sec]));

  return () => Object.values(timers).forEach((t) => t.stop());
}
