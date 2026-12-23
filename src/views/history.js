import { html, mount, $, on, fmtDateTime, confirmDialog } from '../core/ui.js';
import { attempts, deleteAttempt } from '../core/store.js';
import { fmtBand, attemptBand } from '../core/scoring.js';
import { TASKS, SECTIONS } from '../tasks/index.js';

function trendSvg(points) {
  if (points.length < 2) return '';
  const w = 640, h = 140, pad = 24;
  const xs = (i) => pad + (i * (w - pad * 2)) / (points.length - 1);
  const ys = (b) => h - pad - ((b - 1) / 5) * (h - pad * 2);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(p.band).toFixed(1)}`).join(' ');
  return html`
    <svg class="trend" viewBox="0 0 ${w} ${h}" role="img" aria-label="Band trend across tests">
      ${[1, 2, 3, 4, 5, 6].map((b) => html`<line x1="${pad}" x2="${w - pad}" y1="${ys(b)}" y2="${ys(b)}" class="grid"/><text x="4" y="${ys(b) + 4}" class="axis">${b}</text>`)}
      <path d="${d}" class="line"/>
      ${points.map((p, i) => html`<circle cx="${xs(i)}" cy="${ys(p.band)}" r="4" class="dot"><title>${p.label}: ${p.band}</title></circle>`)}
    </svg>`;
}

export default function history(outlet) {
  let filter = 'all';

  function draw() {
    const list = attempts().filter((a) => filter === 'all' || (filter === 'tests' ? a.kind === 'test' : a.section === filter));
    const testPoints = attempts({ kind: 'test' }).filter((a) => a.score?.band != null).reverse().map((a) => ({ band: a.score.band, label: a.title }));
    mount(outlet, html`
      <section class="page">
        <header class="page-head"><h1>History</h1>${list.length ? html`<p class="muted">Open a task to see your answers and mistakes.</p>` : ''}</header>
        ${testPoints.length >= 2 ? html`<section class="card"><h2>Test band trend</h2>${trendSvg(testPoints)}</section>` : ''}
        <div class="tabs" role="tablist">
          ${[['all', 'All'], ['tests', 'Tests'], ...Object.entries(SECTIONS).map(([k, v]) => [k, v.name])].map(([k, l]) => html`<button class="tab js-filter" type="button" data-f="${k}" aria-selected="${k === filter}">${l}</button>`)}
        </div>
        ${list.length ? html`
          <div class="table-wrap"><table class="table">
            <thead><tr><th>When</th><th>Task</th><th>Set</th><th>Score</th><th>Band est.</th><th></th></tr></thead>
            <tbody>${list.map((a) => {
              const b = attemptBand(a);
              const score = a.score?.total ? `${a.score.correct}/${a.score.total}` : a.score?.rubric != null ? `${a.score.rubric}/5` : '';
              return html`<tr>
                <td class="small">${fmtDateTime(a.ts)}</td>
                <td>${a.kind === 'test' ? html`<a href="#/report/${a.id}">${a.title}</a>` : html`<a href="#/report/${a.id}">${TASKS[a.task]?.name || a.task}</a>`}</td>
                <td class="small muted">${a.kind === 'task' ? a.title : ''}</td>
                <td>${score}${a.detail?.result?.method === 'ai' || a.detail?.items?.some?.((x) => x.method === 'ai') ? html` <span class="tag tag-quiet">AI</span>` : ''}</td>
                <td><strong>${b != null ? fmtBand(b) : ''}</strong></td>
                <td><button class="link-btn js-del" type="button" data-id="${a.id}" aria-label="Delete attempt">Delete</button></td>
              </tr>`;
            })}</tbody>
          </table></div>` : html`<p>Finished tasks and tests appear here.</p><p><a class="btn btn-primary" href="#/practice">Start a task</a></p>`}
      </section>`);
  }

  on(outlet, 'click', '.js-filter', (e, b) => { filter = b.dataset.f; draw(); });
  on(outlet, 'click', '.js-del', async (e, b) => {
    if (await confirmDialog('Delete this attempt?', { okLabel: 'Delete', danger: true })) { deleteAttempt(b.dataset.id); draw(); }
  });
  draw();
}
