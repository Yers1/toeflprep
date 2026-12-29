// Speaking tasks: Listen and Repeat (7 sentences) and Take an Interview
// (4 questions × 45 s). Both run hands-free once started, like the real test.

import { html, mount, $, esc } from '../core/ui.js';
import { speak, stopSpeaking, support, beep, Capture, getMic, micChecked, micErrorMessage, wait, unlockAudio, IOS } from '../core/audio.js';
import { track } from '../core/track.js';
import { Countdown, etsClock } from '../core/timer.js';
import { scoreRepeat, repeatWindow, scoreInterview } from '../analyzers/speaking.js';
import { PLACES } from '../data/photos.js';
import { transcriptDiff, rubricResult, scoreChip, face } from './common.js';

export const INTERVIEW_SECONDS = 45;

// Silence counts as 0, as on the real test. Only when no answer was recognized at
// all is there no score: then it is almost surely the microphone, not the speaker.
// lost = there was a voice, but the browser's speech service did not answer: left out, in a test too.
const isLost = (cap) => !!cap?.noService && !cap.transcript?.trim();
export const heard = (r) => r.metrics?.words > 0;
export const average = (items) => {
  const counted = items.filter((r) => !r.lost);
  return counted.some(heard) ? Math.round((counted.reduce((a, r) => a + r.overall, 0) / counted.length) * 10) / 10 : null;
};
const NOT_HEARD = html`<p class="notice" role="status">No speech was recognized in this answer, so it counts as 0. Run the microphone check again before your next interview: it shows at once whether this browser hears you. Chrome and Edge recognize speech best.</p>`;
// Brave, Vivaldi and others look like Chrome but have no access to Google's speech service.
export const NO_SERVICE = 'This browser could not reach its speech service, so your words were not turned into text. This is not your mistake. Open 6climb in Google Chrome itself: Brave, Vivaldi and other browsers built on Chrome often cannot do this. Already in Chrome? Turn off your VPN or ad blocker and try again.';
const noServiceNote = html`<p class="notice speak-help" role="status">${NO_SERVICE}</p>`;
// The other answers were heard, so the browser can do it: advice to change the browser would be wrong here.
const LOST_ONE = html`<p class="notice" role="status">The browser lost its speech service during this answer, so there are no words to score. This is not your mistake, and the answer is not counted. Check your internet connection and take this interview again.</p>`;
const notHeard = (r, others) => (!r.lost ? NOT_HEARD : others ? LOST_ONE : noServiceNote);
const NO_RECORDING = 'This browser understands you only when we do not record. You cannot play your answers back, and pauses are not measured.';
const CHECK_SECONDS = 6;

// Which kind of browser this is, for analytics: PostHog gets no user agent from us.
function browserKind() {
  const u = navigator.userAgent;
  const os = IOS ? 'ios' : /Android/.test(u) ? 'android' : 'desktop';
  const name = /Edg/.test(u) ? 'edge' : /Firefox|FxiOS/.test(u) ? 'firefox' : /CriOS|Chrome/.test(u) ? 'chrome' : /Safari/.test(u) ? 'safari' : 'other';
  return `${os}-${name}`;
}
// Brave and others say "Chrome" in the user agent; the list of brands tells them apart.
const brands = () => (navigator.userAgentData?.brands || []).map((b) => b.brand).filter((b) => !/not.*brand|^chromium$/i.test(b)).join(', ');

function supportNotice() {
  const notes = [];
  if (!support.mic || !support.recorder) notes.push('This browser cannot record audio. Use a recent Chrome, Edge, Safari or Firefox.');
  else if (!support.asr) notes.push('This browser cannot turn speech into text, so you get no score here. You can still record yourself and compare by ear. For a score, open 6climb in Chrome or Edge.');
  return notes.length ? html`<div class="notice">${notes.map((n) => html`<p>${n}</p>`)}</div>` : '';
}

function levelMeter() {
  return html`<div class="level" aria-hidden="true"><span></span></div>`;
}

function setLevel(root, rms) {
  const bar = $('.level span', root);
  if (bar) bar.style.transform = `scaleX(${Math.min(1, rms * 9)})`;
}

function ring(seconds) {
  return html`
    <div class="ring" style="--total:${seconds}s" aria-hidden="true">
      <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="ring-progress" cx="22" cy="22" r="19"/></svg>
      <span class="ring-label">${seconds}</span>
    </div>`;
}

// The exam shows a plain clock, 00:00:45, under the picture.
const examClock = (seconds) => html`<p class="ring-label ex-clock" data-clock="1" role="timer">${etsClock(seconds)}</p>`;

async function runResponseWindow(stage, seconds, { signal, onStart, onLive, allowStop, kind = 'answer' }) {
  const cap = new Capture({
    check: kind === 'mic_check',
    onLevel: (v) => setLevel(stage, v),
    onTranscript: (t) => onLive?.(t),
  });
  await cap.start();
  if (!signal?.aborted) { onStart?.(); beep(880, 150); }
  const label = $('.ring-label', stage);
  const ringEl = $('.ring', stage);
  ringEl?.classList.add('is-running');
  let ranOut = false;
  await new Promise((resolve) => {
    const t = new Countdown(seconds, {
      onTick: (left) => { if (label) label.textContent = label.dataset.clock ? etsClock(left) : Math.ceil(left); },
      onEnd: () => { ranOut = true; resolve(); },
    }).start();
    if (signal?.aborted) { t.stop(); resolve(); } // left the page while the microphone was starting
    signal?.addEventListener('abort', () => { t.stop(); resolve(); }, { once: true });
    if (allowStop) {
      const btn = $('.js-stop', stage);
      btn?.addEventListener('click', () => { t.stop(); resolve(); }, { once: true });
    }
  });
  ringEl?.classList.remove('is-running');
  beep(520, 120);
  const res = await cap.stop();
  res.ranOut = ranOut;
  // Outcome only, never the words: shows where recognition fails and on which browsers.
  track('speech_result', {
    kind, browser: browserKind(), brands: brands(), words: res.transcript.split(/\s+/).filter(Boolean).length,
    seconds: Math.round(res.duration), speech_seconds: Math.round(res.timing.speech * 10) / 10, ...res.diag,
  });
  return res;
}

// ------------------------------------------------------ Listen and Repeat --

export function repeatAverage(res) {
  if (res.overall == null) return 'No speech was recognized, so there is no score.';
  const missed = res.items.filter((r) => r.score == null).length;
  return html`Average: <strong>${res.overall}</strong> / 5 across ${res.items.length - missed} sentences${missed ? ` (${missed} not heard, not counted)` : ''}`;
}

// Tells the learner when one word may be the recognizer's mistake. Android gives us no recording to play back.
function mishearNote(r, cap) {
  const { doubt, credited = [] } = r;
  return html`${credited.map((o) => html`<p class="small muted">The recognizer first wrote “${o.first}”, but “${o.t}” was among its other guesses, so it counts as right.</p>`)}
    ${doubt ? html`<p class="notice">Your browser may have misheard one word: it wrote “${doubt.s}”, the sentence has “${doubt.t}”. ${cap?.url ? `Play your recording: if you said “${doubt.t}”, this is not your mistake.` : `If you said “${doubt.t}”, this is not your mistake.`}</p>` : ''}`;
}

export const repeat = {
  render(root, item, ctx) {
    const ctl = new AbortController();
    const captures = new Array(item.sentences.length).fill(null);
    const practice = ctx.mode === 'practice';
    let misses = 0; // answers in a row in which no words were recognized

    mount(root, html`
      <div class="speak speak-repeat">
        <div class="task-bar"><span class="eyebrow"><b>Speaking</b> | Listen and Repeat</span><span class="js-progress"></span></div>
        <div class="scene">
          <div class="scene-art" aria-hidden="true">${item.icon || '🏛️'}</div>
          <div>
            <p class="scene-title">${item.scene}</p>
            <p class="muted">${item.intro}</p>
          </div>
        </div>
        ${supportNotice()}
        <div class="speak-stage"></div>
      </div>`);
    const stage = $('.speak-stage', root);
    const progress = $('.js-progress', root);

    function intro() {
      mount(stage, html`
        <div class="stage-card">
          <p>You will hear ${item.sentences.length} sentences. After each one, you will hear a beep. Repeat the sentence exactly as you heard it. You will not see the sentences.</p>
          ${levelMeter()}
          <button class="btn btn-primary js-begin" type="button">${practice ? 'Check microphone & start' : 'Start'}</button>
          <p class="js-err error" role="alert"></p>
        </div>`);
      $('.js-begin', stage).addEventListener('click', async () => {
        const btn = $('.js-begin', stage);
        unlockAudio(); // inside the tap, or iOS plays the sentences silently
        btn.disabled = true; // a second tap while the permission window is open would start the set twice
        try {
          await getMic();
          run(0);
        } catch (err) {
          btn.disabled = false;
          $('.js-err', stage).textContent = micErrorMessage(err);
        }
      });
    }

    async function run(i) {
      if (ctl.signal.aborted) return;
      if (i >= item.sentences.length) return finish();
      const sentence = item.sentences[i];
      const secs = repeatWindow(sentence, item.maxWindow);
      progress.textContent = `Sentence ${i + 1} of ${item.sentences.length}`;
      if (!practice) { root.firstElementChild.classList.add('is-running'); ctx.setCount?.(`Question ${i + 1} of ${item.sentences.length}`); }
      const place = PLACES[item.id];
      mount(stage, html`
        <div class="stage-card">
          ${practice ? '' : html`<h2 class="ex-title">Listen and Repeat</h2>
            <div class="ex-place" aria-hidden="true">${place ? html`<img src="${place}" alt="">` : item.icon || '🏛️'}</div>`}
          <p class="stage-state">Listen…</p>
          <button class="btn btn-primary js-replay" type="button" style="display:none">Play the sentence</button>
          ${practice ? ring(secs) : examClock(secs)}
          ${levelMeter()}
          ${practice ? html`<p class="live muted small" aria-live="polite"></p>` : ''}
        </div>`);
      const say = () => speak(sentence, { role: i % 2 ? 'B' : 'A', rate: ctx.rate, signal: ctl.signal }).catch(() => false);
      if (!(await say()) && !ctl.signal.aborted) {
        // Silent browser: a tap unblocks the sound. Still silent after it: show the sentence.
        track('speech_prompt_silent', { browser: browserKind(), sentence: i + 1 });
        $('.stage-state', stage).textContent = 'The sentence did not play. Tap to hear it.';
        const btn = $('.js-replay', stage);
        btn.style.display = '';
        const ok = await new Promise((resolve) => {
          btn.addEventListener('click', () => { btn.disabled = true; unlockAudio(); say().then(resolve); }, { once: true });
          ctl.signal.addEventListener('abort', () => resolve(true), { once: true });
        });
        btn.style.display = 'none';
        if (!ok) { $('.stage-state', stage).textContent = `Read, then repeat from memory: “${sentence}”`; await wait(3500, ctl.signal); }
      }
      if (ctl.signal.aborted) return;
      $('.stage-state', stage).textContent = 'Wait for the beep…';
      let cap;
      try {
        cap = await runResponseWindow(stage, secs, {
          signal: ctl.signal,
          onStart: () => {
            $('.stage-state', stage).textContent = 'Speak now';
            stage.querySelector('.stage-card').classList.add('is-recording');
          },
          onLive: (t) => { const el = $('.live', stage); if (el) el.textContent = t; },
        });
      } catch (err) {
        mount(stage, html`<p class="error" role="alert">${micErrorMessage(err)}</p>`);
        return;
      }
      captures[i] = cap;
      if (ctl.signal.aborted) return;
      if (practice) showInstant(i);
      else { await wait(600, ctl.signal); run(i + 1); }
    }

    function showInstant(i) {
      const cap = captures[i];
      const last = i + 1 >= item.sentences.length;
      misses = cap.transcript ? 0 : misses + 1;
      const again = 'Say it again';
      const skip = last ? 'Skip and see results' : 'Skip this sentence';
      // One missed answer: say it again. Two in a row, or no recognition at all: another try alone will not help.
      const stuck = !cap.asr || cap.noService || misses > 1;
      let head, labels;
      if (cap.transcript) {
        const r = scoreRepeat(item.sentences[i], cap.transcript, cap.alts);
        head = html`
          <div class="row gap-s center-y">${scoreChip(r.score, 5)}<span>${r.reason}</span></div>
          ${transcriptDiff(r.ops)}
          <p class="small muted">Heard: “${cap.transcript}”</p>
          ${mishearNote(r, cap)}`;
        labels = ['Try this sentence again', last ? 'See results' : 'Next sentence'];
      } else if (!support.asr) {
        head = html`<p><strong>Compare by ear.</strong> The sentence was:</p><p class="target">${item.sentences[i]}</p>`;
        labels = [again, last ? 'See results' : 'Next sentence'];
      } else if (cap.noService) {
        head = noServiceNote;
        labels = [again, skip];
      } else {
        head = html`<div role="status"><p><strong>We didn’t hear you.</strong></p>
          ${stuck ? html`<p>Allow the microphone for 6climb, speak closer to it, or open 6climb in Chrome.</p>` : ''}</div>`;
        labels = [again, skip];
      }
      const forward = cap.transcript || stuck; // which of the two buttons is the main one
      mount(stage, html`
        <div class="stage-card instant">
          ${head}
          ${cap.url ? html`<audio controls src="${cap.url}"></audio>` : cap.noRecording ? html`<p class="small muted">${NO_RECORDING}</p>` : ''}
          <div class="row gap-s wrap">
            <button class="btn ${forward ? 'btn-ghost' : 'btn-primary'} js-retry" type="button">${labels[0]}</button>
            <button class="btn ${forward ? 'btn-primary' : 'btn-ghost'} js-next" type="button">${labels[1]}</button>
          </div>
        </div>`);
      $('.js-retry', stage).addEventListener('click', () => { unlockAudio(); run(i); });
      $('.js-next', stage).addEventListener('click', () => run(i + 1));
    }

    function finish() {
      progress.textContent = 'Done';
      mount(stage, html`<div class="stage-card"><p>All sentences recorded.</p></div>`);
      ctx.onDone?.(collect());
    }

    function collect() {
      return captures.map((c) => c && { transcript: c.transcript, alts: c.alts, url: c.url, asr: c.asr, duration: c.duration, noRecording: c.noRecording, noService: c.noService });
    }

    intro();
    return {
      collect,
      destroy: () => { ctl.abort(); stopSpeaking(); },
    };
  },

  // In a test an unheard sentence is 0, unless the speech service failed. In practice it is left out: most likely the microphone failed, not the learner.
  assess(item, response, { practice = false } = {}) {
    const items = item.sentences.map((s, i) => {
      const said = response?.[i]?.transcript || '';
      const lost = isLost(response?.[i]);
      return lost || (practice && !said.trim()) ? { score: null, ops: [], lost } : scoreRepeat(s, said, response?.[i]?.alts);
    });
    const scored = items.filter((r) => r.score != null);
    const avg = scored.reduce((a, r) => a + r.score, 0) / scored.length;
    return { overall: scored.length ? Math.round(avg * 10) / 10 : null, items, method: 'local' };
  },

  review(item, response, result, { saved = false } = {}) {
    const res = result || repeat.assess(item, response);
    return html`
      <div class="repeat-review">
        <p class="lead">${repeatAverage(res)}</p>
        ${response?.some?.((c) => c?.noService) ? noServiceNote : ''}
        ${response?.some?.((c) => c?.noRecording) ? html`<p class="small muted">${NO_RECORDING}</p>` : ''}
        <ol class="repeat-list">
          ${item.sentences.map((s, i) => {
            const r = res.items[i];
            const cap = response?.[i];
            return html`<li>
              <div class="row between center-y"><span class="muted small">Sentence ${i + 1}</span>${r.score == null ? html`<span class="chip">not heard</span>` : scoreChip(r.score, 5)}</div>
              <p class="target">${s}</p>
              ${r.score == null ? '' : html`${transcriptDiff(r.ops)}
              <p class="small muted">${r.reason}</p>
              ${mishearNote(r, cap)}`}
              ${saved && cap?.transcript ? html`<p class="small muted">Heard: “${cap.transcript}”</p>` : ''}
              ${cap?.url ? html`<audio controls src="${cap.url}"></audio>` : ''}
            </li>`;
          })}
        </ol>
        <p class="legend small"><span class="d-del">missing</span> <span class="d-sub">changed</span> <span class="d-ins">extra</span></p>
      </div>`;
  },
};

// ------------------------------------------------------ Take an Interview --

export const interview = {
  render(root, item, ctx) {
    const ctl = new AbortController();
    const practice = ctx.mode === 'practice';
    const captures = new Array(item.questions.length).fill(null);
    let showText = practice;

    mount(root, html`
      <div class="speak speak-interview">
        <div class="task-bar"><span class="eyebrow"><b>Speaking</b> | Take an Interview</span><span class="js-progress"></span></div>
        <div class="scene">
          <div class="scene-art interviewer" aria-hidden="true">🎙️</div>
          <div>
            <p class="scene-title">Topic: ${item.topic}</p>
            <p class="muted">${item.intro || 'An interviewer will ask you four questions. There is no preparation time. You have 45 seconds to answer each question.'}</p>
          </div>
        </div>
        ${supportNotice()}
        <div class="speak-stage"></div>
      </div>`);
    const stage = $('.speak-stage', root);
    const progress = $('.js-progress', root);

    function intro() {
      mount(stage, html`
        <div class="stage-card">
          <p>Answer each question as you would in a real conversation. Start speaking after the beep.</p>
          ${practice ? html`<label class="check"><input type="checkbox" class="js-show" ${showText ? 'checked' : ''}> Show the question text (turn off for exam realism)</label>` : ''}
          <p><strong>First, a ${CHECK_SECONDS}-second microphone check.</strong> Tap the button and say: “I am ready for the interview.”</p>
          <button class="btn btn-primary js-check" type="button">Check microphone</button>
          <p class="js-err error" role="alert"></p>
        </div>`);
      $('.js-show', stage)?.addEventListener('change', (e) => { showText = e.target.checked; });
      $('.js-check', stage).addEventListener('click', micCheck);
    }

    // The learner says one phrase and sees that they were heard before question 1.
    async function micCheck() {
      unlockAudio(); // must run inside the tap, or iOS keeps the questions silent
      mount(stage, html`
        <div class="stage-card is-recording">
          <p class="stage-state">Say: “I am ready for the interview.”</p>
          ${ring(CHECK_SECONDS)}
          ${levelMeter()}
          <p class="live muted small" aria-live="polite"></p>
          <button class="btn btn-ghost js-stop" type="button">Done</button>
        </div>`);
      let cap;
      try {
        cap = await runResponseWindow(stage, CHECK_SECONDS, {
          signal: ctl.signal, allowStop: true, kind: 'mic_check',
          onLive: (t) => { const el = $('.live', stage); if (el) el.textContent = t; },
        });
      } catch (err) {
        intro();
        $('.js-err', stage).textContent = micErrorMessage(err);
        return;
      }
      if (ctl.signal.aborted) return;
      const ok = !!cap.transcript;
      const sound = ok || cap.timing.speech > 0.3;
      const next = micChecked(cap);
      mount(stage, html`
        <div class="stage-card speak-help">
          ${ok ? html`<p role="status"><strong>Microphone works.</strong> We heard: “${cap.transcript}”</p>${cap.noRecording ? html`<p class="small muted">${NO_RECORDING}</p>` : ''}`
            : cap.noService ? noServiceNote
            : cap.diag.mode === 'alone_try' ? html`<p class="notice" role="status">Still no words. The browser may be listening to another microphone. In Chrome, open Settings → Privacy and security → Site settings → Microphone and choose the one you use. Choose the same one in your computer’s sound settings, then check again.</p>`
            : next === 'alone_try' ? html`<p class="notice" role="status">We can hear your voice, but this browser did not turn it into text. Check again: the next check works in another way, without a recording.</p>`
            : sound ? html`<p class="notice" role="status">We can hear your voice, but this browser did not turn it into text. Answers would be recorded but not scored. Check again; if it repeats, open 6climb in Chrome on a computer or an Android phone.</p>`
              : html`<p class="error" role="alert">We could not hear you. Allow the microphone for 6climb, speak closer to the phone and check again.</p>`}
          ${cap.url ? html`<audio controls src="${cap.url}"></audio>` : ''}
          <div class="row gap-s">
            <button class="btn ${ok ? 'btn-ghost' : 'btn-primary'} js-check" type="button">Check again</button>
            <button class="btn ${ok ? 'btn-primary' : 'btn-ghost'} js-begin" type="button">${ok ? 'Start interview' : 'Start anyway'}</button>
          </div>
        </div>`);
      $('.js-check', stage).addEventListener('click', micCheck);
      $('.js-begin', stage).addEventListener('click', () => { unlockAudio(); run(0); });
    }

    async function run(i) {
      if (ctl.signal.aborted) return;
      if (i >= item.questions.length) return finish();
      const q = item.questions[i];
      progress.textContent = `Question ${i + 1} of ${item.questions.length}`;
      if (!practice) { root.firstElementChild.classList.add('is-running'); ctx.setCount?.(progress.textContent); }
      mount(stage, html`
        <div class="stage-card">
          ${practice ? '' : html`<h2 class="ex-title">Please answer the interviewer’s questions</h2>
            <div class="ex-people">${face('Interviewer', { cls: 'avatar-lg', voice: 'B', photo: true })}</div>`}
          <p class="stage-state">The interviewer is asking…</p>
          <p class="question-text" ${showText ? '' : 'hidden'}>${q}</p>
          <button class="btn btn-primary js-replay" type="button" style="display:none">Play the question</button>
          ${practice ? ring(INTERVIEW_SECONDS) : examClock(INTERVIEW_SECONDS)}
          ${levelMeter()}
          ${practice ? html`<p class="live muted small" aria-live="polite"></p>` : ''}
          <button class="btn btn-ghost js-stop" type="button" style="display:none">I’m finished</button>
        </div>`);
      const ask = () => speak(q, { role: 'B', signal: ctl.signal }).catch(() => false);
      if (!(await ask()) && !ctl.signal.aborted) {
        // The browser stayed silent. Never start the answer clock on a question nobody heard:
        // show the text and let a tap (which unblocks sound) play it.
        track('speech_prompt_silent', { browser: browserKind(), question: i + 1 });
        $('.question-text', stage).hidden = false;
        $('.stage-state', stage).textContent = 'The question did not play. Tap to hear it.';
        const btn = $('.js-replay', stage);
        btn.style.display = '';
        await new Promise((resolve) => {
          btn.addEventListener('click', async () => { btn.disabled = true; unlockAudio(); await ask(); resolve(); }, { once: true });
          ctl.signal.addEventListener('abort', resolve, { once: true });
        });
        btn.style.display = 'none';
      }
      if (ctl.signal.aborted) return;
      $('.stage-state', stage).textContent = 'Wait for the beep…';
      try {
        captures[i] = await runResponseWindow(stage, INTERVIEW_SECONDS, {
          signal: ctl.signal,
          onStart: () => {
            $('.stage-state', stage).textContent = 'Answer now';
            stage.querySelector('.stage-card').classList.add('is-recording');
            $('.js-stop', stage).style.display = '';
          },
          allowStop: true,
          onLive: (t) => { const el = $('.live', stage); if (el) el.textContent = t; },
        });
      } catch (err) {
        mount(stage, html`<p class="error" role="alert">${micErrorMessage(err)}</p>`);
        return;
      }
      if (ctl.signal.aborted) return;
      if (!practice && captures[i].ranOut) {
        stage.insertAdjacentHTML('beforeend', '<div class="ets-modal"><div class="ets-dialog ex-stop" role="alert"><p>Stop speaking.<br>Response time has ended.</p></div></div>');
        await wait(1500, ctl.signal);
      }
      await wait(500, ctl.signal);
      run(i + 1);
    }

    function finish() {
      progress.textContent = 'Done';
      mount(stage, html`<div class="stage-card"><p>Interview complete.</p></div>`);
      ctx.onDone?.(collect());
    }

    function collect() {
      return captures.map((c) => c && {
        transcript: c.transcript, url: c.url, asr: c.asr, duration: c.duration, timing: c.timing, confidence: c.confidence, noRecording: c.noRecording, noService: c.noService,
      });
    }

    intro();
    return { collect, destroy: () => { ctl.abort(); stopSpeaking(); } };
  },

  assessOne(question, cap) {
    return { ...scoreInterview(question, cap?.transcript || '', cap || {}), lost: isLost(cap) };
  },

  assess(item, response) {
    const items = item.questions.map((q, i) => interview.assessOne(q, response?.[i]));
    return { overall: average(items), items, method: 'local' };
  },

  // saved: opened again from History. Recordings are gone and nothing there may ask the AI again.
  review(item, response, result, { saved = false } = {}) {
    const res = result || interview.assess(item, response);
    const n = res.items.filter(heard).length;
    const lost = res.items.filter((r) => r.lost).length;
    const silent = res.items.length - n - lost;
    return html`
      <div class="interview-review">
        <p class="lead">${res.overall == null ? 'No answer was recognized, so there is no score yet.' : html`Average: <strong>${res.overall}</strong> / 5 across ${item.questions.length - lost} question${item.questions.length - lost === 1 ? '' : 's'}${silent ? ` (${silent} not recognized)` : ''}${lost ? ` (${lost} not counted)` : ''}`}</p>
        ${item.questions.map((q, i) => {
          const cap = response?.[i];
          const r = res.items[i];
          const m = r.metrics || {};
          return html`
            <section class="iv-item" data-i="${i}">
              <p class="eyebrow">Question ${i + 1}</p>
              <p class="question-text">${q}</p>
              ${cap?.url ? html`<audio controls src="${cap.url}"></audio>` : saved ? '' : html`<p class="small muted">${cap?.noRecording ? NO_RECORDING : 'No recording is available for this answer.'}</p>`}
              ${cap?.transcript ? html`<p class="small"><span class="muted">What we heard:</span> ${cap.transcript}</p>` : ''}
              ${m.words != null ? html`
                <dl class="metrics">
                  <div><dt>Words</dt><dd>${m.words}</dd></div>
                  <div><dt>Pace</dt><dd>${m.wpm || '—'} wpm</dd></div>
                  <div><dt>Long pauses</dt><dd>${m.longPauses ?? '—'}</dd></div>
                  <div><dt>Start delay</dt><dd>${m.latency != null ? `${m.latency.toFixed(1)}s` : '—'}</dd></div>
                  <div><dt>Connectors</dt><dd>${m.connectors}</dd></div>
                </dl>` : ''}
              <div class="js-result">${heard(r) ? rubricResult('speaking_interview', r) : notHeard(r, n)}</div>
              ${heard(r) && !saved ? html`<div class="row gap-s"><button class="btn btn-primary js-ai" type="button" data-i="${i}">AI feedback</button></div>` : ''}
            </section>`;
        })}
      </div>`;
  },
};

// Wires the interview review controls: AI feedback per answer.
export function bindInterviewReview(root, item, response, result, onChange = () => {}) {
  const recompute = () => {
    result.overall = average(result.items);
    onChange(result);
  };
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('.js-ai');
    if (!btn) return;
    const i = Number(btn.dataset.i);
    const section = root.querySelector(`.iv-item[data-i="${i}"]`);
    const text = response[i]?.transcript || '';
    const local = interview.assessOne(item.questions[i], response[i]);
    if (!heard(local)) return; // an empty answer is never sent to the AI rater
    {
      btn.disabled = true;
      btn.textContent = 'Scoring…';
      try {
        const { evaluate } = await import('../core/ai.js');
        const ai = await evaluate({
          task: 'speaking_interview',
          item: { topic: item.topic, question: item.questions[i] },
          response: text,
          metrics: local.metrics,
        });
        result.items[i] = { ...ai, metrics: local.metrics, notes: local.notes };
        result.method = 'ai';
      } catch (err) {
        section.querySelector('.js-result').insertAdjacentHTML('afterbegin', `<p class="error" role="alert">${esc(err.message)}</p>`);
        btn.disabled = false;
        btn.textContent = 'AI feedback';
        return;
      }
      btn.textContent = 'AI scored';
    }
    mount(section.querySelector('.js-result'), heard(result.items[i]) ? rubricResult('speaking_interview', result.items[i]) : notHeard(result.items[i], result.items.some(heard)));
    recompute();
  });
}
