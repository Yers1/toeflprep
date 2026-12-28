import { html, mount, $, on, fmtDate, toast, examSwitch } from '../core/ui.js';
import { attempts, externalTests, addExternalTest, deleteExternalTest } from '../core/store.js';
import { SECTIONS } from '../tasks/index.js';
import { TESTS } from '../../content/index.js';
import { sectionMinutes } from '../core/testmodel.js';
import { testLocked, frosted } from '../core/access.js';
import { OFFICIAL_TESTS } from '../data/official.js';
import { summary } from './official.js';
import { resumeCards } from './estimates.js';
import { fmtBand, CEFR, roundHalf, BANDS } from '../core/scoring.js';

const SECS = ['reading', 'listening', 'writing', 'speaking'];

export default function tests(outlet, params, query = {}) {
  function draw() {
    const done = attempts({ kind: 'test' });
    const ext = externalTests();
    mount(outlet, html`
      <section class="page">
        <header class="page-head">
          <p class="eyebrow">Exam simulation</p>
          <h1>Practice tests</h1>
          ${examSwitch('ibt')}
          ${resumeCards()}
          <p class="lead">Full tests follow the January 2026 format: Reading and Listening in two adaptive modules, timed Writing and Speaking, and a report on the 1–6 scale. Same format as the real test. Our own questions, not from ETS.</p>
        </header>
        ${query.left ? html`<div class="card first-step">
          <p><strong>No time for a test now? Do one short task.</strong> Build a Sentence: 10 sentences, about 6 minutes.</p>
          <a class="btn btn-primary" href="#/practice/writing_sentence">Start the short task</a></div>` : ''}

        <h2 class="full-title">Full tests</h2>
        <div class="test-grid">
          ${TESTS.map((t, k) => {
            const mine = done.filter((a) => a.setId === t.id);
            const best = mine.filter((a) => a.section === 'all').map((a) => a.score?.band).filter((b) => b != null);
            if (testLocked(k)) return html`<article class="test-card"><div class="test-card-head"><h2>${t.title}</h2><span class="chip">Pro</span></div>${frosted(t.title, `#/test/${t.id}`, html`<p class="muted">${t.description}</p>
              <ul class="test-sections">${SECS.map((s) => html`<li><span class="sec-dot sec-${s}"></span>${SECTIONS[s].name} <span class="muted small">${sectionMinutes(t, s)} min</span></li>`)}</ul><span class="btn btn-primary">Start full test</span>`)}</article>`;
            return html`
              <article class="test-card">
                <div class="test-card-head">
                  <h2>${t.title}</h2>
                  ${best.length ? html`<span class="chip chip-good">Best ${fmtBand(Math.max(...best))}</span>` : html`<span class="chip">New</span>`}
                </div>
                <p class="muted">${t.description}</p>
                <ul class="test-sections">${SECS.map((s) => html`<li><span class="sec-dot sec-${s}"></span>${SECTIONS[s].name} <span class="muted small">${sectionMinutes(t, s)} min</span></li>`)}</ul>
                <div class="row gap-s wrap">
                  <a class="btn btn-primary" href="#/test/${t.id}">Start full test (~${SECS.reduce((n, s) => n + sectionMinutes(t, s), 0)} min)</a>
                  ${mine[0] ? html`<a class="btn btn-ghost" href="#/report/${mine[0].id}">Last report</a>` : ''}
                </div>
              </article>`;
          })}
        </div>

        <section class="section-block">
          <div class="section-title"><h2>Practice by section</h2><span class="muted small">One section on the exam clock, with its own band estimate</span></div>
          <div class="sec-grid">
            ${SECS.map((s) => html`
              <article class="sp-card">
                <h3><span class="sec-dot sec-${s}"></span>${SECTIONS[s].name}</h3>
                <p class="muted small">${sectionMinutes(TESTS[0], s)} min · ${SECTIONS[s].blurb}</p>
                <ul class="sec-tests">${TESTS.map((t, k) => {
                  const best = done.filter((a) => a.setId === t.id && a.section === s).map((a) => a.score?.band).filter((b) => b != null);
                  const name = `${SECTIONS[s].name} Test ${k + 1}`;
                  if (testLocked(k)) return html`<li class="is-frosted">${frosted(name, `#/test/${t.id}?section=${s}`, html`<span>${name}</span><span class="small">new</span>`)}</li>`;
                  return html`<li><a href="#/test/${t.id}?section=${s}">${name}</a>${best.length ? html`<span class="chip chip-good">${fmtBand(Math.max(...best))}</span>` : html`<span class="muted small">new</span>`}</li>`;
                })}</ul>
              </article>`)}
          </div>
        </section>

        <section class="section-block">
          <div class="section-title"><h2>Official ETS tests: free, on ets.org</h2><span class="muted small">The PDF and audio open on ets.org. Check your answers here.</span></div>
          <ul class="card ets-list">${OFFICIAL_TESTS.map((t) => html`<li><a href="#/official/${t.id}">${t.name}</a><span class="muted small">${summary(t.id)}</span></li>`)}</ul>
        </section>

        ${done.length ? html`
          <section class="section-block">
            <h2>Your test attempts</h2>
            <div class="table-wrap"><table class="table">
              <thead><tr><th>Date</th><th>Test</th>${SECS.map((s) => html`<th>${SECTIONS[s].name.slice(0, 1)}</th>`)}<th>Band</th></tr></thead>
              <tbody>${done.map((a) => html`<tr>
                <td>${fmtDate(a.ts)}</td><td><a href="#/report/${a.id}">${a.title}</a></td>
                ${SECS.map((s) => html`<td>${fmtBand(a.score?.sections?.[s])}</td>`)}
                <td><strong>${fmtBand(a.score?.band)}</strong></td></tr>`)}</tbody>
            </table></div>
          </section>` : ''}

        <section class="section-block">
          <h2>Tests taken elsewhere</h2>
          <p class="muted">Log a score from an official ETS practice test or any other source so the dashboard tracks it alongside your practice here.</p>
          <form class="ext-form" autocomplete="off">
            <label class="field"><span>Source</span><input type="text" name="source" required placeholder="e.g. ETS free practice test" maxlength="80"></label>
            <label class="field"><span>Date</span><input name="date" type="date" required></label>
            ${SECS.map((s) => html`<label class="field field-s"><span>${SECTIONS[s].name}</span>
              <select name="${s}"><option value="">—</option>${BANDS.map((b) => html`<option value="${b}">${b.toFixed(1)}</option>`)}</select></label>`)}
            <button class="btn btn-primary" type="submit">Add</button>
          </form>
          ${ext.length ? html`
            <div class="table-wrap"><table class="table">
              <thead><tr><th>Date</th><th>Source</th>${SECS.map((s) => html`<th>${SECTIONS[s].name.slice(0, 1)}</th>`)}<th>Overall</th><th></th></tr></thead>
              <tbody>${ext.map((x) => html`<tr>
                <td>${x.date}</td><td>${x.source}</td>
                ${SECS.map((s) => html`<td>${fmtBand(x.bands?.[s])}</td>`)}
                <td><strong>${fmtBand(x.overall)}</strong> ${x.overall ? html`<span class="muted small">${CEFR[x.overall]}</span>` : ''}</td>
                <td><button class="link-btn js-del" data-id="${x.id}" type="button">Remove</button></td></tr>`)}</tbody>
            </table></div>` : ''}
        </section>
      </section>`);

    $('.ext-form', outlet).addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const bands = {};
      SECS.forEach((s) => { if (f.get(s)) bands[s] = Number(f.get(s)); });
      const vals = Object.values(bands);
      addExternalTest({
        source: String(f.get('source')).trim(),
        date: f.get('date'),
        bands,
        overall: vals.length === 4 ? roundHalf(vals.reduce((a, b) => a + b, 0) / 4) : null,
      });
      toast('Test added');
      draw();
    });
  }

  on(outlet, 'click', '.js-del', (e, btn) => { deleteExternalTest(btn.dataset.id); draw(); });
  draw();
}
