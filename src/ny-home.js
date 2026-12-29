// Home in the app till 13 Jan: snow lies on the cards and slides off when touched, a snowman looks out from behind the first one.
// After the holidays: delete with styles/ny.css and the line in views/home.js.
const MAN = `<img src="${new URL('../assets/ny/snowman.svg', import.meta.url)}" alt="" width="300" height="420">`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export default function snowOn(page) {
  const cv = document.createElement('canvas'), man = document.createElement('div'), x = cv.getContext('2d');
  cv.className = 'ny-snow'; man.className = 'ny-man'; cv.setAttribute('aria-hidden', 'true'); man.innerHTML = MAN; page.append(man, cv);
  let caps = [], bits = [], raf = 0, W = 0, H = 0;
  const cards = () => [...page.querySelectorAll('.card')].filter((el) => !el.parentElement.closest('.card') && el.offsetWidth);
  // how high the snow lies: a few long waves, never a regular one
  const rest = (c, i) => {
    const at = (q) => { const v = Math.sin(q * 127.1 + c.w + c.y) * 43758.5; return v - Math.floor(v); };
    const wave = (step) => { const u = i / step, k = Math.floor(u), t = u - k, e = t * t * (3 - 2 * t); return at(k + step) * (1 - e) + at(k + 1 + step) * e; };
    return c.max * (.55 + .3 * wave(17) + .12 * wave(6));
  };
  function measure() {
    const R = page.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = page.offsetWidth; H = page.offsetHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    caps = cards().map((el) => {
      const r = el.getBoundingClientRect(), c = { el, x: r.left - R.left, y: r.top - R.top, w: r.width, max: el.previousElementSibling?.matches('h2') || el.closest('.dials') ? 9 : 15, n: Math.max(4, Math.ceil(r.width / 4)) };
      c.full = Float32Array.from({ length: c.n }, (_, i) => rest(c, i)); c.h = c.full.slice(); return c;
    });
    // the snowman stands in the free place of the header, never on a button: between the title and the switch, on a phone above the switch
    const box = (q) => page.querySelector(q)?.getBoundingClientRect(), sw = box('.exam-switch'), h1 = page.querySelector('h1'), pill = box('.head-pill');
    const text = document.createRange(); text.selectNodeContents(h1); const title = text.getBoundingClientRect(), rtl = document.documentElement.dir === 'rtl';
    const under = sw && sw.top > h1.getBoundingClientRect().bottom - 8, floor = under ? sw.top : R.top + Math.min(...caps.map((c) => c.y));
    const left = under ? (rtl ? sw.left : sw.right - 96) : rtl ? (sw ? sw.right : R.left) : title.right + 6, right = under ? (rtl ? sw.left + 96 : sw.right) : rtl ? title.left - 6 : sw ? sw.left : R.right;
    man.hidden = !caps.length || right - left < man.offsetWidth || (under && pill?.width > 0 && pill.right > left && pill.left < right && pill.top < floor);
    man.style.top = `${floor - R.top - man.offsetHeight}px`; man.style.left = `${left - R.left + (right - left - man.offsetWidth) / 2}px`;
    draw();
  }
  function draw() {
    x.clearRect(0, 0, W, H); x.fillStyle = '#fff';
    for (const p of bits) { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }
    for (const c of caps) {
      if (c.h[c.n >> 1] < .4) continue;
      const n = c.n - 1, X = (i) => c.x + i * c.w / n, R = Math.min(26, c.w * .14);
      const up = (i) => { const e = Math.min(1, Math.min(i, n - i) * c.w / n / R), q = Math.sqrt(1 - (1 - e) ** 2); return c.y + 7 * (1 - q) - c.h[i] * q; };
      const low = (i) => c.y + Math.max(7 - Math.min(i, n - i) * c.w / n * .55, 2.5);
      const shape = () => { x.beginPath(); x.moveTo(X(0), low(0)); for (let i = 0; i <= n; i++) x.lineTo(X(i), up(i)); for (let i = n; i >= 0; i--) x.lineTo(X(i), low(i)); x.closePath(); x.fill(); };
      x.fillStyle = '#8fb0d8'; x.save(); x.translate(0, 2); shape(); x.restore();
      const g = x.createLinearGradient(0, c.y - c.max, 0, c.y + 4); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#dbe8f7'); x.fillStyle = g; shape();
    }
  }
  function step() {
    raf = 0; let busy = false;
    for (const p of bits) { p.vy += .16; p.x += p.vx; p.y += p.vy; }
    bits = bits.filter((p) => p.y < p.end);
    for (const c of caps) if (c.bare) { busy = true; if (c.bare-- < 420) for (let i = 0; i < c.n; i++) c.h[i] = c.full[i] * (1 - c.bare / 420); }
    draw(); if ((busy || bits.length) && page.isConnected) raf = requestAnimationFrame(step);
  }
  page.addEventListener('pointerover', (e) => {
    const c = caps.find((q) => q.el.contains(e.target)); if (!c || c.bare || calm.matches) return;
    for (let i = 0; i < c.n; i += 2) bits.push({ x: c.x + i * 4, y: c.y - Math.random() * c.h[i], end: c.y + 140, vx: (Math.random() - .5) * 2.4, vy: -Math.random() * 2, r: 1.2 + Math.random() * 2.4 });
    c.h.fill(0); c.bare = 600; raf ||= requestAnimationFrame(step);
  });
  let last = ''; // a new size only: drawing must not call itself
  const ro = new ResizeObserver(() => { if (!page.isConnected) { ro.disconnect(); return; } const now = `${page.offsetWidth} ${page.offsetHeight} ${cards().map((c) => c.offsetTop).join()}`; if (now !== last) { last = now; measure(); } });
  ro.observe(page); cards().forEach((c) => ro.observe(c));
}
