// The footer of #/pro: blue mountains printed in dots, a mint flag on the top.
// The styles travel with the markup, as in pro.js: an old tab keeps its old app.css.
import { html, raw } from '../core/ui.js';

const COLS = [
  ['Reading', [['Complete the Words', '/toefl-2026/complete-the-words'], ['Read in Daily Life', '/toefl-2026/read-in-daily-life'], ['Academic Passage', '/toefl-2026/read-an-academic-passage']]],
  ['Listening', [['Choose a Response', '/toefl-2026/listen-and-choose-a-response'], ['Conversation', '/toefl-2026/listen-to-a-conversation'], ['Announcement', '/toefl-2026/listen-to-an-announcement'], ['Academic Talk', '/toefl-2026/listen-to-an-academic-talk']]],
  ['Writing', [['Build a Sentence', '/toefl-2026/build-a-sentence'], ['Write an Email', '/toefl-2026/write-an-email'], ['Academic Discussion', '/toefl-2026/academic-discussion']]],
  ['Speaking', [['Listen and Repeat', '/toefl-2026/listen-and-repeat'], ['Take an Interview', '/toefl-2026/take-an-interview']]],
  ['TOEFL 2026', [['Test format', '/toefl-2026'], ['Free practice test', '/toefl-2026/practice-test'], ['Score scale', '/toefl-2026/score-scale'], ['hello@6climb.com', 'mailto:hello@6climb.com']]],
];
const STYLE = `<style>
body:has(.pro-foot) .footer { display: none; }
.pro-foot { margin-top: 2.5rem; border-radius: 26px; overflow: hidden; background: #eef4fc; color: #031f42; }
.pf-in { padding: clamp(28px, 4.5vw, 52px) clamp(20px, 4vw, 44px) 0; }
.pf-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px 24px; margin-bottom: 30px; }
.pf-top h2 { margin: 0; color: inherit; font-size: clamp(2rem, 4.6vw, 3.3rem); font-weight: 800; letter-spacing: -.04em; line-height: 1.05; }
.pf-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(148px, 1fr)); gap: 22px 18px; }
.pf-cols h3 { margin: 0 0 2px; color: inherit; font-size: 1rem; font-weight: 800; }
.pro-foot a:not(.btn) { display: flex; align-items: center; min-height: 44px; padding: 4px 0; line-height: 1.25; color: inherit; font-weight: 600; font-size: .96rem; text-decoration: none; }
.pro-foot a:not(.btn):hover { text-decoration: underline; text-underline-offset: 4px; }
.pro-ridge { display: block; width: 100%; height: clamp(220px, 28vw, 340px); margin-top: 10px; image-rendering: pixelated; }
.pf-low { margin-top: -1px; padding: 10px clamp(20px, 4vw, 44px) 24px; background: #031f42; color: #fff; }
.pf-low nav { display: flex; flex-wrap: wrap; gap: 0 22px; }
.pf-low p { margin: 8px 0 0; font-size: .86rem; line-height: 1.5; color: #c9d6e8; }
.pro-foot .pf-low p a { display: inline; min-height: 0; font-size: inherit; text-decoration: underline; }
@media (max-width: 720px) { .pf-top .js-jump { display: none; } } /* the buy bar is on the screen already */
@media (max-width: 480px) { .pf-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); } .pf-top .btn { width: 100%; } }
</style>`;

// A visitor gets the buy button here, a Pro member the next task.
export const proFoot = (isPro) => html`${raw(STYLE)}<footer class="pro-foot">
  <div class="pf-in">
    <div class="pf-top"><h2>Go one task higher</h2>${isPro ? html`<a class="btn pro-cta" href="#/practice">Do today’s task</a>` : html`<button class="btn pro-cta js-jump" type="button">Get Pro · $2.99</button>`}</div>
    <nav class="pf-cols" aria-label="TOEFL tasks">${COLS.map(([h, links]) => html`<div><h3>${h}</h3>${links.map(([t, to]) => html`<a href="${to}">${t}</a>`)}</div>`)}</nav>
  </div>
  <canvas class="pro-ridge" aria-hidden="true"></canvas>
  <div class="pf-low">
    <nav aria-label="Contacts"><a href="#/feedback">Feedback form</a><a href="https://t.me/sixclimb">Telegram</a><a href="https://www.instagram.com/6climb.toefl/">Instagram</a><a href="https://www.tiktok.com/@6climb">TikTok</a><a href="https://www.youtube.com/@6climb">YouTube</a></nav>
    <p>Independent practice tool. Not affiliated with or endorsed by ETS. TOEFL and TOEFL iBT are registered trademarks of ETS. Scores shown here are practice estimates, not official scores. <a href="/privacy">Privacy</a></p>
  </div>
</footer>`;

export function drawRidge(root) {
  // ridges in ordered dither: every pixel is either ink or paper
  const cv = root.querySelector('.pro-ridge'), B = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = [[185,208,238],[146,180,224],[101,146,205],[56,106,174],[22,66,128],[3,31,66]];
  const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i + s) * (1 - u) + hash(i + 1 + s) * u; };
  const fbm = (x, s) => 1 - Math.abs(noise(x, s) * 2 - 1) * .62 - Math.abs(noise(x * 2.1, s + 40) * 2 - 1) * .25 - Math.abs(noise(x * 5.3, s + 80) * 2 - 1) * .09 - noise(x * 13, s + 9) * .03;
  const paint = (k) => {
    const W = Math.round(cv.offsetWidth / 2), H = Math.round(cv.offsetHeight / 2); if (!W) return; cv.width = W; cv.height = H; const c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data;
    const peak = W * (W < 300 ? .5 : .66), tops = INK.map((_, r) => Float32Array.from({ length: W }, (_, x) => {
      let y = H * (.34 + r * .125) - (fbm(x / (150 - r * 9) + r * 7.3, r * 13 + 3) - .5) * H * (.52 - r * .045);
      if (r === 2) { const q = Math.abs(x - peak); y = Math.min(y, H * .17 + q * (.62 + .1 * Math.sin(q * .21)) + 4 * noise(x * .22, 5)); }
      return y + (1 - k) * H * (.25 + r * .12); }));
    for (let x = 0; x < W; x++) for (let r = 0; r < 6; r++) { const slope = tops[r][Math.min(W - 1, x + 11)] - tops[r][Math.max(0, x - 11)];
      for (let y = Math.max(0, tops[r][x] | 0); y < H; y++) { const dep = (y - tops[r][x]) / (H * .30), lit = .17 - Math.max(-1, Math.min(1, slope / 9)) * .15, mist = r === 5 ? 1 - lit * .5 + dep : 1 - lit - Math.max(0, dep - .12) * 1.05, on = mist * 16 > B[(y & 3) * 4 + (x & 3)] + .5; const i = (y * W + x) * 4, C = on ? INK[r] : r === 5 ? INK[4] : [238 - r * 9, 244 - r * 6, 252 - r * 2]; d[i] = C[0]; d[i + 1] = C[1]; d[i + 2] = C[2]; d[i + 3] = 255; } }
    c.putImageData(im, 0, 0); const px = Math.round(peak), py = Math.round(tops[2][px]); c.fillStyle = '#031f42'; c.fillRect(px, py - 22, 2, 24); c.fillStyle = '#00c9ae'; c.beginPath(); c.moveTo(px + 2, py - 22); c.lineTo(px + 19, py - 16.5); c.lineTo(px + 2, py - 11); c.fill();
  };
  let raf; const rise = () => { const t0 = performance.now(), f = (t) => { const k = Math.min(1, (t - t0) / 1100); paint(1 - Math.pow(1 - k, 3)); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  paint(1); let seen = calm; const io = new IntersectionObserver((e) => { if (e[0].isIntersecting && !seen) { seen = true; rise(); } }, { threshold: .3 }); io.observe(cv);
  const ro = new ResizeObserver(() => paint(1)); ro.observe(cv);
}
