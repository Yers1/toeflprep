// "My repeating errors": groups AI corrections by type and shows whether each
// type is falling, as errors per 100 words, this week vs. the week before.

import { html, mount, fmtDate, dirOf, listRow } from '../core/ui.js';
import { attempts } from '../core/store.js';
import { changes } from '../shared/prompt.js';

export const ERROR_LABELS = {
  article: 'Articles (a / an / the)',
  preposition: 'Prepositions',
  verb_form: 'Verb forms and tenses',
  agreement: 'Subject–verb agreement',
  missing_be: 'Missing “be”',
  word_order: 'Word order (questions, embedded questions)',
  comma_splice: 'Comma splices',
  word_choice: 'Word choice and calques',
  spelling: 'Spelling',
  punctuation: 'Punctuation',
  other: 'Other',
};

const DAY = 86400000;

// list: attempts; returns types sorted by count over 30 days.
export function errorStats(list, now = Date.now()) {
  const scored = list.filter((a) => a.detail?.result?.method === 'ai' && a.ts >= now - 30 * DAY);
  const words = (from, to) => scored.filter((a) => a.ts >= from && a.ts < to).reduce((s, a) => s + (a.detail.words || 0), 0);
  const wNow = words(now - 7 * DAY, now + 1);
  const wPrev = words(now - 14 * DAY, now - 7 * DAY);
  const byType = {};
  for (const a of scored) {
    for (const c of a.detail.result.corrections || []) {
      if (!changes(c)) continue; // checks saved before the filter in normalizeResult
      const t = ERROR_LABELS[c.type] ? c.type : 'other';
      const g = (byType[t] ||= { type: t, total: 0, now: 0, prev: 0, examples: [] });
      g.total += 1;
      if (a.ts >= now - 7 * DAY) g.now += 1;
      else if (a.ts >= now - 14 * DAY) g.prev += 1;
      if (g.examples.length < 2) g.examples.push({ ...c, ts: a.ts }); // newest first: attempts are stored newest first
    }
  }
  const per100 = (n, w) => (w ? Math.round((n / w) * 1000) / 10 : null);
  return {
    responses: scored.length,
    types: Object.values(byType)
      .map((g) => ({ ...g, rateNow: per100(g.now, wNow), ratePrev: per100(g.prev, wPrev) }))
      .sort((a, b) => b.total - a.total),
  };
}

export function trend(g) {
  if (g.rateNow == null || g.ratePrev == null) return '';
  return g.rateNow < g.ratePrev ? '↓ fewer' : g.rateNow > g.ratePrev ? '↑ more' : '→ same';
}

export default function errorsView(outlet) {
  const s = errorStats(attempts({ kind: 'task' }));
  mount(outlet, html`
    <section class="page narrow">
      <header class="page-head">
        <p class="eyebrow">Progress, not just a score</p>
        <h1>My repeating errors</h1>
        <p class="lead">Every AI-checked Email and Academic Discussion from the last 30 days, grouped by error type. The number to watch is errors per 100 words: it should fall week by week.</p>
      </header>
      <div class="card list">${listRow({ href: '#/again', ic: 'errors', title: 'Your mistakes', sub: 'Solve the questions you got wrong' })}</div>
      ${!s.responses ? html`<p class="notice">No AI-checked responses yet. Write an <a href="#/practice/writing_email">Email</a> or an <a href="#/practice/writing_discussion">Academic Discussion</a> and press “Get AI rater feedback”.</p>` : html`
        <p class="muted small">${s.responses} checked response${s.responses === 1 ? '' : 's'} in 30 days.</p>
        ${s.types.map((g) => html`
          <article class="card">
            <h2>${ERROR_LABELS[g.type]} <span class="muted small">${g.total} in 30 days</span></h2>
            <p>${g.rateNow != null ? html`This week: <strong>${g.rateNow}</strong> per 100 words` : 'No checked writing this week'}${g.ratePrev != null ? html` · last week: ${g.ratePrev} <strong>${trend(g)}</strong>` : ''}</p>
            <ul class="corrections">${g.examples.map((c) => html`<li><del>${c.original}</del> → <ins>${c.corrected}</ins>${c.why ? html` <span class="muted small">(<bdi dir="${dirOf(c.why)}">${c.why}</bdi>)</span>` : ''} <span class="muted small">${fmtDate(c.ts)}</span></li>`)}</ul>
          </article>`)}`}
    </section>`);
}
