// Sound for every scene. A cue is [moment, sound, loudness, speed, extra]; the sound is
// started early enough for its loudest point (SYNC) to fall on that moment.
import { SCENES } from './fx.js';

const SYNC = { hop: .09, leap: .2, slow: .4, flap: .06, suck: 1.2, rise: 1.08, cymbal: 2.5, dragon: .55, roar2: .13, implode: .48, blaze: .1, blaze2: .12 };
const hit = (t, big) => [[t, 'thud', .7 + big * .3], [t, 'ignite', .8], [t, 'blaze', .55, 1.05 - big * .25], [t, 'boomhit', .25 + big * .6]];
const CUES = [
  () => [[1.1, 'hop', .5, .9], [1.5, 'hop', .55, 1.02], [1.95, 'leap', .7], ...hit(2.27, 0), [2.35, 'crackle', .5]],
  () => [[2.15, 'suck', .9], [1.75, 'slow', .5, .8], [1.2, 'hop', .25, .7], [1.5, 'hop', .3, .85], [1.75, 'hop', .35, 1], [1.95, 'hop', .4, 1.2], ...hit(2.15, .2), [2.75, 'slow', .75, .62], [3.1, 'slow', .4, .5]],
  () => [[1.0, 'hop', .5], [1.05, 'anvil1', .8], [1.05, 'heavy', .7], [1.5, 'hop', .55], [1.55, 'anvil2', .8, .97], [1.55, 'heavy', .8, .9], [2.03, 'leap', .6], [2.1, 'anvil2', 1, .86], [2.1, 'anvil1', .6, .5], [2.1, 'thud', 1], [2.1, 'crackle', .5, 1.3], [2.45, 'hop', .4, .8], [2.68, 'ignite', .8], [2.68, 'blaze', .5]],
  () => [[.9, 'rumble', .8, 1, { dur: 1 }], [1.1, 'crumble', .5, .8], [1.5, 'crumble', .6, .9], [1.85, 'rise', .5, 1.1], [1.85, 'boom', 1], [1.85, 'bang', .6, .9], [1.85, 'jet', .85, .95, { dur: 1.8, out: .9 }], [1.9, 'torch', .6, .7], [2.4, 'blaze2', .6, .8], [3.4, 'blaze', .4, .9]],
  () => [[.98, 'fall', .6, .85], [1.72, 'slow', .9, .75], [1.2, 'jet', .5, 1.3, { dur: .55, in: .4, out: .05 }], [1.72, 'bang', .95, .85], [1.72, 'boom', 1], [1.74, 'metal', .4, .8], [1.85, 'debris', .7, .9], [2.2, 'debris', .4, .7], [2.35, 'crumble', .35, 1.1], [1.8, 'blaze', .5, .85], [2.02, 'metal', .7, 1.5], [2.02, 'crack', .8, 1.5], [2.18, 'metal', .5, 1.8], [2.18, 'crack2', .7, 1.5], [2.34, 'crack', .6, 1.9]],
  () => [[.75, 'rumble', .4, .8], [1, 'crack', .6, 1.1], [1, 'arc', .3, 1.3], [1.4, 'crack2', .7], [1.4, 'arc', .35, 1.1], [1.95, 'thunder', 1], [1.95, 'crack', .8, .85], [1.95, 'boom', .7], [2.02, 'ignite', .7], [2.45, 'arc', .28, 1.5, { dur: .7 }], [3, 'arc', .22, 1.7, { dur: .7 }], [3.5, 'arc', .15, 1.6, { dur: .5 }], [2.3, 'crumble', .45, 1.9], [2.8, 'crack2', .2, 2], [3.2, 'crumble', .3, 2.2]],
  () => [[.5, 'crumble', .7, .6], [.75, 'rumble', 1, .9, { dur: 1.2 }], [1.1, 'boil', .5, .6, { dur: .9 }], [1.5, 'crumble', .6, .8], [1.8, 'bang', 1, .8], [1.8, 'boom', 1, .9], [1.85, 'jet', .75, .55, { dur: 2.1, out: 1 }], [1.95, 'torch', .5, .5], [2.1, 'debris', .5, .7], [2.18, 'thud', .9, .8], [2.42, 'thud', .7, 1], [3, 'thud', .5, 1.3], [2.35, 'rumble', .7, .6, { dur: 1.9, in: .5, out: .8 }], [2.4, 'boil', .95, .5, { dur: 2.7, in: .4, out: .8 }], [4.2, 'slow', .8, .45], [4.55, 'ignite', .9], [4.6, 'blaze', .75, .8], [4.6, 'boomhit', .5]],
  () => [[2.08, 'suck', 1, .85], [2.08, 'rise', .6, .8], [1, 'rumble', .5, .7, { dur: 1.08, out: .02 }], [2.06, 'implode', .6], [2.25, 'boom', 1, .85], [2.25, 'bang', 1, .7], [2.25, 'shock', .7, .8], [2.25, 'sub', .9], [2.5, 'slow', .5, .5], [2.7, 'blaze', .5, .7]],
  () => [[-2, 'growl', .42], [.85, 'dragon', 1.25], [1.05, 'slow', .5, .7], [1.35, 'slow', .45, .85], [1.7, 'flap', .4, .6], [2, 'slow', .4, .75], [2.3, 'flap', .4, .55], [2.55, 'roar2', .75, .62], [2.9, 'slow', .9, .95], [2.95, 'bang', .8, .85], [2.95, 'boom', 1], [2.95, 'ignite', .7], [3.05, 'blaze2', .6, .7], [-1.75, 'slow', .5, .5], [-1.05, 'slow', .55, .35], [.02, 'slow', 1, 1.5], [.05, 'metal', .8, 1.3], [.05, 'crack', .5, 1.7]],
  () => [[.8, 'ignite', .5], [1.55, 'cymbal', .45, 2], [1.1, 'rumble', .4, 1, { dur: .5 }], [1.55, 'boom', 1], [1.55, 'blaze', .8, .75], [1.55, 'bang', .45, .8], [1.75, 'flap', .6, .5], [2.72, 'flap', .8, .45], [2.72, 'boomhit', .8], [2.72, 'slow', .5, .6], [3.5, 'flap', .5, .45], [3.95, 'blaze2', .5, .8], [-2.15, 'flap', .5, 1.5], [-1.2, 'flap', .5, 1.3], [-.5, 'flap', .6, .9], [.1, 'slow', .9, .55], [.4, 'slow', .6, .7]],
];
CUES.award = () => [[.33, 'anvil2', .8, .95], [.33, 'anvil1', .5, .55], [.33, 'thud', .9], [.33, 'boomhit', .6], [.36, 'blaze', .5, 1.1], [.3, 'hop', .4, .8], [.5, 'crackle', .35]];
CUES.daily = (l) => [[.95, 'leap', .65], ...hit(1.2, l / 9)];
// when the flame starts to burn, its quiet crackle goes on under everything
const LIT = { 0: 2.27, 1: 2.15, 2: 2.68, 3: 1.85, 4: 1.72, 5: 1.95, 6: 4.6, 7: 2.25, 8: 2.95, 9: 1.55, daily: 1.2, award: .4 };

// The tune of 6climb: one melody that climbs the stairs, every level adds instruments.
// Composed for the site on the CC0 samples of VSCO 2 CE, see assets/sfx/SOURCES.md.
const tune = (scene, level) => (scene === 'daily' ? `day-${[0, 0, 1, 1, 1, 2, 3, 3, 3, 3][level]}` : scene === 'award' ? 'award' : `theme-${scene}`);

const files = {}; // name -> bytes; only what a scene needs is downloaded
const bytes = (f) => (files[f] ??= fetch(new URL(`../../assets/sfx/${f}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`${f}.mp3: ${r.status}`); return r.arrayBuffer(); }).catch((e) => { delete files[f]; throw e; }));
export const buffers = async (ctx, { scene, level }) => Object.fromEntries(await Promise.all([...new Set([...CUES[scene](level).map((c) => c[1]), 'fire', tune(scene, level)])].map(async (f) => [f, await ctx.decodeAudioData((await bytes(f)).slice(0))])));

export function schedule(ctx, bufs, out, { scene, level, at, length }) {
  const bus = ctx.createGain(), lim = ctx.createDynamicsCompressor(), vol = ctx.createGain();
  bus.gain.value = .95; vol.gain.value = .72; // the limiter lets the first milliseconds of a blow through
  bus.connect(lim).connect(vol).connect(out);
  const now = Math.max(at, ctx.currentTime), pre = SCENES[scene].pre || 0; // joined in the middle: what is already over stays silent
  const put = (time, name, gain, rate = 1, { dur, in: fi = 0, out: fo = .12, loop } = {}) => {
    let start = at + pre + time - (SYNC[name] || 0) / rate, offset = 0;
    if (start < now) { offset = (now - start) * rate; start = now; if (!loop && offset > bufs[name].duration) return; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufs[name]; s.playbackRate.value = rate; s.loop = !!loop;
    g.gain.setValueAtTime(fi ? .0001 : gain, start); if (fi) g.gain.linearRampToValueAtTime(gain, start + fi);
    if (dur) { g.gain.setValueAtTime(gain, Math.max(start + fi, start + dur - fo)); g.gain.linearRampToValueAtTime(.0001, start + dur); }
    s.connect(g).connect(bus); s.start(start, offset); if (dur) s.stop(start + dur + .02);
  };
  CUES[scene](level).forEach((c) => put(...c));
  put(LIT[scene], 'fire', .1 + level * .012, 1.12 - level * .03, { loop: true, in: .4, dur: length - pre - LIT[scene], out: 1.2 });
  put(-pre, tune(scene, level), .76);
  return () => { bus.gain.setTargetAtTime(0, ctx.currentTime, .03); setTimeout(() => vol.disconnect(), 250); };
}

const KEY = 'tp3:sound';
export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export const setSound = (on) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } };

// Gets a scene ready and returns its start function, or null when there can be no sound now:
// switched off, a slow network, or the browser still waits for the first tap.
let live, stop;
const ready = {};
const late = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
export async function prepare(what) {
  hush();
  if (!soundOn()) return null;
  try {
    live ??= new (window.AudioContext || window.webkitAudioContext)();
    const key = `${what.scene}/${what.level}`;
    const loading = (ready[key] ??= buffers(live, what)); // decoded once: the tap comes after
    loading.catch(() => { delete ready[key]; });
    if (await blocked()) return null;
    await Promise.race([loading, late(2500)]);
    return (from = 0) => {
      hush(); let off; const at = live.currentTime + .02 - from; stop = () => { off = true; };
      loading.then((bufs) => { if (!off) stop = schedule(live, bufs, live.destination, { ...what, at, length: 14 }); }, () => {}); // a slow phone: the sound joins when it is ready
    };
  } catch (err) { console.warn('Sound:', err.message); return null; }
}
export async function blocked() {
  if (!live) return false; // no sound in this browser at all
  await Promise.race([live.resume(), late(200)]);
  return live.state !== 'running';
}
export function hush() { stop?.(); stop = null; }
