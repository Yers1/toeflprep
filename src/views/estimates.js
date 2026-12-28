// Current level per section, combining the latest test result (strongest
// evidence), logged external tests, and recent task practice.

import { attempts, externalTests, openRuns, plan, settings } from '../core/store.js';
import { attemptBand, roundHalf, overallBand, fmtBand, CEFR } from '../core/scoring.js';
import { html, dial, icon } from '../core/ui.js';
import { SECTIONS } from '../tasks/index.js';

const SECS = ['reading', 'listening', 'writing', 'speaking'];
const RECENT_DAYS = 45;

export function estimateSections() {
  const cutoff = Date.now() - RECENT_DAYS * 86400000;
  const tests = attempts({ kind: 'test' }).filter((a) => a.ts >= cutoff);
  const ext = externalTests().filter((x) => new Date(x.date).getTime() >= cutoff);
  const tasks = attempts({ kind: 'task' }).filter((a) => a.ts >= cutoff);
  const out = {};
  for (const s of SECS) {
    const fromTest = tests.find((a) => a.score?.sections?.[s] != null);
    const fromExt = ext.find((x) => x.bands?.[s] != null);
    const practice = tasks.filter((a) => a.section === s).slice(0, 8).map(attemptBand).filter((b) => b != null);
    const practiceAvg = practice.length ? practice.reduce((a, b) => a + b, 0) / practice.length : null;
    const parts = [];
    if (fromTest) parts.push([fromTest.score.sections[s], 2]);
    if (fromExt) parts.push([fromExt.bands[s], 2]);
    if (practiceAvg != null) parts.push([practiceAvg, practice.length >= 3 ? 1 : 0.5]);
    if (!parts.length) { out[s] = { band: null, sources: 0 }; continue; }
    const w = parts.reduce((a, [, x]) => a + x, 0);
    out[s] = {
      band: roundHalf(parts.reduce((a, [v, x]) => a + v * x, 0) / w),
      sources: parts.length,
      practiceCount: practice.length,
    };
  }
  return out;
}

// ---- dials shared by Home and the test report ----
export const PRACTICE_FOR = {
  reading: ['reading_ctw', 'reading_academic'],
  listening: ['listening_response', 'listening_academic'],
  writing: ['writing_email', 'writing_discussion'],
  speaking: ['speaking_interview', 'speaking_repeat'],
};
const ALL = ['reading', 'listening', 'writing', 'speaking'];
export const goalBand = () => Number(plan()?.input?.target || settings().targetBand || 5);
export const weakest = (bands) => ALL.filter((s) => bands[s] != null).sort((a, b) => bands[a] - bands[b])[0];

export const sectionDials = (bands, secs, href, empty) => html`<div class="dials">${secs.map((s) => html`
  <a class="card dial-card sec-${s}" href="${href(s)}" data-sec="${s}"><span class="dial-name">${icon(s)}${SECTIONS[s].name}</span>
    <span class="dial-box">${dial(bands[s])}<b class="${bands[s] == null ? 'is-empty' : ''}">${bands[s] == null ? empty : fmtBand(bands[s])}</b></span></a>`)}</div>`;

// The overall band needs all four sections; until then the dial says how many are scored. only: a test of one section.
export function mainDial(bands, foot, only) {
  const band = only ? bands[only] : overallBand(bands);
  const n = ALL.filter((s) => bands[s] != null).length;
  return html`<section class="card main-dial ${only ? `sec-${only}` : ''}">
    <div class="dial-box">${dial(band, goalBand())}<p><b class="${band == null ? 'is-count' : ''}">${band != null ? fmtBand(band) : only ? 'No score' : `${n} of 4`}</b>
      <span>${band != null ? `${only ? SECTIONS[only].name : 'overall'}, level ${CEFR[band]}` : only ? SECTIONS[only].name : 'sections scored'}</span><span class="sr-only">, your goal is ${goalBand().toFixed(1)}</span></p></div>
    <div class="dial-foot">${foot}</div>
  </section>`;
}

// A test left half-way, on Home and on Tests.
export const resumeCards = () => openRuns().map((r) => html`<section class="card plan-card itp-open"><p><strong>Finish your test</strong><span>${r.title}${r.only ? `, ${SECTIONS[r.only].name}` : ''}. The finished parts are saved for 7 days.</span></p><a class="btn btn-primary" href="${r.href}">Continue</a></section>`);
