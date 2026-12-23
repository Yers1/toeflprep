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
    if (!this.live) return;
    this.words.push(word);
    if (!world.lateMs) this.send(false);
  }
  send(final, text = this.words.join(' ')) {
    const r = [{ transcript: text, confidence: final ? 0.9 : 0 }];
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

const track = { stop() {} };
const node = { connect() { return node; }, disconnect() {}, start() {}, stop() {}, frequency: {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, getFloatTimeDomainData() {} };
class FakeCtx { state = 'running'; currentTime = 0; destination = node; createMediaStreamSource() { return node; } createAnalyser() { return { ...node, fftSize: 0 }; } createOscillator() { return node; } createGain() { return node; } }
globalThis.window = { SpeechRecognition: FakeSR, AudioContext: FakeCtx, addEventListener() {} };
globalThis.document = { addEventListener() {} };
const browser = (userAgent) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent, platform: '', maxTouchPoints: 0, mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track] }) } } });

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
// An unheard sentence: left out in practice, 0 in a test.
const { repeat } = await import('../src/tasks/speaking.js');
const item = { sentences: ['I like tea.', 'I like milk.'] };
const answers = [{ transcript: 'I like tea' }, { transcript: '' }];
assert.equal(repeat.assess(item, answers, { practice: true }).overall, 5);
assert.equal(repeat.assess(item, answers).overall, 2.5);
assert.equal(repeat.assess(item, [null, null], { practice: true }).overall, null);
if (bad) process.exit(1);
console.log('Speech checks OK');
