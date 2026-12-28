// Writing tasks: Build a Sentence, Write an Email, Academic Discussion.

import { html, raw, mount, $, wordCount } from '../core/ui.js';
import { Countdown, timerPill, etsClock, hideTimeButton } from '../core/timer.js';
import { scoreEmail, scoreDiscussion } from '../analyzers/writing.js';
import { seededOrder, rubricResult, face as person } from './common.js';
import { REGISTER, STRUCTURES, UPGRADES, LIMIT_NOTE } from '../data/writing-help.js';
import { track } from '../core/track.js';

export const TIME = { sentence: 350, email: 420, discussion: 600 };

// ------------------------------------------------------ Build a Sentence --

function tileList(q) {
  return [...q.tiles, ...(q.distractor ? [q.distractor] : [])];
}

// ETS shows every tile in lower case (only "I" and names keep a capital), so the
// sentence-initial tile must not give itself away.
const startsSentence = (q) => !q.prefix || /[.?!]$/.test(q.prefix.trim());
function face(q, t) {
  const list = tileList(q);
  return t === 0 && startsSentence(q) && !/^I(\b|['’])/.test(list[0]) ? list[0][0].toLowerCase() + list[0].slice(1) : list[t];
}

export function isCorrect(q, order) {
  const list = tileList(q);
  const built = (order || []).map((i) => list[i]).join(' ').toLowerCase();
  const answers = [q.tiles, ...(q.alt || [])].map((t) => t.join(' ').toLowerCase());
  return answers.includes(built);
}

// `given` holds ETS-style fixed words inside the sentence: { slotIndex: 'tell me' } is shown before that slot.
export function sentenceText(q, order) {
  const list = tileList(q);
  const mid = (order || []).flatMap((i, k) => [q.given?.[k], list[i]]);
  const out = [q.prefix, ...mid, q.suffix].filter(Boolean).join(' ').replace(/\s+([.?!,])/g, '$1');
  return out.charAt(0).toUpperCase() + out.slice(1);
}

export const sentence = {
  render(root, item, ctx) {
    const qs = item.items;
    const orders = qs.map(() => []);
    let idx = 0;
    let timer = null;

    mount(root, html`
      <div class="bas">
        <div class="task-bar">
          <span class="eyebrow"><b>Writing</b> | Build a Sentence · <span class="bas-count"></span></span>
          <span class="bar-tools"><span class="timer-pill js-timer" role="timer" aria-label="Time left">${etsClock(TIME.sentence)}</span>${raw(hideTimeButton)}</span>
        </div>
        <div class="bas-stage"></div>
        <div class="row between">
          <button class="btn btn-ghost js-prev" type="button">Back</button>
          <div class="row gap-s">
            <button class="btn btn-ghost js-reset" type="button">Reset</button>
            <button class="btn btn-primary js-next" type="button">Next</button>
          </div>
        </div>
      </div>`);

    const stage = $('.bas-stage', root);
    const timerEl = ctx.timerEl || $('.js-timer', root);

    function view() {
      const q = qs[idx];
      const list = tileList(q);
      const order = orders[idx];
      const bank = seededOrder(list.length, `${ctx.seed}:${item.id}:${idx}`);
      mount(stage, html`
        <div class="dialog-line">
          ${person(q.context.speaker, { cls: 'a1', photo: ctx.mode === 'test' })}
          <div class="bubble"><strong>${q.context.speaker}</strong><p>${q.context.text}</p></div>
        </div>
        <div class="dialog-line">
          ${person(q.reply?.speaker || 'You', { cls: 'a2', nth: 1, photo: ctx.mode === 'test' })}
          <div class="bubble bubble-build"><strong>${q.reply?.speaker || 'You'}</strong>
            <p class="build-line">
              ${q.prefix ? html`<span class="given">${q.prefix}</span>` : ''}
              ${q.tiles.map((_, s) => {
                const tIdx = order[s];
                const given = q.given?.[s] ? html`<span class="given">${q.given[s]}</span>` : '';
                return tIdx == null
                  ? html`${given}<span class="slot" aria-label="Empty slot ${s + 1}"></span>`
                  : html`${given}<button type="button" class="slot filled" data-slot="${s}" aria-label="Remove ${face(q, tIdx)}">${face(q, tIdx)}</button>`;
              })}
              ${q.suffix ? html`<span class="given">${q.suffix}</span>` : ''}
            </p>
          </div>
        </div>
        <div class="tile-bank" role="group" aria-label="Word tiles">
          ${bank.map((t) => html`<button type="button" class="tile" data-tile="${t}" ${order.includes(t) ? 'disabled' : ''}>${face(q, t)}</button>`)}
        </div>`);
      const count = `Question ${idx + 1} of ${qs.length}`;
      $('.bas-count', root).textContent = count;
      ctx.setCount?.(count);
      $('.js-prev', root).disabled = idx === 0 || ctx.mode === 'test';
      $('.js-prev', root).hidden = ctx.mode === 'test';
      $('.js-next', root).textContent = idx + 1 < qs.length ? 'Next' : (ctx.mode === 'test' ? 'Finish task' : 'Check answers');
    }

    stage.addEventListener('click', (e) => {
      const tile = e.target.closest('.tile');
      const slot = e.target.closest('.slot.filled');
      const order = orders[idx];
      if (tile && !tile.disabled && order.length < qs[idx].tiles.length) {
        order.push(Number(tile.dataset.tile));
        view();
      } else if (slot) {
        order.splice(Number(slot.dataset.slot), 1);
        view();
      }
    });
    $('.js-reset', root).addEventListener('click', () => { orders[idx] = []; view(); });
    $('.js-prev', root).addEventListener('click', () => { if (idx > 0) { idx--; view(); } });
    $('.js-next', root).addEventListener('click', () => {
      if (idx + 1 < qs.length) { idx++; view(); }
      else finish();
    });

    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      timer?.stop();
      ctx.onDone?.(orders.map((o) => o.slice()));
    }

    timer = new Countdown(item.time || TIME.sentence, {
      onTick: (left, total) => timerPill(timerEl, left, total),
      onEnd: () => { if (ctx.mode === 'test') finish(); else timerEl.dataset.state = 'over'; },
    }).start();
    view();

    return {
      collect: () => orders.map((o) => o.slice()),
      destroy: () => timer?.stop(),
      elapsed: () => timer?.elapsed(),
    };
  },
  grade(item, response) {
    let correct = 0;
    const details = item.items.map((q, i) => {
      const ok = isCorrect(q, response?.[i]);
      if (ok) correct++;
      return { ok };
    });
    return { correct, total: item.items.length, details };
  },
  review(item, response) {
    return html`<ol class="bas-review">${item.items.map((q, i) => {
      const ok = isCorrect(q, response?.[i]);
      return html`<li class="${ok ? 'is-ok' : 'is-bad'}">
        <p class="small muted">${q.context.speaker}: “${q.context.text}”</p>
        <p><span class="mark">${ok ? '✓' : '✗'}</span> ${response?.[i]?.length ? sentenceText(q, response[i]) : html`<em>not answered</em>`}</p>
        ${ok ? '' : html`<p class="answer-line">Answer: <strong>${sentenceText(q, q.tiles.map((_, k) => k))}</strong></p>`}
        ${q.note ? html`<p class="explain">${q.note}</p>` : ''}
      </li>`;
    })}</ol>`;
  },
  count: (item) => item.items.length,
};

// ------------------------------------------------- Free-response writing --

// The ETS editor: Cut / Paste / Undo / Redo and a word count that can be hidden.
// Paste only inserts what was cut inside the editor, as on the test.
function composer(ctx, { minWords }) {
  return html`
    <div class="composer">
      <div class="ets-toolbar" role="toolbar" aria-label="Editing tools">
        <button type="button" class="ets-tool" data-cmd="cut">Cut</button>
        <button type="button" class="ets-tool" data-cmd="paste" disabled>Paste</button>
        <button type="button" class="ets-tool" data-cmd="undo">Undo</button>
        <button type="button" class="ets-tool" data-cmd="redo">Redo</button>
        <button type="button" class="ets-link js-hide-wc" aria-pressed="false">Hide Word Count</button>
        <span class="js-wc ets-wc">0</span>
      </div>
      <textarea class="js-text" rows="14" spellcheck="false" autocorrect="off" autocapitalize="sentences" aria-label="Your response"></textarea>
      <p class="composer-foot muted small">Spell-check is off, as on the real test. Aim for ${minWords}+ words.</p>
    </div>`;
}

function wireToolbar(root, ta, update) {
  let clip = '';
  const bar = $('.ets-toolbar', root);
  const paste = $('[data-cmd="paste"]', bar);
  bar.addEventListener('mousedown', (e) => e.preventDefault()); // keep the selection in the textarea
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || ta.readOnly) return;
    if (b.classList.contains('js-hide-wc')) {
      const off = $('.js-wc', bar).classList.toggle('is-hidden');
      b.textContent = off ? 'Show Word Count' : 'Hide Word Count';
      b.setAttribute('aria-pressed', String(off));
      return;
    }
    ta.focus();
    if (b.dataset.cmd === 'cut') {
      const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
      if (!sel) return;
      clip = sel;
      document.execCommand('delete'); // goes through the browser's undo stack
      paste.disabled = false;
    } else if (b.dataset.cmd === 'paste') {
      if (clip) document.execCommand('insertText', false, clip);
    } else {
      document.execCommand(b.dataset.cmd);
    }
    update();
  });
}

// Practice only: who reads the email decides the words. Can be skipped: nothing waits for the answer.
const readerAsk = html`
  <div class="reader">
    <p class="reader-q"><strong>Who is reading this?</strong>
      <button class="btn btn-ghost btn-sm" data-reg="formal" type="button">Formal</button>
      <button class="btn btn-ghost btn-sm" data-reg="informal" type="button">Informal</button></p>
    <div class="reader-a" role="status"></div>
  </div>`;

function readerAnswer(root, item, said) {
  const right = item.register === 'informal' ? 'informal' : 'formal';
  const help = REGISTER[right];
  track('reader_answered', { ok: said === right });
  root.querySelectorAll('[data-reg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.reg === said)));
  mount($('.reader-a', root), html`
    <p class="${said === right ? 'is-right' : 'is-wrong'}"><strong>${said === right ? 'Right' : 'Not quite'}: this email is ${right}.</strong> You write to ${item.to}. ${right === 'formal' ? 'Formal' : 'Informal'} is for: ${help.who.charAt(0).toLowerCase() + help.who.slice(1)}.</p>
    <details open><summary>Phrases for this reader</summary>
      <p class="small">${help.how}.</p>
      <dl class="phrases">${help.rows.map(([job, words]) => html`<div><dt>${job}</dt><dd>${words}</dd></div>`)}</dl>
    </details>`);
}

const patterns = html`
  <details class="patterns"><summary>Sentence patterns</summary>
    <p class="small">${LIMIT_NOTE}</p>
    <ul>${STRUCTURES.map(([job, frame, example, note]) => html`<li><strong>${job}:</strong> ${frame}<br><em>${example}</em><br><span class="small muted">${note}</span></li>`)}</ul>
    <p><strong>Say exactly what is wrong</strong></p>
    <ul>${UPGRADES.map(([weak, better, why]) => html`<li><span class="muted">${weak}</span><br><em>${better}</em><br><span class="small muted">${why}</span></li>`)}</ul>
  </details>`;

function freeTask({ kind, time, template, left, right, assess, minWords }) {
  return {
    render(root, item, ctx) {
      mount(root, html`
        <div class="free free-${kind}">
          <div class="task-bar">
            <span class="eyebrow"><b>Writing</b> | ${kind === 'email' ? 'Write an Email' : 'Write for an Academic Discussion'}</span>
            <span class="bar-tools"><span class="timer-pill js-timer" role="timer" aria-label="Time left">${etsClock(time)}</span>${raw(hideTimeButton)}</span>
          </div>
          <div class="split">
            <div class="split-left">${left(item, ctx.mode === 'test')}</div>
            <div class="split-right">
              ${ctx.mode === 'practice' && kind === 'email' ? readerAsk : ''}
              ${right(item, ctx.mode === 'test')}
              ${composer(ctx, { minWords })}
              ${ctx.mode === 'practice' ? patterns : ''}
              ${ctx.mode === 'practice' ? html`<div class="row end gap-s"><button class="btn btn-primary js-submit" type="button">Submit for feedback</button></div>` : ''}
            </div>
          </div>
        </div>`);
      const ta = $('.js-text', root);
      const wc = $('.js-wc', root);
      const timerEl = ctx.timerEl || $('.js-timer', root); // in a test the clock is in the top bar, always on the screen
      if (ctx.draft) ta.value = ctx.draft;
      const update = () => {
        const n = wordCount(ta.value);
        wc.textContent = n;
        wc.dataset.state = n >= minWords ? 'ok' : 'low';
      };
      ta.addEventListener('input', update);
      $('.reader', root)?.addEventListener('click', (e) => { const b = e.target.closest('[data-reg]'); if (b) readerAnswer(root, item, b.dataset.reg); });
      wireToolbar(root, ta, update);
      update();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        timer.stop();
        ctx.onDone?.(ta.value);
      };
      const timer = new Countdown(time, {
        onTick: (left, total) => timerPill(timerEl, left, total),
        onEnd: () => {
          if (ctx.mode === 'test') { ta.readOnly = true; finish(); }
          else { timerEl.dataset.state = 'over'; timerEl.textContent = 'Time'; }
        },
      }).start();
      $('.js-submit', root)?.addEventListener('click', () => {
        if (!ta.value.trim()) { ta.focus(); return; }
        ta.readOnly = true;
        finish();
      });
      // Two columns only: on a phone the focus scrolled past the assignment, straight to an empty box.
      if (matchMedia('(min-width: 901px)').matches) setTimeout(() => ta.focus({ preventScroll: true }), 50);
      return {
        collect: () => ta.value,
        destroy: () => timer.stop(),
        elapsed: () => timer.elapsed(),
        overtime: () => timer.finished && !done,
      };
    },
    assess,
    review(item, response, result) {
      return html`
        <div class="split split-review">
          <div class="split-left">${template(item)}
            <details class="model"><summary>Model response (score 5)</summary>
              <div class="prose">${String(item.model?.text || '').split('\n').map((p) => html`<p>${p}</p>`)}</div>
              ${item.model?.notes ? html`<p class="explain">${item.model.notes}</p>` : ''}
            </details>
          </div>
          <div class="split-right">
            <div class="your-response"><p class="eyebrow">Your response · ${wordCount(response)} words</p><div class="prose">${String(response || '').split('\n').map((p) => html`<p>${p}</p>`)}</div></div>
            ${rubricResult(`writing_${kind}`, result)}
          </div>
        </div>`;
    },
  };
}

export function emailPrompt(item) {
  return html`
    <article class="prompt-card">
      <p>${item.scenario}</p>
      <p>Write an email to ${item.to}. In your email, do the following:</p>
      <ul class="goals">${item.goals.map((g) => html`<li>${g.text}</li>`)}</ul>
      <p>Write as much as you can and in complete sentences.</p>
    </article>`;
}

const emailHead = (item) => html`
  <div class="email-head">
    <p class="your-label">Your Response:</p>
    <div><span>To:</span> ${item.to}</div>
    <div><span>Subject:</span> ${item.subject || ''}</div>
  </div>`;

const post = (p, i, photo, cls = '') => html`
  <div class="post ${cls}">
    ${person(p.name, { cls: `a${i}`, nth: i, photo })}
    <div><strong>${p.name}</strong><p>${p.text}</p></div>
  </div>`;

// On the test the professor sits on the left, the two students above the editor on the right.
function discussionLeft(item, photo) {
  return html`
    <article class="prompt-card discussion">
      <p class="instruction">Your professor is teaching a class on ${item.course}. Write a post responding to the professor’s question.</p>
      <p>In your response, you should do the following:</p>
      <ul class="goals"><li>Express and support your opinion.</li><li>Make a contribution to the discussion in your own words.</li></ul>
      <p>An effective response will contain at least 100 words.</p>
      ${post(item.professor, 3, photo, 'post-prof')}
    </article>`;
}
const discussionRight = (item, photo) => html`<div class="discussion-students">${item.students.map((s, i) => post(s, i + 1, photo))}</div>`;

export function discussionPrompt(item) {
  return html`
    <article class="prompt-card discussion">
      <p class="instruction">Your professor is teaching a class on ${item.course}. Write a post responding to the professor’s question. You have 10 minutes.</p>
      <p class="muted small">In your response, express and support your opinion and make a contribution to the discussion. An effective response will contain at least 100 words.</p>
      <div class="post post-prof">
        ${person(item.professor.name, { cls: 'a3' })}
        <div><strong>${item.professor.name}</strong><p>${item.professor.text}</p></div>
      </div>
      ${item.students.map((s, i) => html`
        <div class="post">
          ${person(s.name, { cls: `a${i + 1}`, nth: i + 1 })}
          <div><strong>${s.name}</strong><p>${s.text}</p></div>
        </div>`)}
    </article>`;
}

export const email = freeTask({
  kind: 'email',
  time: TIME.email,
  template: emailPrompt,
  left: emailPrompt,
  right: emailHead,
  assess: scoreEmail,
  minWords: 120,
});

export const discussion = freeTask({
  kind: 'discussion',
  time: TIME.discussion,
  template: discussionPrompt,
  left: discussionLeft,
  right: discussionRight,
  assess: scoreDiscussion,
  minWords: 100,
});

