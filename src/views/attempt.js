// A finished task opened again from History: the learner's answers, the right ones and the saved check.
// Reads only: no new attempt, no task_completed, no AI request.

import { html, mount, fmtDateTime } from '../core/ui.js';
import { setLocked } from '../core/access.js';
import { TASKS } from '../tasks/index.js';
import { rubricResult, estimateNote } from '../tasks/common.js';
import { changes } from '../shared/prompt.js';
import { BANK } from '../../content/index.js';
import { retired, REWRITTEN } from '../../content/retired.js';
import { focusSets } from './practice-task.js';

// What can be shown of a saved attempt. Old attempts lack fields, and a set may have left the bank since.
export function savedAttempt(a) {
  const meta = a?.kind === 'task' && TASKS[a.task];
  if (!meta) return null;
  const { engine } = meta;
  const d = a.detail || {};
  const drill = a.task === 'reading_academic' && String(a.setId).startsWith('inf-');
  const sets = drill ? focusSets() : BANK[a.task] || [];
  const index = sets.findIndex((s) => s.id === a.setId);
  const item = (a.ts < REWRITTEN && retired(a.task, a.setId)) || sets[index] || retired(a.task, a.setId);
  const again = sets[index] ? `#/practice/${a.task}?${drill ? 'focus=inference&' : ''}set=${encodeURIComponent(a.setId)}` : '';
  const out = { meta, item, index, again, response: null, result: null };

  if (meta.kind === 'objective') {
    if (!item || !Array.isArray(d.response)) return out;
    const result = engine.grade(item, d.response);
    return { ...out, response: d.response, result, changed: result.correct !== a.score?.correct || result.total !== a.score?.total };
  }
  if (meta.section === 'writing') {
    const result = d.result && { ...d.result, corrections: (d.result.corrections || []).filter(changes) };
    return { ...out, response: d.response || null, result: result || null };
  }
  // Speaking: words and scores are kept, recordings are not.
  if (!d.transcripts?.some?.(Boolean)) return out;
  const response = d.transcripts.map((transcript, i) => ({ transcript, alts: d.alts?.[i] }));
  if (!item) return { ...out, response };
  const result = engine.assess(item, response);
  const saved = d.items || d.scores || [];
  result.items = result.items.map((r, i) => (a.task === 'speaking_repeat'
    ? { ...r, score: saved[i] === undefined ? r.score : saved[i] }
    // Pace and pauses need the length of the answer, which is not kept: only what was saved then, nothing worked out again.
    : { ...r, notes: [], ...saved[i], metrics: { words: r.metrics.words, connectors: r.metrics.connectors, ...saved[i]?.metrics } }));
  if (a.score?.rubric !== undefined) result.overall = a.score.rubric;
  return { ...out, response, result };
}

export default function attemptView(outlet, a) {
  const s = savedAttempt(a);
  if (!s) {
    mount(outlet, html`<section class="page"><h1>This task cannot be shown</h1><p><a href="#/history">History</a></p></section>`);
    return;
  }
  const { meta, item, response, result } = s;
  const locked = setLocked(s.index);
  const objective = meta.kind === 'objective';
  const speaking = meta.section === 'speaking';
  const share = objective && a.score?.total ? a.score.correct / a.score.total : 0;

  mount(outlet, html`
    <section class="page page-task">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/history">History</a> <span>/</span> ${meta.name}</nav>
      <header class="task-head">
        <div>
          <p class="eyebrow">${fmtDateTime(a.ts)}</p>
          <h1>${meta.name}</h1>
          <p class="small muted">${a.title}</p>
        </div>
        <div class="task-head-tools">
          ${!s.again ? '' : locked ? html`<a class="btn btn-ghost" href="#/pro">Try again with Pro</a>` : html`<a class="btn btn-primary" href="${s.again}">Try this set again</a>`}
        </div>
      </header>
      ${objective && a.score?.total ? html`<div class="result-banner ${share >= 0.8 ? 'good' : share >= 0.55 ? 'mid' : 'low'}">
        <strong>${a.score.correct} / ${a.score.total} correct</strong><span>${Math.round(share * 100)}%</span></div>` : ''}
      ${s.changed ? html`<p class="notice">This set was corrected after your attempt. The answers below follow the current version, so the score can differ.</p>` : ''}
      ${speaking && response ? html`<p class="notice">Voice recordings are not saved. Below are the words we heard and your scores.</p>` : ''}
      ${!item ? html`<p class="notice">This set is no longer on 6climb, so the questions cannot be shown.</p>` : ''}
      ${!response ? html`<p class="notice">${speaking ? 'No words were saved for this attempt.' : 'Your answers were not saved for this attempt.'}</p>`
        : item ? html`<div class="ets-frame"><div class="task-body">${meta.engine.review(item, response, result, { saved: true })}</div></div>`
          : speaking ? html`${a.score?.rubric != null ? html`<p><strong>Score: ${a.score.rubric} / 5</strong></p>` : ''}<ol>${response.map((r) => html`<li>${r.transcript || 'Not heard'}</li>`)}</ol>`
            : html`<div class="your-response"><p class="eyebrow">Your response</p><div class="prose">${response.split('\n').map((p) => html`<p>${p}</p>`)}</div></div>${rubricResult(a.task, result)}`}
      ${[result, ...(result?.items || [])].some((r) => r?.method === 'ai') ? estimateNote : ''}
    </section>`);
}
