// Speech capture against a fake recognizer: words spoken by a person must never come back as an empty answer.
// The fake hears a word only while it is listening, like a browser. It is a model, not a real phone.
import assert from 'node:assert/strict';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let world; // how the recognizer behaves in the current case

class FakeSR {
  start() {
    if (this.on) throw new DOMException('already started', 'InvalidStateError');
    this.on = true; this.words = []; this.live = false;
    world.sessions = (world.sessions || 0) + 1;
    if (world.error) { setTimeout(() => { this.onerror?.({ error: world.error }); this.end(); }, 5); return; }
    setTimeout(() => { if (!this.on) return; this.live = true; world.listening = this; this.onstart?.(); }, world.startMs ?? 20);
  }
  hear(word) {
    if (!this.live || (world.blockedByMic && openMics)) return;
    this.words.push(word);
    if (!world.lateMs) this.send(false);
  }
  send(final, text = this.words.join(' ')) {
    const r = [{ transcript: text, confidence: final ? 0.9 : 0 }, ...(text && world.alt ? [{ transcript: text.replace(...world.alt), confidence: 0.5 }] : [])];
    r.isFinal = final;
    this.onresult?.({ resultIndex: 0, results: [r] });
  }
  end() { this.on = false; this.live = false; this.onend?.(); }
  stop() {
    if (!this.on) return;
    this.live = false;
    setTimeout(() => { if (this.words.length) this.send(true, world.emptyFinal ? '' : undefined); this.end(); }, world.lateMs ?? 20);
  }
  cut() { this.end(); } // the browser ends the session by itself, without a final result
}

let openMics = 0, asked = 0;
const newTrack = () => { openMics++; asked++; return { readyState: 'live', stop() { if (this.readyState === 'live') openMics--; this.readyState = 'ended'; } }; };
const newStream = () => { const t = [newTrack()]; return { getTracks: () => t }; };
const node = { connect() { return node; }, disconnect() {}, start() {}, stop() {}, frequency: {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, getFloatTimeDomainData(buf) { buf.fill(world.loud ? 0.2 : 0); } };
class FakeCtx { state = 'running'; currentTime = 0; destination = node; createMediaStreamSource() { return node; } createAnalyser() { return { ...node, fftSize: 0 }; } createOscillator() { return node; } createGain() { return node; } }
globalThis.window = { SpeechRecognition: FakeSR, AudioContext: FakeCtx, addEventListener() {} };
globalThis.document = { addEventListener() {} };
const browser = (userAgent) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent, platform: '', maxTouchPoints: 0, mediaDevices: { getUserMedia: async () => newStream() } } });

browser('Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/143.0.0.0 Mobile');
const android = await import('../src/core/audio.js?android');
browser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0');
const desktop = await import('../src/core/audio.js?desktop');

const say = async (...words) => { for (const w of words) { world.listening?.hear(w); await sleep(15); } };
const cases = {
  'plain answer': [{}, async () => say('I', 'like', 'tea'), 'I like tea'],
  'speaks right after the beep, recognizer slow to start': [{ startMs: 400 }, async () => say('I', 'like', 'tea'), 'I like tea'],
  'words arrive a second after the stop': [{ lateMs: 1000 }, async () => say('I', 'like', 'tea'), 'I like tea'],
  'the last result comes back empty': [{ emptyFinal: true }, async () => say('I', 'like', 'tea'), 'I like tea'],
  'recognition restarts in the middle': [{}, async () => { await say('I', 'like'); world.listening.cut(); await sleep(60); await say('green', 'tea'); }, 'I like green tea'],
  'silence stays empty': [{}, async () => sleep(50), ''],
};
let bad = 0;
for (const [who, { Capture }] of Object.entries({ android, desktop })) {
  for (const [name, [w, speak, want]] of Object.entries(cases)) {
    world = { ...w };
    const cap = await new Capture().start(); // the beep sounds when start() is done
    await speak();
    const got = (await cap.stop()).transcript;
    try { assert.equal(got, want); } catch { bad++; console.error(`FAIL ${who}: ${name}: "${got}" instead of "${want}"`); }
  }
  world = { error: 'service-not-allowed' };
  const cap = await new Capture().start();
  await sleep(40);
  const t = Date.now();
  const res = await cap.stop();
  try { assert.equal(res.asr, false); assert.ok(Date.now() - t < 1000, `stop took ${Date.now() - t} ms`); } catch (e) { bad++; console.error(`FAIL ${who}: recognition refused: ${e.message.split('\n')[0]}`); }
}
// Other versions of the answer reach the score, also after a restart in the middle.
for (const { Capture } of [android, desktop]) {
  world = { alt: ['will', 'we'] };
  const cap = await new Capture().start();
  await say('after', 'that'); world.listening.cut(); await sleep(60); await say('will', 'leave');
  const res = await cap.stop();
  assert.equal(res.transcript, 'after that will leave');
  assert.ok(res.alts.includes('after that we leave'), res.alts.join(' | '));
}
// Which way the next microphone check goes (computer).
const next = desktop.nextMicMode;
const check = { words: false, speech: 1.5, started: true, error: '' };
assert.equal(next('record', check), 'alone_try', 'voice, no words');
assert.equal(next('record', { ...check, speech: 0 }), 'record', 'silence, no words');
assert.equal(next('record', { ...check, words: true }), 'record', 'words');
assert.equal(next('record', { ...check, error: 'network' }), 'record', 'an error is another problem');
assert.equal(next('alone_try', { ...check, words: true }), 'alone', 'words without a recording');
assert.equal(next('alone_try', check), 'record', 'no words either way');
assert.equal(next('alone', check), 'alone', 'stays until a reload');

// The buyer's case, whole: an open recording blocks recognition.
const listen = async (mod, opts, speak = true) => {
  const cap = await new mod.Capture(opts).start();
  if (speak) await say('I', 'am', 'ready');
  await sleep(500);
  return cap.stop();
};
world = { loud: true, blockedByMic: true };
let r = await listen(desktop, { check: true });
assert.deepEqual([r.transcript, r.diag.mode, desktop.micChecked(r)], ['', 'record', 'alone_try']);
r = await listen(desktop, {}); // "Start anyway": an answer is never the experiment
assert.equal(r.diag.mode, 'record');
r = await listen(desktop, { check: true });
assert.deepEqual([r.transcript, r.diag.mode, r.noRecording, r.timing.longPauses, desktop.micChecked(r)], ['I am ready', 'alone_try', true, undefined, 'alone']);
r = await listen(desktop, {});
assert.deepEqual([r.transcript, r.diag.mode, r.noRecording], ['I am ready', 'alone', true]);

// Another buyer (Dec 2026): a clear voice, and the browser never reaches its speech service.
const net = await import('../src/core/audio.js?net');
for (const [w, want] of [[{ loud: true, error: 'network' }, true], [{ loud: false, error: 'network' }, false], [{ loud: true }, false]]) {
  world = w;
  r = await listen(net, {}, false);
  assert.equal(r.noService, want, JSON.stringify(w));
}

// Almaty, Edge, 29 Dec 2026: the service dropped out in two answers of four, 20 seconds of voice each, and they counted as 0.
// Such an answer is left out of the average, in practice and in a test. Silence still counts as 0, as on the real test.
{
  const { interview, repeat } = await import('../src/tasks/speaking.js');
  const { scoreTest, productiveBlocks } = await import('../src/core/testmodel.js');
  const { TESTS } = await import('../content/tests.js');
  const said = { transcript: 'I think parks are important because people can rest there. For example, my family walks in a park every weekend.' };
  const lost = { transcript: '', noService: true }, silent = { transcript: '' };
  const blocks = productiveBlocks(TESTS[0], 'speaking');
  const iv = blocks.find((b) => b.task === 'speaking_interview').item, rep = blocks.find((b) => b.task === 'speaking_repeat').item;
  const only = interview.assessOne(iv.questions[0], said).overall;
  assert.equal(interview.assess(iv, [said, lost, lost, lost]).overall, only, 'interview: a lost answer is not counted');
  assert.ok(interview.assess(iv, [said, silent, silent, silent]).overall < only, 'interview: silence counts as 0');
  assert.equal(interview.assess(iv, [lost, lost, lost, lost]).overall, null, 'interview: nothing but lost answers is no score');
  const perfect = rep.sentences.map((s) => ({ transcript: s }));
  assert.equal(repeat.assess(rep, [...perfect.slice(0, -1), lost]).overall, 5, 'repeat in a test: a lost sentence is not counted');
  assert.ok(repeat.assess(rep, [...perfect.slice(0, -1), silent]).overall < 5, 'repeat in a test: silence counts as 0');
  const section = (last) => {
    const detail = { sections: ['speaking'], responses: {}, assess: {} };
    for (const { ref, task, item } of blocks) {
      detail.responses[ref] = task === 'speaking_repeat' ? [...perfect.slice(0, -1), last] : [said, last, last, last];
      detail.assess[ref] = { items: (task === 'speaking_repeat' ? repeat : interview).assess(item, detail.responses[ref]).items };
    }
    return scoreTest(TESTS[0], detail).sections.speaking;
  };
  assert.equal(section(lost).items, rep.sentences.length, 'test report: lost answers are not counted');
  assert.ok(section(silent).avg < section(lost).avg, 'test report: silence counts as 0');
}

// The microphone was unplugged: the next answer gets a new stream, a living one is kept.
browser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0');
const dead = await import('../src/core/audio.js?dead');
world = { loud: true };
const s1 = await dead.getMic();
const before = asked;
assert.equal(await dead.getMic(), s1);
assert.equal(asked, before);
s1.getTracks()[0].stop();
const [s2, s3] = await Promise.all([dead.getMic(), dead.getMic()]);
assert.ok(s2 !== s1 && s2 === s3 && asked === before + 1, 'one new stream');
r = await listen(dead, {});
assert.ok(r.timing.speech > 0.3 && r.diag.mode === 'record');

// Android and iPhone never change their way.
r = await listen(android, { check: true }, false);
assert.deepEqual([r.diag.mode, r.noRecording, android.micChecked({ ...r, timing: { speech: 2 } })], ['android', false, 'record']);
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { ...navigator, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' } });
const iphone = await import('../src/core/audio.js?iphone');
assert.equal(iphone.micChecked({ transcript: '', timing: { speech: 2 }, diag: { started: true, error: '' } }), 'record');

// An unheard sentence: left out in practice, 0 in a test.
const { repeat } = await import('../src/tasks/speaking.js');
const item = { sentences: ['I like tea.', 'I like milk.'] };
const answers = [{ transcript: 'I like tea' }, { transcript: '' }];
assert.equal(repeat.assess(item, answers, { practice: true }).overall, 5);
assert.equal(repeat.assess(item, answers).overall, 2.5);
assert.equal(repeat.assess(item, [null, null], { practice: true }).overall, null);
if (bad) process.exit(1);
console.log('Speech checks OK');
