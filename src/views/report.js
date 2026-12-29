// Score report for a practice test attempt.

import { html, mount, $, $$, toast, wordCount, icon, listRow } from '../core/ui.js';
import { getAttempt, updateAttempt, aiQuota, seenCount, FREE_AI_PER_WEEK } from '../core/store.js';
import { track } from '../core/track.js';
import { aiReady, evaluate, PRO_OFFER } from '../core/ai.js';
import { isPro, setLocked } from '../core/access.js';
import { IELTS_FOR_TOTAL, fmtBand, total120 } from '../core/scoring.js';
import { TASKS, SECTIONS } from '../tasks/index.js';
import { BANK } from '../../content/bank.js';
import { TESTS } from '../../content/tests.js';
import { scoreTest, testSummaryBand, resolve, productiveBlocks, SECTION_ORDER } from '../core/testmodel.js';
import { bindInterviewReview, heard, average } from '../tasks/speaking.js';
import { sessionAudio } from './session-audio.js';
import { estimateNote } from '../tasks/common.js';
import { NO_SERVICE } from '../tasks/speaking.js';
import { testShareButton, shareTest } from './after-task.js';
import { mainDial, sectionDials, weakest as lowest, PRACTICE_FOR } from './estimates.js';
import { saveRow } from './save-result.js';
import { remindRow } from './remind-row.js';
import { againNote } from '../core/again.js';
import attemptView from './attempt.js'; // at the top, not on demand: a tab opened before a release then reloads itself

// What to practice next, two tasks: the weakest section first, and only tasks with an open set that is not done yet.
const hasNew = (task) => BANK[task].some((s, i) => !setLocked(i) && !seenCount(task, s.id));
function practiceNext(bands, low) {
  const secs = Object.keys(PRACTICE_FOR).sort((a, b) => (bands[a] ?? 9) - (bands[b] ?? 9)); // no score goes last: Speaking without a microphone
  const all = [...new Set(secs.flatMap((s) => [...PRACTICE_FOR[s], ...Object.keys(TASKS).filter((t) => TASKS[t].section === s)]))];
  const fresh = all.filter(hasNew).slice(0, 2);
  return fresh.length ? fresh : PRACTICE_FOR[low];
}

const NAMES = { writing_email: 'email', writing_discussion: 'discussion post' };
let autoChecked = null; // the report whose first check the app has started

// What stands behind a section band, in one line.
function detailLine(section, s) {
  if (s.total != null) return `${s.correct} of ${s.total} correct, ${s.route === 'hard' ? 'upper' : 'lower'} module 2`;
  if (section === 'writing') return `Sentences ${s.sentence?.correct ?? 0} of ${s.sentence?.total ?? 10}, email ${s.email ?? '—'} of 5, discussion ${s.discussion ?? '—'} of 5`;
  return s.band == null ? 'No speech was recognized, so there is no score.' : `Average ${s.avg} of 5 over ${s.items} responses`;
}

export default async function report(outlet, { id }) {
  const attempt = getAttempt(id);
  if (attempt?.kind === 'task') return attemptView(outlet, attempt);
  const test = attempt && TESTS.find((t) => t.id === attempt.detail?.testId);
  if (!attempt || !test) {
    mount(outlet, html`<section class="page"><h1>Report not found</h1><p><a href="#/tests">Practice tests</a></p></section>`);
    return;
  }
  const detail = attempt.detail;
  const NO_SPEECH = Object.values(detail.responses || {}).some((r) => Array.isArray(r) && r.some((c) => c?.noService)) ? NO_SERVICE
    : 'No speech was recognized, so Speaking has no score. Use Chrome or Edge and check the microphone.';
  const audio = sessionAudio.get(id) || {};
  const ai = await aiReady();

  function save() {
    const r = scoreTest(test, detail);
    updateAttempt(id, { detail, score: { band: testSummaryBand(r), sections: r.bands } });
    return r;
  }

  let walled = false, rowSeen = false, seen = false, busy = false;

  // What the AI can check, in the order of the test: texts long enough, then the interview answers that were heard.
  // One entry is one check; its result lies in detail.assess[ref], for an interview in .items[i].
  const texts = !ai ? [] : ['writing', 'speaking'].filter((s) => detail.sections.includes(s)).flatMap((s) => productiveBlocks(test, s)).flatMap(({ task, item, ref }) => {
    if (NAMES[task]) return wordCount(detail.responses[ref] || '') >= 20 ? [{ ref, task, item, sec: 'writing', name: NAMES[task], title: TASKS[task].name }] : [];
    if (task !== 'speaking_interview') return [];
    return (detail.assess[ref]?.items || []).flatMap((r, i) => (heard(r) ? [{ ref, i, task, item, sec: 'speaking', name: `interview answer ${i + 1}`, title: `Interview answer ${i + 1}` }] : []));
  });
  const resultOf = ({ ref, i }) => (i == null ? detail.assess[ref] : detail.assess[ref].items[i]);
  const checked = (x) => resultOf(x)?.method === 'ai';

  function checkedCard(x, foot) {
    const { overall, corrections: list = [], summary } = resultOf(x);
    return html`<section class="card checked">
      <h2 class="sec-${x.sec}">${icon(x.sec)}<span>Your ${x.name}</span><b>${overall} of 5</b></h2>
      ${list.length ? list.slice(0, 2).map((c) => html`<p class="fix"><del>${c.original}</del><ins>${c.corrected}</ins></p>`) : html`<p class="fix">${summary}</p>`}
      <button class="more-row js-ai-more" data-n="${texts.indexOf(x)}" type="button"><span>See the full review</span>${icon('go')}</button>
      ${foot}
    </section>`;
  }

  function draw() {
    const result = scoreTest(test, detail);
    const bands = result.bands;
    const only = detail.sections.length === 1 ? detail.sections[0] : null;
    const secs = SECTION_ORDER.filter((s) => result.sections[s]);
    const full = result.overall != null;
    const names = (detail.sections.filter((s) => bands[s] != null).map((s) => SECTIONS[s].name).join(', ')) || SECTIONS[detail.sections[0]].name; // one section, or three when Speaking has no score
    const headline = testSummaryBand(result);
    const low = lowest(bands);
    const todo = low ? practiceNext(bands, low) : [];
    const practice = low ? html`<a class="btn btn-primary" href="#/practice/${todo[0]}">Practice ${SECTIONS[TASKS[todo[0]].section].name}</a>` : '';
    const minutes = detail.finishedAt ? Math.round((detail.finishedAt - detail.startedAt) / 60000) : null;

    // Free plan: one written answer per press, its mistakes shown right here, and Pro after them.
    const pro = isPro(), { left } = aiQuota();
    const done = texts.filter(checked);
    const next = pro ? null : texts.find((x) => !checked(x));
    const wall = !pro && texts.length > 0 && (done.length > 0 || !left);
    const freeTest = attempt.section === 'all' && attempt.setId === 'pt1'; // also when Speaking got no score
    if (wall && !walled) { walled = true; track('paywall_shown', { where: 'report' }); }
    const rest = texts.filter((x) => !checked(x));
    const list = texts.some((x) => x.sec === 'writing') ? texts.filter((x) => x.sec === 'writing') : texts;
    const button = next && left ? html`<button class="btn ${done.length && practice ? 'btn-ghost' : 'btn-primary'} js-ai-first" type="button">Check my ${next.name}</button>` : '';
    const used = next && !left ? html`<p>You have used this week’s ${FREE_AI_PER_WEEK} free AI checks. They come back on Monday.</p>` : '';
    const scale = full ? html`<p>About ${total120(headline)} on the old 0–120 scale</p>` : '';
    const foot = done.length ? scale
      : button ? html`<p>AI finds your mistakes, free</p>${button}`
      : used || (rest.length ? html`<p>AI finds your mistakes</p><button class="btn btn-primary js-ai-all" type="button">Check all my answers</button>`
      : low ? html`${scale || html`<p>Keep practicing this section</p>`}${practice}` : '');
    const share = headline != null ? testShareButton() : '';

    mount(outlet, html`
      <section class="page report">
        <header class="head"><div><h1>${attempt.title}</h1><p class="muted">${new Date(attempt.ts).toLocaleDateString(document.documentElement.lang, { month: 'short', day: 'numeric' })}${minutes ? `, ${minutes} min` : ''}</p></div>${share}</header>
        <div class="duo ${done.length ? 'has-checked' : ''}">
          ${mainDial(bands, foot, only)}
          <div class="duo-left">
            ${done.length ? done.map((x, i) => checkedCard(x, i === done.length - 1 ? html`${practice}${button}${used}${pro && rest.length ? html`<button class="btn btn-ghost js-ai-all" type="button">Check my other answers</button>` : ''}` : ''))
              : texts.length ? html`<div class="pc-only"><h2>Your ${list[0].sec}</h2><div class="card list">${list.map((x) => html`<button class="li sec-${x.sec} js-ai-more" data-n="${texts.indexOf(x)}" type="button">${icon(x.sec)}<span class="li-in"><span class="li-text">${x.title}<small>Not checked yet</small></span>${icon('go')}</span></button>`)}</div></div>` : ''}
            ${wall ? html`<div class="card list">${listRow({ href: '#/pro?from=report', ic: 'star', title: freeTest ? 'You have done the free full test' : 'Check every answer with Pro', sub: freeTest ? `Pro opens Practice Tests 2 and 3 and unlimited AI checks: ${PRO_OFFER.price}, one payment` : `${PRO_OFFER.price}, one payment` })}</div>`
              : pro || texts.length ? '' : html`<div class="card list">${listRow({ href: '#/pro?from=report', ic: 'star', title: 'More full tests with Pro', sub: `${PRO_OFFER.price}, one payment` })}</div>`}
          </div>
          ${only ? '' : sectionDials(bands, secs, () => `#/report/${id}`, 'No score')}
          <div class="duo-right">
            ${detail.sections.includes('speaking') && bands.speaking == null ? html`<p class="notice">${NO_SPEECH}</p>` : ''}
            ${low ? html`<h2>Practice next</h2><div class="card list">${todo.map((x, i) => { const s = TASKS[x].section; return listRow({ href: `#/practice/${x}`, ic: s, cls: `sec-${s}`, title: TASKS[x].name, sub: i || only || s !== low ? SECTIONS[s].name : `${SECTIONS[low].name} is your lowest section` }); })}</div>` : ''}
            ${againNote(['reading', 'listening'].some((x) => result.sections[x]?.correct < result.sections[x]?.total))}
            <div class="js-remind-place"></div>
            ${estimateNote}
            <div class="phone-only">${share}</div>
          </div>
        </div>

        <div class="js-save-place"></div>
        ${detail.sections.map((sec) => html`
          <details class="report-section" ${sec === 'writing' || sec === 'speaking' ? 'open' : ''} data-review="${sec}">
            <summary><h2>${SECTIONS[sec].name} review</h2><span class="small muted">${detailLine(sec, result.sections[sec])}</span></summary>
            <div class="report-body" data-sec="${sec}"></div>
          </details>`)}
        <p class="small muted">Reading and Listening are estimated from the share of correct answers and the module 2 route. ETS does not publish how correct answers turn into a band, so read ours as approximate. Writing and Speaking come from rubric scores.${full && IELTS_FOR_TOTAL[headline] ? ` ${fmtBand(headline)} is close to IELTS ${IELTS_FOR_TOTAL[headline]}.` : ''}</p>
      </section>`);

    detail.sections.forEach((sec) => {
      const el = $(`.report-body[data-sec="${sec}"]`, outlet);
      if (sec === 'reading' || sec === 'listening') drawObjective(el, sec);
      else drawProductive(el, sec);
    });
    if (low) remindRow($('.js-remind-place', outlet), `/practice/${todo[0]}`, 'test');
    if (done.length) saveRow($('.js-save-place', outlet), id, 'test');
    const show = (el) => { el.closest('details').open = true; el.scrollIntoView({ behavior: 'smooth' }); };
    const main = $('.js-ai-all, .js-ai-first', outlet);
    const what = { task: pro ? 'all' : next?.task, plan: pro ? 'pro' : 'free' };
    main?.addEventListener('click', () => { track('report_check_clicked', what); press(main, pro ? rest : [next]); });
    if (main && !seen) new IntersectionObserver(([e], io) => { // the button is on the screen, above the bottom menu; once per visit
      if (seen || !e.isIntersecting) return;
      seen = true;
      io.disconnect();
      track('report_check_shown', what);
    }, { threshold: 1, rootMargin: '0px 0px -90px' }).observe(main);
    // paywall_shown counts the Pro row when it is drawn; this counts it on the screen, above the bottom menu. Once per visit.
    const row = wall && !rowSeen && $('a[href="#/pro?from=report"]', outlet);
    if (row) new IntersectionObserver(([e], io) => {
      if (rowSeen || !e.isIntersecting) return;
      rowSeen = true;
      io.disconnect();
      track('report_pro_seen');
    }, { threshold: 1, rootMargin: '0px 0px -90px' }).observe(row);
    $$('.js-ai-more', outlet).forEach((b) => b.addEventListener('click', () => {
      const { ref, i = 0 } = texts[b.dataset.n];
      const box = $(`[data-ref="${ref}"].review-block`, outlet);
      show($$('.iv-item', box)[i] || $('.rubric-result', box) || box);
    }));
    $$('.dial-card', outlet).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); show($(`[data-review="${a.dataset.sec}"] summary`, outlet)); }));
    $$('.js-share-test', outlet).forEach((b) => b.addEventListener('click', () => shareTest(fmtBand(headline), full ? '' : names)));
  }

  function drawObjective(el, sec) {
    const refs = Object.keys(detail.responses).filter((r) => r.startsWith(`${sec}.`));
    let q = 0;
    mount(el, refs.map((ref) => {
      const { task, item } = resolve(test, ref);
      const engine = TASKS[task].engine;
      const g = engine.grade(item, detail.responses[ref]);
      const start = q;
      q += g.total;
      const module = ref.split('.')[1];
      return html`
        <section class="review-block">
          <p class="eyebrow">${module === 'm1' ? 'Module 1' : 'Module 2'} · ${TASKS[task].name} · ${g.correct}/${g.total}</p>
          ${engine.review(item, detail.responses[ref], g, { startIndex: start })}
        </section>`;
    }));
  }

  function drawProductive(el, sec) {
    mount(el, productiveBlocks(test, sec).map(({ task, ref }) => html`<section class="review-block" data-ref="${ref}"><p class="eyebrow">${TASKS[task].name}</p><div class="js-rb"></div></section>`));
    productiveBlocks(test, sec).forEach(({ task, item, ref }) => {
      const box = $(`[data-ref="${ref}"] .js-rb`, el);
      const engine = TASKS[task].engine;
      const response = detail.responses[ref];
      if (task === 'writing_sentence') {
        const g = engine.grade(item, response);
        mount(box, html`<p class="lead">${g.correct}/${g.total} correct</p>${engine.review(item, response)}`);
      } else if (task === 'writing_email' || task === 'writing_discussion') {
        mount(box, html`${engine.review(item, response || '', detail.assess[ref])}
          ${ai && detail.assess[ref]?.method !== 'ai' ? html`<button class="btn btn-primary js-ai" data-ref="${ref}" type="button">Get AI rater feedback</button>` : ''}`);
        $('.js-ai', box)?.addEventListener('click', (e) => press(e.currentTarget, [{ ref, task, item }]));
      } else if (task === 'speaking_repeat') {
        const withAudio = (response || []).map((r, i) => r && { ...r, url: audio[ref]?.[i] || null });
        mount(box, engine.review(item, withAudio));
      } else if (task === 'speaking_interview') {
        const withAudio = (response || []).map((r, i) => ({ ...(r || { transcript: '' }), url: audio[ref]?.[i] || null }));
        const result = detail.assess[ref];
        mount(box, engine.review(item, withAudio, result));
        bindInterviewReview(box, item, withAudio, result, (r) => {
          detail.responses[ref] = withAudio.map(({ url, ...rest }) => rest);
          detail.assess[ref] = { ...r, items: r.items.map((x) => ({ ...x })) };
          const res = save();
          updateHero(res);
        });
      }
    });
  }

  function updateHero() {
    // Re-render keeps everything consistent after a score changes.
    const open = $$('.report-section', outlet).map((d) => d.open);
    draw();
    $$('.report-section', outlet).forEach((d, i) => { d.open = open[i]; });
  }

  // Checks one answer and saves it. False: the check failed or the free ones are used up.
  async function check(x, auto) {
    const old = resultOf(x);
    try {
      if (x.i == null) {
        const text = detail.responses[x.ref] || '';
        const r = await evaluate({ task: x.task, item: x.item, response: text, metrics: { words: text.split(/\s+/).filter(Boolean).length } }, auto);
        detail.assess[x.ref] = { ...r, notes: old?.notes || [] };
      } else {
        const res = detail.assess[x.ref];
        const r = await evaluate({ task: x.task, item: { topic: x.item.topic, question: x.item.questions[x.i] }, response: detail.responses[x.ref]?.[x.i]?.transcript || '', metrics: old.metrics });
        res.items[x.i] = { ...r, metrics: old.metrics, notes: old.notes };
        res.overall = average(res.items) ?? 0;
      }
      save();
      return true;
    } catch (err) { toast(err.message, 'error'); return false; }
  }

  async function press(btn, list, auto) {
    if (busy) return; // one check at a time: each one costs a free check
    busy = true;
    btn.disabled = true;
    btn.textContent = 'Scoring…';
    for (const x of list) if (!await check(x, auto)) break; // what is left keeps its button
    busy = false;
    updateHero();
  }

  save(); // an old report picks up the current formula, so History and the dashboard agree with it
  draw();

  // Right after a test the first text is checked by itself: 7 of 16 people left the report within a minute (Dec 2026).
  // The recordings live only until a reload, so an old report never spends a check.
  const first = $('.js-ai-first', outlet);
  if (first && texts[0].sec === 'writing' && !checked(texts[0]) && sessionAudio.has(id) && autoChecked !== id) {
    autoChecked = id;
    press(first, [texts[0]], true);
  }
}
