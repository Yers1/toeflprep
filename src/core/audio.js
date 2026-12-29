// Audio layer: text-to-speech for prompts, microphone capture with recording,
// loudness-based pause analysis, and browser speech recognition.

import { settings } from './store.js';

// Guarded so this module can also be imported by the Node-based content
// validator (tools/validate.mjs), which has no browser globals.
const hasWindow = typeof window !== 'undefined';
const SR = hasWindow && (window.SpeechRecognition || window.webkitSpeechRecognition);

export const support = {
  tts: hasWindow && 'speechSynthesis' in window,
  mic: hasWindow && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  recorder: hasWindow && 'MediaRecorder' in window,
  asr: !!SR,
};

// iPhone and iPad (every browser there is WebKit). They need special care:
// sound only starts from a tap, and an open microphone makes playback quiet.
export const IOS = hasWindow && (/iP(hone|ad|od)/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

// Android gives the microphone to one user at a time: with a recording open, recognition starts,
// reports no error and returns no words (PostHog, Dec 2026: 0 words in 4 of 4 answers). A score
// matters more than a playback, so there recognition works alone, without a recording.
const ASR_ALONE = hasWindow && !!SR && /Android/.test(navigator.userAgent);

// Safari only: tells iOS whether we are playing or recording, so a question
// is not played through the quiet earpiece after the microphone was used.
function audioSession(type) {
  try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* not supported */ }
}

// ---------------------------------------------------------------- TTS ------

const FEMALE = /(female|samantha|zira|aria|jenny|susan|karen|moira|tessa|victoria|allison|ava|serena|fiona|emma|michelle|joanna|salli|kimberly|libby|sonia|natasha|clara|google us english$)/i;
const MALE = /(male|david|mark|guy|daniel|alex|fred|tom|ryan|christopher|eric|george|arthur|william|brian|matthew|james|oliver|google uk english male)/i;

let voiceCache = null;

export function loadVoices() {
  if (!support.tts) return Promise.resolve([]);
  if (voiceCache?.length) return Promise.resolve(voiceCache);
  return new Promise((resolve) => {
    const done = () => {
      voiceCache = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
      resolve(voiceCache);
    };
    const now = speechSynthesis.getVoices();
    if (now.length) return done();
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
}

const NATURAL_RE = /natural|neural|online|premium|enhanced/i;
const GOOGLE_RE = /google/i;

function rankVoice(v) {
  let s = 0;
  if (/en[-_]US/i.test(v.lang)) s += 3;
  else if (/en[-_](GB|CA|AU)/i.test(v.lang)) s += 2;
  if (NATURAL_RE.test(v.name)) s += 3;
  if (GOOGLE_RE.test(v.name)) s += 1;
  return s;
}

// Legacy desktop voices (Microsoft David/Zira, etc.) are the only ones some
// browsers expose and they sound robotic; true "Natural"/"Online"/neural or
// Google voices sound much more human. Settings uses this to nudge users
// toward a browser that offers them, instead of pretending ranking alone
// can fix a voice list that has no good options at all.
export function hasNaturalVoice(list) {
  return list.some((v) => NATURAL_RE.test(v.name) || GOOGLE_RE.test(v.name));
}

export async function pickVoices() {
  const list = await loadVoices();
  const st = settings();
  const byName = (n) => list.find((v) => v.name === n);
  const sorted = [...list].sort((a, b) => rankVoice(b) - rankVoice(a));
  const female = sorted.find((v) => FEMALE.test(v.name) && !/male/i.test(v.name.replace(/female/i, '')));
  const male = sorted.find((v) => MALE.test(v.name) && !FEMALE.test(v.name));
  const A = byName(st.voiceA) || female || sorted[0] || null;
  const B = byName(st.voiceB) || male || sorted.find((v) => v !== A) || A;
  return { A, B };
}

// ------------------------------------------------- Recorded voices ------
// Natural neural-voice clips generated offline (tools/gen-audio.py, Kokoro)
// and served from /audio. Keyed by voice role + text, so any text in the
// content bank plays a recording and anything else falls back to browser TTS.

export function clipKey(role, text) {
  const s = `${role}|${String(text).replace(/\s+/g, ' ').trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

let clipSet = null;
function clips() {
  clipSet = clipSet || fetch('audio/manifest.json')
    .then((r) => (r.ok ? r.json() : { clips: [] }))
    .then((j) => new Set(j.clips || []))
    .catch(() => new Set());
  return clipSet;
}

let currentClip = null;
// One player for every clip: iOS lets an element play without a tap only
// after that same element was started from a tap once (see unlockAudio).
const clipEl = hasWindow && typeof Audio !== 'undefined' ? new Audio() : null;
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

// Call synchronously inside a tap handler, before the first prompt is spoken.
export function unlockAudio() {
  if (!hasWindow) return;
  audioSession('playback');
  try { if (clipEl && !currentClip) { clipEl.src = SILENCE; clipEl.play().catch(() => {}); } } catch { /* ignore */ }
  try { ctx(); } catch { /* ignore */ }
  try { if (support.tts && !speechSynthesis.speaking) speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* ignore */ }
}

async function playClip(text, role, rate, signal) {
  if (!clipEl || settings().naturalVoice === false) return false;
  const set = await clips();
  // Same text in the other voice is still better than a robotic fallback.
  const key = [clipKey(role, text), clipKey(role === 'A' ? 'B' : 'A', text)].find((k) => set.has(k));
  if (!key || signal?.aborted) return !!key;
  return new Promise((resolve) => {
    const a = clipEl;
    const token = {};
    currentClip = token;
    // A clip that stops loading fires no event at all: without this the Play button stayed off for good.
    let guard;
    const alive = () => {
      clearTimeout(guard);
      guard = setTimeout(() => { if (currentClip === token) { a.pause(); done(false); } }, 8000);
    };
    const done = (ok) => { clearTimeout(guard); if (currentClip === token) currentClip = null; resolve(ok); };
    a.ontimeupdate = alive;
    a.onended = () => done(true);
    a.onerror = () => done(false);
    // The player is shared: an old abort must not pause a newer clip.
    signal?.addEventListener('abort', () => { if (currentClip === token) a.pause(); done(true); }, { once: true });
    a.src = `audio/${key}.mp3`;
    a.preservesPitch = true;
    a.playbackRate = rate;
    alive();
    a.play().catch(() => done(false));
  });
}

export function stopSpeaking() {
  if (currentClip) { clipEl.pause(); currentClip = null; }
  if (support.tts) speechSynthesis.cancel();
}

function splitForTts(text) {
  // Chrome truncates long utterances; speak sentence by sentence.
  return String(text).match(/[^.!?]+[.!?]+["’”)]*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) || [];
}

function speakOne(text, voice, rate) {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-US'; }
    u.rate = rate;
    let settled = false;
    let started = false;
    const finish = () => { if (!settled) { settled = true; clearTimeout(guard); clearTimeout(startGuard); resolve(started); } };
    u.onstart = () => { started = true; };
    u.onend = finish;
    u.onerror = finish;
    // Guard against engines that never fire onend.
    const guard = setTimeout(finish, 1500 + text.length * 110 / rate);
    // Blocked speech (iOS without a tap) never starts: give up fast instead of
    // waiting in silence as if someone were talking.
    const startGuard = setTimeout(() => {
      if (started) return;
      if (speechSynthesis.speaking) { started = true; return; } // talking, but this engine sent no start event
      speechSynthesis.cancel(); finish();
    }, 3000);
    speechSynthesis.speak(u);
  });
}

// role: 'A' (usually female) or 'B' (usually male)
// Resolves true when the text was really played, false when the browser stayed silent.
export async function speak(text, { role = 'A', rate, signal } = {}) {
  const r = rate || settings().rate || 0.95;
  releaseMic(); // iOS: an open microphone makes the prompt quiet
  if (await playClip(text, role, r, signal)) return true;
  if (!support.tts) return false;
  const voices = await pickVoices();
  speechSynthesis.cancel();
  for (const part of splitForTts(text)) {
    if (signal?.aborted) return true;
    if (!(await speakOne(part, voices[role], r))) return false;
  }
  return true;
}

// lines: [{ speaker, text }], roles: { speakerName: 'A' | 'B' }
// Resolves false as soon as one line stays silent.
export async function speakScript(lines, roles = {}, { onLine = () => {}, signal } = {}) {
  let i = 0;
  for (const line of lines) {
    if (signal?.aborted) return true;
    onLine(i, line);
    if (!(await speak(line.text, { role: roles[line.speaker] || 'A', signal }))) return false;
    await wait(280, signal);
    i += 1;
  }
  onLine(-1, null);
  return true;
}

export function wait(ms, signal) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); resolve(); }, { once: true });
  });
}

// ------------------------------------------------------------ Beeps -------

let audioCtx = null;
function ctx() {
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function beep(freq = 880, ms = 160) {
  try {
    const c = ctx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + ms / 1000);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + ms / 1000 + 0.02);
  } catch { /* audio blocked; the visual cue is enough */ }
}

// ------------------------------------------------------- Microphone -------

let streamPromise = null;
let micStream = null; // the stream behind streamPromise, once it is open
let micAllowed = false;

// Computer only. One buyer (Dec 2026) had 7 checks in a row with a clear voice and no words while our
// recording was open; words came once the recording was dead. Probable cause, not proven: the recording
// blocks recognition or listens to another microphone. So after such a check the next one runs without
// a recording ('alone_try'); if that brings words, answers go the same way ('alone') until a reload.
let micMode = 'record';

export function nextMicMode(mode, { words, speech, started, error }) {
  if (mode === 'alone_try') return words ? 'alone' : 'record';
  if (mode === 'record' && !words && speech > 0.3 && started && !error) return 'alone_try';
  return mode;
}

// Call with the result of a microphone check. Returns the mode of the next check.
export function micChecked(res) {
  if (!IOS && !ASR_ALONE) micMode = nextMicMode(micMode, { words: !!res.transcript, speech: res.timing.speech, started: res.diag.started, error: res.diag.error });
  return micMode;
}

export function getMic() {
  if (!support.mic) return Promise.reject(new Error('Microphone access is not available in this browser.'));
  audioSession('play-and-record'); // before the request: in 'playback' mode iOS gives no microphone
  // A stream dies when the microphone is unplugged or its permission changes: ask for a new one.
  if (micStream?.getTracks().some((t) => t.readyState === 'ended')) streamPromise = null;
  if (!streamPromise) {
    micStream = null;
    const mine = streamPromise = navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    }).catch((err) => { streamPromise = null; throw err; });
    mine.then((s) => { micAllowed = true; if (streamPromise === mine) micStream = s; }, () => {});
  }
  return streamPromise;
}

// iOS keeps playback quiet while a microphone is open, so give it back after each answer.
// Android: recognition hears nothing while it is open.
function releaseMic(always = IOS || ASR_ALONE) {
  if (!always || !streamPromise) return;
  streamPromise.then((s) => s.getTracks().forEach((t) => t.stop())).catch(() => {});
  streamPromise = null;
  micStream = null;
  audioSession('playback');
}

export function micErrorMessage(err) {
  if (!err) return '';
  if (err.name === 'NotAllowedError') return 'Microphone permission was blocked. Allow it in the address bar and try again.';
  if (err.name === 'NotFoundError') return 'No microphone was found.';
  return err.message || 'The microphone could not be started.';
}

const FRAME_MS = 50;

// One recording session: audio file, loudness frames, and (optionally) a transcript.
export class Capture {
  constructor({ asr = true, check = false, onLevel = () => {}, onTranscript = () => {} } = {}) {
    this.useAsr = asr && support.asr;
    this.mode = ASR_ALONE ? 'android' : micMode === 'alone_try' && !check ? 'record' : micMode;
    this.alone = this.useAsr && this.mode !== 'record'; // recognition without a recording
    this.onLevel = onLevel;
    this.onTranscript = onTranscript;
    this.frames = [];
    this.chunks = [];
    this.finals = [];
    this.others = []; // for each of the finals: the other versions of it the recognizer sent
    this.confidences = [];
    this.interim = '';
    this.active = false;
  }

  async start() {
    audioSession('play-and-record');
    if (this.alone) {
      if (!micAllowed) await getMic(); // asks for permission; a refusal is reported like everywhere else
      if (streamPromise) { releaseMic(true); await wait(200); }
      this.active = true;
      await this.startAsr();
      this.startedAt = performance.now();
      return this;
    }
    const stream = await getMic();
    const c = ctx();
    this.source = c.createMediaStreamSource(stream);
    this.analyser = c.createAnalyser();
    this.analyser.fftSize = 1024;
    this.source.connect(this.analyser);
    const buf = new Float32Array(this.analyser.fftSize);
    this.startedAt = performance.now();
    this.sampler = setInterval(() => {
      this.analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      this.frames.push(rms);
      this.onLevel(rms);
    }, FRAME_MS);

    if (support.recorder) {
      try {
        this.recorder = new MediaRecorder(stream);
        this.recorder.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); };
        this.recorder.start();
      } catch { this.recorder = null; }
    }

    this.active = true;
    if (this.useAsr) {
      await this.startAsr();
      this.frames.length = 0; // the answer is timed from the beep, not from the wait before it
      this.startedAt = performance.now();
    }
    return this;
  }

  // Resolves when the browser is really listening: words said before that are lost, so the beep waits for it.
  startAsr() {
    let ready;
    const listening = new Promise((resolve) => { ready = resolve; });
    setTimeout(ready, 1500); // a browser that never reports the start must not hang the task
    const rec = new SR();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 5; // a browser may still send only one
    if (this.alone) {
      rec.onspeechstart = () => this.onLevel(0.08); // no loudness without a recording: the meter only shows "I hear you"
      rec.onspeechend = () => this.onLevel(0);
    }
    const others = (r) => Array.from(r).slice(1).map((a) => a.transcript.trim()).filter(Boolean);
    let from = this.finals.length; // where the current recognition session begins
    rec.onresult = (e) => {
      let interim = '';
      if (ASR_ALONE) {
        // Android repeats the phrase as it grows ("I", "I like", "I like tea"), each one marked final:
        // rebuild this session from the whole list and let the longer version replace the shorter.
        const list = [];
        const alts = [];
        for (const r of e.results) {
          const t = r[0].transcript.trim();
          if (!t) continue;
          const last = list.at(-1);
          if (last && t.toLowerCase().startsWith(last.toLowerCase())) list[list.length - 1] = t; else list.push(t);
          alts[list.length - 1] = others(r);
        }
        this.finals.length = from;
        this.finals.push(...list);
        this.others.length = from;
        this.others.push(...alts);
        this.seen = this.transcript() || this.seen;
        this.onTranscript(this.transcript());
        return;
      }
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          this.finals.push(r[0].transcript.trim());
          this.others[this.finals.length - 1] = others(r);
          if (r[0].confidence > 0) this.confidences.push(r[0].confidence);
        } else {
          interim += r[0].transcript;
        }
      }
      this.interim = interim.trim();
      this.seen = this.transcript() || this.seen;
      this.onTranscript(this.transcript());
    };
    rec.onstart = () => { this.asrStarted = true; ready(); };
    rec.onerror = (e) => {
      // 'no-speech' and 'aborted' are normal pauses; anything else is worth reporting.
      if (e.error !== 'no-speech' && e.error !== 'aborted') { this.asrError = e.error; this.asrErrors = (this.asrErrors || 0) + 1; }
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || this.asrErrors > 5) this.asrBlocked = true;
    };
    rec.onend = () => {
      // Chrome stops recognition after silence; restart while still recording.
      if (this.active && !this.asrBlocked) {
        // A session cut by a network hiccup never finalizes its interim words; keep them.
        if (this.interim) { this.finals.push(this.interim); this.interim = ''; }
        from = this.finals.length;
        try { rec.start(); } catch { /* already started */ }
      } else {
        this.asrOver = true;
        ready();
        this.asrEnded?.();
      }
    };
    this.rec = rec;
    try { rec.start(); } catch (err) { this.asrError = this.asrError || err.name || 'start-failed'; ready(); }
    return listening;
  }

  transcript() {
    return [...this.finals, this.interim].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  // The whole answer again, each time with one part in another version.
  alternatives() {
    return this.finals.flatMap((_, k) => (this.others[k] || []).map((t) => [...this.finals.slice(0, k), t, ...this.finals.slice(k + 1), this.interim].filter(Boolean).join(' ')));
  }

  async stop() {
    if (!this.active) return this.result;
    this.active = false;
    clearInterval(this.sampler);
    const duration = (performance.now() - this.startedAt) / 1000;
    try { this.source?.disconnect(); } catch { /* ignore */ }

    const recorded = new Promise((resolve) => {
      if (!this.recorder || this.recorder.state === 'inactive') return resolve(null);
      // Safari shows "Error" on a player whose blob has no type or the wrong one.
      const type = (this.recorder.mimeType || this.chunks[0]?.type || (IOS ? 'audio/mp4' : 'audio/webm')).split(';')[0];
      this.recorder.onstop = () => resolve(new Blob(this.chunks, { type }));
      setTimeout(() => resolve(null), 3000); // a recorder that never stops must not hang the task
      this.recorder.stop();
    });
    const asrDone = new Promise((resolve) => {
      if (!this.rec || this.asrOver) return resolve();
      this.asrEnded = resolve;
      try { this.rec.stop(); } catch { resolve(); }
      setTimeout(resolve, 4000); // slow connections deliver the last words late
    });

    const [raw] = await Promise.all([recorded, asrDone]);
    const blob = raw && raw.size > 500 ? raw : null; // an empty file would only show a broken player
    releaseMic();
    const conf = this.confidences.length
      ? this.confidences.reduce((a, b) => a + b, 0) / this.confidences.length
      : null;
    const transcript = this.transcript() || this.seen || ''; // an empty last result must not erase words already heard
    const timing = this.source ? analyzeFrames(this.frames) : {}; // no recording: pauses are unknown, not zero
    this.result = {
      blob,
      url: blob ? URL.createObjectURL(blob) : null,
      duration,
      transcript,
      alts: this.alternatives(),
      asr: this.useAsr && !this.asrBlocked,
      noRecording: this.alone && !ASR_ALONE,
      // There was a voice, but the browser could not reach its speech service: not the microphone, not the learner.
      noService: !transcript && this.asrError === 'network' && !(timing.speech <= 0.3),
      // For analytics only (no words): why recognition did or did not work.
      diag: { mode: this.mode, asr: this.useAsr, started: !!this.asrStarted, error: this.asrError || '', errors: this.asrErrors || 0, bytes: raw?.size || 0, mime: blob?.type || '', peak: Math.round(Math.max(0, ...this.frames) * 1000) / 1000 },
      confidence: conf,
      timing,
    };
    return this.result;
  }
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * p)));
  return sorted[i];
}

// Voice-activity analysis over RMS frames. Returns timing measures used by the
// fluency criterion: response latency, speaking time, pauses.
export function analyzeFrames(frames) {
  const n = frames.length;
  const sec = (k) => (k * FRAME_MS) / 1000;
  if (n < 4) return { total: sec(n), speech: 0, onset: null, pauses: 0, longPauses: 0, longestPause: 0, pauseRatio: 0, runs: 0 };
  const sorted = [...frames].sort((a, b) => a - b);
  const floor = percentile(sorted, 0.1);
  const loud = percentile(sorted, 0.9);
  const threshold = Math.max(0.01, Math.min(floor * 3, loud * 0.3));

  // Raw voice flags, then bridge gaps shorter than 200 ms (stops, short breaths).
  const voiced = frames.map((v) => v > threshold);
  const bridge = Math.round(200 / FRAME_MS);
  for (let i = 0; i < n; i++) {
    if (voiced[i]) continue;
    let j = i;
    while (j < n && !voiced[j]) j++;
    if (i > 0 && j < n && j - i <= bridge) for (let k = i; k < j; k++) voiced[k] = true;
    i = j;
  }

  const first = voiced.indexOf(true);
  const last = voiced.lastIndexOf(true);
  if (first < 0) return { total: sec(n), speech: 0, onset: null, pauses: 0, longPauses: 0, longestPause: 0, pauseRatio: 0, runs: 0, silent: true };

  let speechFrames = 0, pauses = 0, longPauses = 0, longest = 0, runs = 1, silentInSpan = 0;
  for (let i = first; i <= last; i++) {
    if (voiced[i]) { speechFrames++; continue; }
    let j = i;
    while (j <= last && !voiced[j]) j++;
    const len = sec(j - i);
    silentInSpan += j - i;
    if (len >= 0.4) { pauses++; runs++; }
    if (len >= 1.2) longPauses++;
    longest = Math.max(longest, len);
    i = j - 1;
  }
  const span = sec(last - first + 1);
  return {
    total: sec(n),
    onset: sec(first),
    span,
    speech: sec(speechFrames),
    pauses,
    longPauses,
    longestPause: Math.round(longest * 10) / 10,
    pauseRatio: span ? sec(silentInSpan) / span : 0,
    runs,
    meanRun: runs ? sec(speechFrames) / runs : 0,
  };
}
