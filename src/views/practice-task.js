// Single-task practice: pick a set, work through it, get feedback, save.

import { html, raw, mount, $, uid, toast, wordCount, confirmDialog, listRow } from '../core/ui.js';
import { etsClock, hideTimeButton } from '../core/timer.js';
import { addAttempt, attempts, updateAttempt, seenCount, aiQuota, FREE_AI_PER_WEEK } from '../core/store.js';
import { aiReady, evaluate, PRO_OFFER } from '../core/ai.js';
import { track } from '../core/track.js';
import { isPro, setLocked, lockScreen, realName } from '../core/access.js';
import { TASKS, SECTIONS } from '../tasks/index.js';
import { bindInterviewReview, heard } from '../tasks/speaking.js';
import { estimateNote } from '../tasks/common.js';
import { BANK } from '../../content/bank.js';
import { retired } from '../../content/retired.js';
import { RUBRICS } from '../data/rubrics.js';
import { shareButton, afterTask } from './after-task.js';
import { saveRow } from './save-result.js';
import { ERROR_LABELS } from './errors.js';
import { againNote } from '../core/again.js';

const AUTO_WORDS = 20; // a shorter text is a trial tap: it must not spend a free check

// Inference drill: the bank's academic passages with only the inference and
// "why does the author mention" questions (the student's weakest types).
const FOCUS_TYPES = ['inference', 'purpose'];
export function focusSets() {
  return BANK.reading_academic
    .map((s) => ({ ...s, id: `inf-${s.id}`, text: s.text.replace(/\s?\[[A-D]\]/g, ''), questions: s.questions.filter((q) => FOCUS_TYPES.includes(q.type)) }))
    .filter((s) => s.questions.length);
}

function pickSet(task, requested, sets) {
  if (requested) {
    const found = sets.find((s) => s.id === requested);
    if (found) return found;
  }
  // Least practiced first; random among those, so topics don't come in bank order.
  const min = Math.min(...sets.map((s) => seenCount(task, s.id)));
  const pool = sets.filter((s) => seenCount(task, s.id) === min);
  return pool[Math.floor(Math.random() * pool.length)];
}

function setTitle(task, item) {
  return item.title || item.topic || item.scene || item.course || TASKS[task].name;
}

const CHECK = '<svg class="set-ico" viewBox="0 0 16 16" role="img" aria-label="done"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LOCK = '<svg class="set-ico" viewBox="0 0 24 24" role="img" aria-label="Pro"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// Set picker: the free sets, then the Pro ones greyed with a lock and an Unlock link.
function setPicker(task, sets, item, base) {
  const row = (s, i) => html`<a class="set-row ${s.id === item?.id ? 'is-current' : ''} ${setLocked(i) ? 'is-locked' : ''}" href="${base}${encodeURIComponent(s.id)}"
    ${s.id === item?.id ? raw('aria-current="true"') : ''}><span class="set-n">${i + 1}</span><span class="set-name">${setTitle(task, s)}</span>${seenCount(task, s.id) ? raw(CHECK) : ''}${setLocked(i) ? raw(LOCK) : ''}</a>`;
  const idx = sets.map((_, i) => i);
  const free = idx.filter((i) => !setLocked(i));
  const pro = idx.filter((i) => setLocked(i));
  const cur = sets.indexOf(item);
  return html`
    <details class="set-pick">
      <summary><span>${cur < 0 ? '' : `${cur + 1}. `}${item ? setTitle(task, item) : 'Choose a set'}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>
      <div class="set-menu">
        <p class="set-group">${pro.length ? 'Free' : 'Sets'}</p>
        ${free.map((i) => row(sets[i], i))}
        ${pro.length ? html`<div class="set-group set-group-pro"><span>Pro · ${pro.length} more sets</span><a href="#/pro?task=${task}&from=unlock">Unlock</a></div>${pro.map((i) => row(sets[i], i))}` : ''}
      </div>
    </details>`;
}

export default function practiceTask(outlet, { task }, query) {
  const meta = TASKS[task];
  if (!meta) {
    mount(outlet, html`<section class="page"><h1>Unknown task</h1><p><a href="#/practice">All tasks</a></p></section>`);
    return;
  }
  const focus = task === 'reading_academic' && query.focus === 'inference';
  const sets = focus ? focusSets() : BANK[task] || [];
  // Free plan: the first sets of each task type; the rest open with Pro.
  const open = sets.filter((_, i) => !setLocked(i));
  const wanted = query.set ? sets.findIndex((s) => s.id === query.set) : -1;
  if (wanted >= 0 && setLocked(wanted)) {
    mount(outlet, lockScreen(`${meta.name}, set ${wanted + 1}`, `#/practice/${task}`, false, task));
    return;
  }
  // A text in progress survives a reload, a closed tab and a look at the criteria.
  const draftKey = `tp3:draft:${task}`;
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(draftKey)); } catch { /* storage blocked */ }
  // An email sent from the page /toefl-2026/email-checker: straight to the report. Read once, so a reload sends nothing.
  let check = null;
  if (task === 'writing_email') try {
    check = JSON.parse(localStorage.getItem('tp3:check'));
    localStorage.removeItem('tp3:check');
  } catch { /* storage blocked */ }
  // A link to a set that has left the bank opens a free one. Our videos link to the lunch email: its place takes the other complaint. A text already written for such a set still opens with its own task.
  const mine = wanted < 0 && draft?.text && draft.id;
  const item = (wanted < 0 && retired(task, check?.id || mine)) || pickSet(task, wanted < 0 ? mine || (query.set === 'em-ets-2-lunch' && 'em-x-bike-repair') : query.set, open);
  const sent = check && check.id === item?.id ? check.text : '';
  const base = `#/practice/${task}?${focus ? 'focus=inference&' : ''}set=`;
  let controller = null;
  let auto = false; // the AI check starts by itself: only after the learner was told so

  mount(outlet, html`
    <section class="page page-task page-practice">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/practice">Practice</a> <span>/</span> ${meta.name}</nav>
      <header class="task-head">
        <div>
          <p class="eyebrow">${meta.section} · ${meta.spec}</p>
          <h1>${focus ? 'Inference & purpose drill' : meta.name}</h1>
          ${task === 'reading_academic' ? html`<p class="small">${focus
            ? html`Only inference and “Why does the author mention…?” questions. <a href="#/practice/reading_academic">All question types</a>`
            : html`<a href="#/practice/reading_academic?focus=inference">Inference &amp; purpose drill</a> — only the question types you miss most.`}</p>` : ''}
        </div>
        <div class="task-head-tools">
          ${setPicker(task, sets, item, query.plan ? base.replace('?', `?plan=${encodeURIComponent(query.plan)}&`) : base)}
          ${RUBRICS[task] ? html`<a class="btn btn-ghost" href="#/criteria?task=${task}">Criteria</a>` : ''}
          <a class="btn btn-ghost" href="#/feedback?task=${task}&set=${encodeURIComponent(item?.id || '')}">Report a mistake</a>
        </div>
      </header>
      <div class="task-ai" aria-live="polite"></div>
      <div class="ets-frame">
        ${meta.kind === 'objective' && task !== 'writing_sentence' ? html`<div class="task-bar"><span class="eyebrow"><b>${SECTIONS[meta.section].name}</b> | ${meta.name}</span><span class="bar-tools"><span class="timer-pill js-timer js-clock" role="timer" aria-label="Time spent">00:00:00</span>${raw(hideTimeButton)}</span></div>` : ''}
        <div class="task-body"></div>
      </div>
      <div class="task-actions"></div>
      <div class="task-feedback" aria-live="polite"></div>
    </section>`);

  if (!item) {
    mount($('.task-body', outlet), html`<p class="notice">No practice sets for this task yet.</p>`);
    return;
  }

  const picker = $('.set-pick', outlet);
  const closePicker = (e) => {
    if (!picker.open) return;
    if (e.type === 'click' ? !picker.contains(e.target) || e.target.closest('.set-row') : e.key === 'Escape') {
      picker.open = false;
      if (e.key === 'Escape') $('summary', picker).focus();
    }
  };
  document.addEventListener('click', closePicker);
  document.addEventListener('keydown', closePicker);

  const body = $('.task-body', outlet);
  const actions = $('.task-actions', outlet);
  const feedback = $('.task-feedback', outlet);
  const top = $('.task-ai', outlet); // the AI check of a writing task: above the review, visible right after sending
  const seed = uid();
  const engine = meta.engine;
  // Reading and Listening practice has no official per-set limit, so show time spent.
  const started = Date.now();
  let clockHandle = null;
  const spent = () => {
    const s = Math.floor((Date.now() - started) / 1000);
    return etsClock(s);
  };

  const wordOfMouth = () => afterTask(feedback, { task, hash: base + encodeURIComponent(item.id), index: sets.indexOf(item) });
  // The very first task: the next step sits right under the score, not below the whole review.
  const firstStep = () => (attempts({ kind: 'task' }).length > 1 ? '' : html`<div class="card first-step">
    <p><strong>Next: write one email.</strong> AI explains your mistakes. Free, 7 minutes.</p>
    <a class="btn btn-primary" href="#/practice/writing_email?set=em-x-broken-tent">Write the email</a></div>`);
  // Counted when it is on screen, above the bottom menu. The wait skips the scroll to the score, which passes over it.
  function whenSeen(el, fn) {
    if ('IntersectionObserver' in window) setTimeout(() => new IntersectionObserver((seen, io) => {
      if (!seen.some((x) => x.isIntersecting)) return;
      io.disconnect();
      fn();
    }, { rootMargin: '0px 0px -90px' }).observe(el), 1500);
  }
  // After an AI check on the free plan: the main mistake, a free way to fix it, and Pro.
  function afterAi(corrections) {
    const list = corrections || [], count = {};
    list.forEach((c) => { const t = ERROR_LABELS[c.type] ? c.type : 'other'; count[t] = (count[t] || 0) + 1; });
    const [type, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] || [];
    const label = ERROR_LABELS[type] || '';
    const { left } = aiQuota();
    const written = task !== 'speaking_interview';
    return html`<section class="after-ai">
      <h2>What to do next</h2>
      ${n > 1 && type !== 'other' ? html`<p>Your most common mistake here: <strong>${label[0].toLowerCase() + label.slice(1)}</strong>, ${n} of ${list.length}.</p>` : ''}
      <div class="card list">
        ${listRow({ href: `${base}${encodeURIComponent(item.id)}&r=${Date.now()}`, ic: written ? 'writing' : 'speaking', cls: 'js-again', title: !written ? 'Try this interview again' : task === 'writing_email' ? 'Fix your email' : 'Fix your post', sub: left ? `${left} free AI check${left === 1 ? '' : 's'} left this week` : `${FREE_AI_PER_WEEK} new free checks on Monday` })}
        ${listRow({ href: '#/pro?from=after_ai', ic: 'star', cls: 'js-pro', title: 'Pro: unlimited AI checks', sub: `${PRO_OFFER.price}, one payment` })}
      </div>
    </section>`;
  }
  let afterSeen = false;
  function showAfterAi({ corrections, text }) {
    const place = $('.split-right', body) || body; // right under the corrections: on a phone the task text comes after them
    $('.after-ai', place)?.remove();
    const slot = document.createElement('div');
    place.append(slot);
    mount(slot, afterAi(corrections));
    const box = slot.firstElementChild;
    slot.replaceWith(box);
    $('.js-again', box).addEventListener('click', () => {
      track('after_ai_clicked', { task, to: 'again' });
      if (text) try { localStorage.setItem(draftKey, JSON.stringify({ id: item.id, text })); } catch { /* storage blocked: the task opens empty */ }
    });
    $('.js-pro', box).addEventListener('click', () => track('after_ai_clicked', { task, to: 'pro' }));
    whenSeen($('.js-pro', box), () => { // once per task, though the block is drawn again after every checked answer
      if (!afterSeen) track('after_ai_shown', { task, left: aiQuota().left });
      afterSeen = true;
    });
  }
  // The next set by name, with its first lines where they give no answer away. The old card only counted
  // the sets: 14 of the first 21 people who saw it never opened Pro (Dec 2026).
  function setsDone() {
    const locked = sets.filter((_, i) => setLocked(i));
    const next = locked.find(realName);
    const peek = next && (next.text || next.scenario || '').replace(/\s+/g, ' ').slice(0, 190).replace(/ \S*$/, '…');
    return html`<div class="card sets-done">
      <h2>${next ? html`Next: ${realName(next)}` : `${locked.length} more ${meta.name} sets`}</h2>
      ${peek ? html`<p class="peek" aria-hidden="true">${peek}</p>` : ''}
      <p>You have done both free ${meta.name} sets. Pro opens ${next ? `this one and ${locked.length - 1} more` : 'them all'}, every set of the other tasks and unlimited AI checks.</p>
      <a class="btn btn-primary" href="#/pro?task=${task}&from=sets_done">Open with Pro · $3.99</a>
      <p class="small muted">30 days, one payment, nothing renews.</p></div>`;
  }
  // Both free sets are done: say so and name Pro. Before, "Next set" silently gave the same sets again.
  const freeDone = () => !isPro() && open.length < sets.length && open.every((s) => seenCount(task, s.id));
  function showNext(ai) { // ai: { corrections, text, save } after an AI check; save: the attempt to keep in an account
    const done = freeDone();
    const offer = ai && !isPro();
    mount(feedback, html`${done && !offer ? setsDone() : ''}<div class="js-save-place"></div>${nextSetLink(done)}${ai ? estimateNote : ''}`);
    if (offer) showAfterAi(ai);
    if (ai?.save) saveRow($('.js-save-place', feedback), ai.save, 'task');
    const card = $('.sets-done', feedback);
    if (card) whenSeen(card, () => track('paywall_shown', { task, where: 'free_sets_done' }));
  }
  function nextSetLink(done) {
    const next = open.length > 1 ? pickSet(task, null, open.filter((s) => s.id !== item.id)) : item;
    return html`<div class="row gap-s wrap">
      <a class="btn ${done ? 'btn-ghost' : 'btn-primary'}" href="${base}${encodeURIComponent(next.id)}">${done ? 'Repeat another free set' : 'Next set'}</a>
      <a class="btn btn-ghost" href="${base}${encodeURIComponent(item.id)}&r=${Date.now()}">Try this set again</a>
      <a class="btn btn-ghost" href="#/practice">All tasks</a>
      ${shareButton(task)}
    </div>`;
  }

  // ---------------------------------------------------- objective tasks --
  function finishObjective(response) {
    const g = engine.grade(item, response);
    controller?.destroy?.();
    const timed = clockHandle != null;
    clearInterval(clockHandle);
    $('.js-clock', outlet)?.closest('.bar-tools')?.remove();
    addAttempt({
      kind: 'task', task, section: meta.section, setId: item.id, title: setTitle(task, item), plan: query.plan,
      score: { correct: g.correct, total: g.total }, detail: { response },
    });
    actions.innerHTML = '';
    mount(body, html`
      <div class="result-banner ${g.correct / g.total >= 0.8 ? 'good' : g.correct / g.total >= 0.55 ? 'mid' : 'low'}">
        <strong>${g.correct} / ${g.total} correct</strong>
        <span>${Math.round((g.correct / g.total) * 100)}%</span>
        ${timed ? html`<span>Time ${spent()} · ${Math.round((Date.now() - started) / 1000 / g.total)} s per question</span>` : ''}
      </div>
      ${firstStep()}
      ${againNote(g.correct < g.total && task !== 'reading_ctw')}
      ${engine.review(item, response, g)}`);
    showNext();
    wordOfMouth();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ------------------------------------------------------ writing tasks --
  async function finishWriting(text) {
    controller?.destroy?.();
    if (!sent) try { localStorage.removeItem(draftKey); } catch { /* storage blocked */ } // a sent email leaves the draft of another one alone
    actions.innerHTML = '';
    const local = engine.assess(item, text);
    const attempt = addAttempt({
      kind: 'task', task, section: 'writing', setId: item.id, title: setTitle(task, item), plan: query.plan,
      score: { rubric: local.overall }, detail: { response: text, words: wordCount(text), result: slim(local) },
    });
    let result = local;
    const draw = () => {
      mount(body, engine.review(item, text, result));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    draw();
    const ai = await aiReady();
    mount(top, html`
      <div class="ai-bar">
        <p><strong>${task === 'writing_email' ? 'Your email is saved.' : 'Your post is saved.'}</strong> ${ai ? 'Now see your mistakes.' : ''}</p>
        ${!ai
          ? html`<p class="small">AI feedback is not available right now. The score below is an estimate made on your device.</p>`
          : html`<button class="btn btn-primary js-ai" type="button">Get AI rater feedback</button><span class="muted small">Scores all criteria, lists corrections and writes a level-5 version.</span>`}
      </div>`);
    showNext();
    wordOfMouth();
    $('.js-ai', top)?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Scoring…';
      try {
        const ai = await evaluate({ task, item, response: text, metrics: { words: local.stats.words } }, auto);
        result = { ...ai, notes: local.notes };
        updateAttempt(attempt.id, { score: { rubric: ai.overall }, detail: { response: text, words: local.stats.words, result: slim(result) } });
        top.replaceChildren();
        mount(body, engine.review(item, text, result));
        showNext({ corrections: result.corrections, text, save: attempt.id });
        $('.rubric-result', body)?.scrollIntoView({ behavior: 'smooth' });
      } catch (err) {
        if (err.quota) {
          track('paywall_shown', { task });
          mount(btn.parentElement, html`<div class="card">
            <p><strong>${err.message}</strong></p>
            <p>Pro: unlimited AI checks, ${PRO_OFFER.price}, one payment. Your free checks come back on Monday.</p>
            <p class="row gap-s"><a class="btn btn-primary" href="#/pro?from=ai_limit">Get Pro</a><a class="btn btn-ghost" href="#/pro?from=ai_limit">I have a promo code</a></p>
          </div>`);
          return;
        }
        auto = false;
        toast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Get AI rater feedback';
      }
    });
    auto = auto && wordCount(text) >= AUTO_WORDS;
    if (auto) $('.js-ai', top)?.click();
  }

  // ----------------------------------------------------- speaking tasks --
  function finishRepeat(response) {
    const result = engine.assess(item, response, { practice: true });
    addAttempt({
      kind: 'task', task, section: 'speaking', setId: item.id, title: setTitle(task, item), plan: query.plan,
      score: { rubric: result.overall }, detail: { transcripts: response.map((r) => r?.transcript || ''), alts: response.map((r) => r?.alts || []), scores: result.items.map((r) => r.score) },
    });
    mount(body, engine.review(item, response, result));
    showNext();
    wordOfMouth();
  }

  function finishInterview(response) {
    const result = engine.assess(item, response);
    const attempt = addAttempt({
      kind: 'task', task, section: 'speaking', setId: item.id, title: setTitle(task, item), plan: query.plan,
      score: { rubric: result.overall }, detail: interviewDetail(response, result),
    });
    mount(body, html`
      <div class="result-banner ${result.overall >= 4 ? 'good' : result.overall >= 3 ? 'mid' : 'low'}">
        <strong>Interview average: <span class="js-avg">${result.overall == null ? 'no score' : `${result.overall} / 5`}</span></strong>
        ${response.some((c) => c?.noRecording) ? '' : html`<span class="small">Recordings stay in this tab only.</span>`}
      </div>
      ${engine.review(item, response, result)}`);
    bindInterviewReview(body, item, response, result, (r) => {
      $('.js-avg', body).textContent = r.overall == null ? 'no score' : `${r.overall} / 5`;
      updateAttempt(attempt.id, { score: { rubric: r.overall }, detail: interviewDetail(response, r) });
      // The saved page cannot check answers, so the offer to leave for Google waits until none is left to check.
      const all = !aiQuota().left || r.items.every((x) => x?.method === 'ai' || !heard(x));
      showNext({ corrections: r.items.flatMap((x) => (x?.method === 'ai' && x.corrections) || []), save: all && attempt.id });
    });
    showNext();
    wordOfMouth();
  }

  const ctx = {
    mode: 'practice',
    seed,
    draft: draft?.id === item.id ? draft.text : '',
    setCanAdvance: () => {},
    onInternalDone: () => finishObjective(controller.collect()), // the last Listen and Choose item
    onDone: (response) => {
      if (task === 'writing_sentence') finishObjective(response);
      else if (task === 'writing_email' || task === 'writing_discussion') finishWriting(response);
      else if (task === 'speaking_repeat') finishRepeat(response);
      else if (task === 'speaking_interview') finishInterview(response);
    },
  };

  if (sent) { auto = true; finishWriting(sent); } else controller = engine.render(body, item, ctx);
  // Phone, long text: the first question is off the screen, so a button at the bottom leads to it.
  const question = $('.split-right', body);
  if (controller && question && $('.choice, .js-text', body).getBoundingClientRect().bottom > $('#nav').getBoundingClientRect().top) {
    $('.split-left', body).insertAdjacentHTML('beforeend', `<button class="btn btn-primary to-question" type="button">${meta.kind === 'objective' ? 'Go to the questions' : task === 'writing_email' ? 'Go to your answer' : 'Go to the replies and your answer'} <span aria-hidden="true">↓</span></button>`);
    $('.to-question', body).addEventListener('click', (e) => {
      e.stopPropagation(); // only a way down: task_touched keeps counting taps on the task itself
      picker.open = false;
      question.tabIndex = -1;
      question.focus({ preventScroll: true });
      question.scrollIntoView({ behavior: 'smooth' });
    });
  }
  $('.js-text', body)?.addEventListener('input', (e) => {
    const text = e.target.value;
    try {
      if (text.trim()) localStorage.setItem(draftKey, JSON.stringify({ id: item.id, text })); else localStorage.removeItem(draftKey);
    } catch { /* storage full or blocked */ }
  });
  if (RUBRICS[task] && $('.js-text', body) && aiQuota().left > 0) {
    aiReady().then((ok) => {
      if (!ok || !$('.js-text', body)) return; // no AI, or already submitted
      auto = true;
      $('.js-submit', body).parentElement.insertAdjacentHTML('beforebegin', `<p class="small muted auto-note">Write ${AUTO_WORDS}+ words and submit: the AI rater checks your text at once.${aiQuota().pro ? '' : ` Free checks left this week: ${aiQuota().left}.`}</p>`);
    });
  }
  // $pageview is sent before the task loads, so these two tell "never saw it" from "saw it and left".
  track('task_shown', { task, ms: Math.round(performance.now()) });
  body.addEventListener('click', () => track('task_touched', { task }), { once: true });

  if (meta.kind === 'objective' && task !== 'writing_sentence') {
    mount(actions, html`<div class="row end"><button class="btn btn-primary js-check" type="button">Check answers</button></div>`);
    $('.js-check', actions).addEventListener('click', async () => {
      const answers = controller.collect();
      const left = answers.filter((a) => a == null || a === '').length;
      if (left && !(await confirmDialog(`${left} question${left > 1 ? 's are' : ' is'} not answered yet. Check anyway?`, { okLabel: 'Check answers', cancelLabel: 'Keep going' }))) return;
      finishObjective(controller.collect());
    });
    clockHandle = setInterval(() => { const el = $('.js-clock', outlet); if (el) el.textContent = spent(); }, 1000);
  }

  return () => {
    clearInterval(clockHandle); controller?.destroy?.();
    document.removeEventListener('click', closePicker); document.removeEventListener('keydown', closePicker);
  };
}

function slim(result) {
  return {
    overall: result.overall,
    criteria: result.criteria,
    method: result.method,
    summary: result.summary || '',
    fixes: result.fixes || [],
    corrections: result.corrections || [],
    improved: result.improved || '',
    comments: result.comments || {},
    strengths: result.strengths || [],
    nextLevel: result.nextLevel || '',
    notes: result.notes || [],
  };
}

function interviewDetail(response, result) {
  return {
    transcripts: response.map((r) => r?.transcript || ''),
    items: result.items.map((r) => ({ ...slim(r), metrics: r.metrics, lost: r.lost, method: r.method || 'local' })), // with the comments: History shows them again
  };
}

