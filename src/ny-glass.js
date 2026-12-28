// The first screen of the landing till 13 Jan: a fogged window at night, a 6 drawn on it with a finger. The mouse wipes the glass.
// Own drawing on one canvas, no library. After the holidays: delete with styles/ny.css and the line in landing.js.
class Glass {
  constructor(cv, text, size, at) {
    this.cv = cv; this.text = text; this.size = size; this.at = at; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.ro = new ResizeObserver(() => this.build()); this.ro.observe(cv); this.build();
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * this.W / r.width, (e.clientY - r.top) * this.H / r.height]; };
    cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && !e.buttons) return; const p = pos(e); if (this.last) this.wipe(this.last, p, 17); this.last = p; if (Math.random() < .035) this.drip(p[0], p[1]); });
    cv.addEventListener('pointerleave', () => { this.last = null; });
    this.seen = true; new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }).observe(cv);
    let n = 0; const step = () => { this.raf = requestAnimationFrame(step); if (this.seen && !this.calm.matches && n++ % 2 === 0) this.draw(); };
    this.raf = requestAnimationFrame(step);
  }
  layer() { const c = document.createElement('canvas'); c.width = this.W; c.height = this.H; return [c, c.getContext('2d')]; }
  build() {
    const W = this.W = Math.round(this.cv.offsetWidth) || 1280, H = this.H = Math.round(this.cv.offsetHeight) || 800; this.cv.width = W; this.cv.height = H; this.x = this.cv.getContext('2d');
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const [out, o] = this.layer(); this.out = out;
    const g = o.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#061a38'); g.addColorStop(.55, '#0d2f5c'); g.addColorStop(1, '#0a2345'); o.fillStyle = g; o.fillRect(0, 0, W, H);
    // the street as a lens draws it out of focus: flat discs with a brighter rim
    const C = ['255,176,128', '255,146,112', '255,214,184', '0,226,197', '255,104,128', '150,196,255'];
    o.globalCompositeOperation = 'lighter';
    for (let i = 0; i < W * H / 5200; i++) { const q = rnd(), y = H * (.06 + .9 * Math.sqrt(q)), r = (12 + rnd() * 26) * Math.min(1, H / 520 + .25), x = rnd() * W, c = C[Math.pow(rnd(), 1.5) * C.length | 0], a = .1 + rnd() * .42; o.fillStyle = `rgba(${c},${a})`; o.beginPath(); o.arc(x, y, r, 0, 7); o.fill(); o.strokeStyle = `rgba(${c},${a * .7})`; o.lineWidth = 1.6; o.stroke(); }
    o.globalCompositeOperation = 'source-over';
    const [fog, f] = this.layer(); this.fog = fog; this.f = f;
    // blur by drawing it tiny and large again: Safari has no canvas filter
    let small = out; for (const k of [4, 14, 30]) { const n = document.createElement('canvas'); n.width = Math.ceil(W / k) + 1; n.height = Math.ceil(H / k) + 1; n.getContext('2d').drawImage(small, 0, 0, n.width, n.height); small = n; }
    f.imageSmoothingQuality = 'high'; f.drawImage(small, 0, 0, W, H);
    f.fillStyle = 'rgba(58,94,146,.66)'; f.fillRect(0, 0, W, H);
    // frost grows in from the frame
    for (let i = 0; i < (W + H) * .9; i++) { const side = rnd() * 4 | 0, d = Math.pow(rnd(), 2.6) * Math.min(W, H) * .2; let x = side < 2 ? rnd() * W : side === 2 ? d : W - d, y = side === 0 ? d : side === 1 ? H - d : rnd() * H, a = rnd() * 6.3; f.strokeStyle = `rgba(255,255,255,${.06 + rnd() * .3})`; f.lineWidth = .6 + rnd() * 1.3; f.beginPath(); f.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (rnd() - .5) * .7; x += Math.cos(a) * 7; y += Math.sin(a) * 7; f.lineTo(x, y); if (k % 2) { f.lineTo(x + Math.cos(a + .9) * 7, y + Math.sin(a + .9) * 7); f.moveTo(x, y); } } f.stroke(); }
    // fine droplets
    for (let i = 0; i < W * H / 420; i++) { const x = rnd() * W, y = rnd() * H, r = .5 + rnd() * rnd() * 2.2; f.fillStyle = `rgba(255,255,255,${.06 + rnd() * .16})`; f.beginPath(); f.arc(x, y, r, 0, 7); f.fill(); }
    this.D = []; this.last = null;
    const px = this.size(W, H), [ax, ay] = typeof this.at === 'function' ? this.at(W, H) : this.at;
    // each figure is one or two strokes of a finger; the wiped water stays as a pale rim
    const DIG = { 6: 'M.50 .03C.27 .12 .06 .40 .05 .68C.04 .92 .18 1 .32 .98C.50 .96 .60 .82 .57 .68C.54 .52 .36 .48 .22 .56C.14 .61 .08 .70 .07 .78' };
    const adv = .74, x0 = W * ax - px * (adv * this.text.length - .14) / 2; f.lineCap = f.lineJoin = 'round';
    for (const [w, op, ink] of [[.128, 'source-over', 'rgba(190,214,245,.20)'], [.108, 'destination-out', '#000']]) [...this.text].forEach((c, k) => { f.save(); f.globalCompositeOperation = op; f.strokeStyle = ink; f.lineWidth = w; f.translate(x0 + k * adv * px, H * ay - px / 2); f.scale(px, px); f.stroke(new Path2D(DIG[c])); f.restore(); });
    for (let i = 0; i < 4; i++) this.drip(x0 + px * ([.16, .34, .43, .5][i] + (this.text.length > 1 ? [0, .82, .74, -.4][i] : 0)), H * ay + px * .5, W < 760 ? 14 + rnd() * 16 : 40 + rnd() * H * .1);
    if (this.calm.matches) for (const d of this.D) while (d.left > 0) this.run(d); else for (let i = 0; i < 60; i++) this.D.forEach((d) => this.run(d));
    this.S = Array.from({ length: Math.round(W * H / 5200) }, () => { const k = rnd(); return { x: rnd() * W, y: rnd() * H, r: 1 + k * k * 4, v: .9 + k * 2.2, a: rnd() * 6 }; });
    this.draw();
  }
  wipe(a, b, r) { const f = this.f; f.save(); f.globalCompositeOperation = 'destination-out'; f.lineCap = 'round'; f.lineWidth = r * 2; f.shadowColor = '#000'; f.shadowBlur = 5; f.beginPath(); f.moveTo(...a); f.lineTo(b[0] + .1, b[1]); f.stroke(); f.restore(); }
  drip(x, y, left = 50 + Math.random() * 150) { this.D.push({ x, y, left, r: 2 + Math.random() * 2 }); }
  run(d) { if (d.left <= 0) return; const v = .5 + (d.left % 23) / 14; this.wipe([d.x, d.y], [d.x, d.y + v], d.r); d.y += v; d.left -= v; }
  draw() {
    const x = this.x; x.drawImage(this.out, 0, 0); x.fillStyle = '#fff';
    for (const s of this.S) { s.a += .02; s.y += s.v; s.x += Math.sin(s.a) * .5 + .4; if (s.y > this.H + 5) { s.y = -5; s.x = Math.random() * this.W; } if (s.x > this.W) s.x = 0; x.globalAlpha = .92; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill(); }
    x.globalAlpha = 1; this.D.forEach((d) => this.run(d)); this.D = this.D.filter((d) => d.left > 0 || (d.t = (d.t || 0) + 1) < 200); x.drawImage(this.fog, 0, 0);
    // some of the snow is seen through the fog as soft spots
    x.fillStyle = 'rgba(255,255,255,.20)'; for (const s of this.S) if (s.r > 2.2) { x.beginPath(); x.arc(s.x, s.y, s.r * 2.4, 0, 7); x.fill(); }
    for (const d of this.D) { x.fillStyle = 'rgba(214,232,255,.55)'; x.beginPath(); x.ellipse(d.x, d.y, d.r + .8, d.r + 2, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(d.x - .8, d.y - 1.4, 1, 0, 7); x.fill(); }
  }
}

const cv = document.createElement('canvas');
cv.className = 'ny-glass'; cv.setAttribute('aria-hidden', 'true');
const art = (n, w, h) => `<img class="ny-${n}" src="${new URL(`../assets/ny/${n}.svg`, import.meta.url)}" alt="" width="${w}" height="${h}">`;
document.querySelector('.hero').prepend(cv);
document.querySelector('.hero-inner').insertAdjacentHTML('afterend', `<div class="ny-ground" aria-hidden="true">${art('snowman', 300, 420)}<svg viewBox="0 0 1440 90" preserveAspectRatio="none"><path fill="#cfe0f3" d="M0 44C190 6 360 60 610 40S1010 4 1180 30s190 10 260-4v64H0Z"/><path fill="#fff" d="M0 62C160 28 330 74 560 58s420-44 640-16 180 14 240 4v44H0Z"/></svg></div>`);
// on a phone the 6 stands above the words, on a computer to the right of them
new Glass(cv, '6', (W, H) => (W < 761 ? Math.min(250, W * .62) : Math.min(H * .62, W * .44)), (W, H) => (W < 761 ? [.5, (100 + Math.min(125, W * .31)) / H] : W < 1000 ? [.74, .27] : [.8, .46]));
