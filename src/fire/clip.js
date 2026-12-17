// Files for stories: a scene as a 9:16 video with sound, an award as a 9:16 picture.
import { Show, SCENES } from './fx.js';
import { buffers, schedule } from './sound.js';

const W = 405, H = 720, DPR = 1080 / W, FONT = 'Manrope, system-ui, sans-serif';
const named = (blob, name) => new File([blob], name, { type: blob.type.split(';')[0] });
const png = (cv) => new Promise((ok) => cv.toBlob((b) => ok(named(b, '6climb.png')), 'image/png'));

// Draws and encodes frame by frame, so a slow phone waits longer but loses no frames and no sync.
export async function clip(what, progress = () => {}, off = () => false) {
  const cv = document.createElement('canvas'), show = new Show(cv, { w: W, h: H, dpr: DPR });
  const pre = SCENES[what.scene].pre || 0, length = SCENES[what.scene].length + pre, FPS = 30, RATE = 48000;
  const video = { codec: 'avc1.640028', width: cv.width = W * DPR, height: cv.height = H * DPR, bitrate: 8e6, framerate: FPS };
  const audio = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 128e3 };
  show.manual = true;
  const can = (E, c) => E ? E.isConfigSupported(c).then((r) => r.supported, () => false) : false;
  if (!(await can(window.VideoEncoder, video))) { // no video here: a picture of the last moment
    show.play(what); show.skip(length - pre - .6);
    const pic = await png(cv); show.stop(); return pic;
  }
  const sound = await can(window.AudioEncoder, audio), { Muxer, ArrayBufferTarget } = await import('./mp4-muxer.js');
  const mux = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: video.width, height: video.height, frameRate: FPS }, ...(sound && { audio: { codec: 'aac', sampleRate: RATE, numberOfChannels: 2 } }) });
  let broken; const error = (e) => { broken = e; };
  if (sound) {
    const room = new OfflineAudioContext(2, length * RATE, RATE);
    schedule(room, await buffers(room, what), room.destination, { ...what, at: 0, length });
    const pcm = await room.startRendering(), enc = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error }); enc.configure(audio);
    for (let i = 0, n = RATE / 10; i < pcm.length; i += n) {
      const k = Math.min(n, pcm.length - i), data = new Float32Array(k * 2); data.set(pcm.getChannelData(0).subarray(i, i + k)); data.set(pcm.getChannelData(1).subarray(i, i + k), k);
      const a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: k, numberOfChannels: 2, timestamp: i / RATE * 1e6, data }); enc.encode(a); a.close();
    }
    await enc.flush(); enc.close();
  }
  const enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error }); enc.configure(video);
  show.play(what);
  for (let i = 0, n = Math.round(length * FPS); i < n; i++) {
    show.advance(1 / 60); show.advance(1 / 60);
    const f = new VideoFrame(cv, { timestamp: i / FPS * 1e6, duration: 1e6 / FPS }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close();
    progress((i + 1) / n);
    do await new Promise((ok) => setTimeout(ok)); while (enc.encodeQueueSize > 3 && !broken);
    if (broken) throw broken;
    if (off()) { enc.close(); show.stop(); return null; } // the learner closed the window
  }
  await enc.flush(); enc.close(); mux.finalize(); show.stop();
  return named(new Blob([mux.target.buffer], { type: 'video/mp4' }), '6climb-streak.mp4');
}

export async function card(svg, name, text) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = W * DPR; cv.height = H * DPR; c.scale(DPR, DPR);
  c.fillStyle = '#031f42'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) { c.fillStyle = i === 6 ? '#00e2c5' : `rgba(47,116,204,${.12 + i * .1})`; const h = 56 + i * 15; c.fillRect(i * W / 7, H - h, W / 7 + .5, h); }
  const k = 2.5, w = 120 * k, x0 = (W - w) / 2, y0 = 130, copy = svg.cloneNode(true), words = [...copy.querySelectorAll('text')];
  words.forEach((t) => t.remove()); // an SVG picture cannot see the page font, so the numbers are drawn after it
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', w); copy.setAttribute('height', 132 * k);
  const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`; await img.decode();
  c.drawImage(img, x0, y0, w, 132 * k);
  c.textAlign = 'center';
  words.forEach((t) => { const at = (a) => +t.getAttribute(a); c.fillStyle = t.getAttribute('fill') || '#000'; c.font = `800 ${(parseFloat(t.style.fontSize || t.getAttribute('font-size')) || 30) * k}px ${FONT}`; c.letterSpacing = '-.04em'; c.fillText(t.textContent, x0 + at('x') * k, y0 + at('y') * k); });
  c.letterSpacing = '0px'; c.fillStyle = '#fff'; c.font = `800 36px ${FONT}`; c.fillText(name, W / 2, 506);
  c.fillStyle = '#b9cbe4'; c.font = `500 19px ${FONT}`; c.fillText(text, W / 2, 538);
  c.fillStyle = '#fff'; c.font = `800 21px ${FONT}`; c.fillText('6climb.com', W / 2, 92);
  return png(cv);
}
