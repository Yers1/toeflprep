// Your mistakes: the questions answered wrong on an earlier day, one text or sentence at a time, checked at once.
import { html, mount, $, toast } from '../core/ui.js';
import { mistakes, portion, saveTry } from '../core/again.js';
import { TASKS } from '../tasks/index.js';
import { mcqTemplate, collectMcq, gradeMcq, mcqReview } from '../tasks/common.js';
import { marked } from '../tasks/marked.js';
import { stopSpeaking } from '../core/audio.js';
import { track } from '../core/track.js';
import { settings } from '../core/store.js';

// ITP grammar: a sentence and four choices, no text around it.
const withMarks = (qs) => qs.map((q) => ({ ...q, q: q.sentence ? marked(q.sentence) : q.q }));
const sentence = {
  render(root, item) {
    mount(root, html`<p class="instruction">${item.hint}</p>${mcqTemplate(withMarks(item.questions), 'again', 'again')}`);
    return { collect: () => collectMcq(root, item.questions, 'again') };
  },
  grade: (item, given) => gradeMcq(item.questions, given),
  review: (item, given) => html`${mcqReview(withMarks(item.questions), given)}`,
};
const engineOf = (task) => (task === 'itp_sentence' ? sentence : TASKS[task].engine);

export default async function again(outlet) {
  const exam = settings().exam === 'itp' ? 'itp' : 'ibt';
  const { due, later } = await mistakes(exam);
  const blocks = portion(due);
  const total = blocks.reduce((n, b) => n + b.keys.length, 0);
  let at = 0, right = 0, ctl = null;
  const quiet = () => { ctl?.destroy?.(); ctl = null; stopSpeaking(); };
  const home = exam === 'itp' ? '#/itp' : '#/practice';

  if (!blocks.length) {
    mount(outlet, html`<section class="page narrow"><header class="page-head"><h1>Your mistakes</h1></header>
      <div class="card"><p><strong>Nothing to solve again today</strong></p>
        ${later ? html`<p>Come back tomorrow, questions waiting: ${later}</p>` : html`<p>Wrong answers from your tasks and tests come here the next day.</p>`}
        <p><a class="btn btn-primary" href="${home}">Practice</a></p></div></section>`);
    return undefined;
  }

  function draw() {
    quiet();
    const b = blocks[at];
    const engine = engineOf(b.task);
    const own = b.task === 'writing_sentence'; // it has its own button
    mount(outlet, html`<section class="page page-task page-practice">
      <header class="page-head"><h1>Your mistakes</h1><p class="muted">${at + 1} of ${blocks.length}</p></header>
      <div class="ets-frame"><div class="task-body" tabindex="-1"></div></div>
      <div class="task-actions"><div class="row end"><button class="btn btn-primary js-go" type="button" ${own ? 'hidden' : ''}>Check answers</button></div></div>
    </section>`);
    const body = $('.task-body', outlet);
    const go = $('.js-go', outlet);
    let given = null;
    const check = (answers) => {
      if (given) return;
      if (answers.some((v) => v == null || v.length === 0)) { toast('Answer the question first.'); return false; }
      given = answers;
      const g = engine.grade(b.item, given);
      right += g.correct;
      b.keys.forEach((k, i) => saveTry(k, g.details[i].ok));
      quiet();
      mount(body, html`${engine.review(b.item, given, g)}`);
      go.hidden = false;
      go.textContent = at + 1 < blocks.length ? 'Next' : 'Finish';
      window.scrollTo({ top: 0 });
      go.focus({ preventScroll: true });
      return true;
    };
    ctl = engine.render(body, b.item, {
      mode: 'practice', seed: `again${Date.now()}`,
      setCanAdvance: (ok) => { go.disabled = !ok; },
      onDone: (answers) => { if (!check(answers)) draw(); },
    });
    go.addEventListener('click', () => {
      if (!given) { check(ctl.collect()); return; }
      at += 1;
      if (at < blocks.length) draw(); else finish();
    });
    window.scrollTo({ top: 0 });
    body.focus({ preventScroll: true });
  }

  async function finish() {
    quiet();
    track('again_done', { exam, correct: right, total });
    const left = (await mistakes(exam)).due.reduce((n, b) => n + b.keys.length, 0);
    mount(outlet, html`<section class="page narrow"><header class="page-head"><h1>Your mistakes</h1></header>
      <div class="card"><p><strong>${right} of ${total} correct</strong></p>
        <p>${right === total ? 'All of them are off your list.' : 'The ones you solved are off your list. The others come back tomorrow.'}</p>
        ${left ? html`<p>Still on your list today: ${left}</p>` : ''}
        <div class="row gap-s wrap">${left ? html`<button class="btn btn-primary js-more" type="button">Keep going</button>` : ''}<a class="btn ${left ? 'btn-ghost' : 'btn-primary'}" href="${home}">Practice</a></div></div></section>`);
    $('.js-more', outlet)?.addEventListener('click', () => again(outlet).then((stop) => { more = stop; }));
  }

  let more = null;
  track('again_started', { exam, total });
  draw();
  return () => { quiet(); more?.(); };
}
