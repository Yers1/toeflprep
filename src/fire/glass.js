// What happens to the screen itself: lava hits the camera, ice grows from the edges,
// something looks in from the other side. Every effect is drawn over the finished
// picture: fn(S, ...) returns draw(c, t, dt), where t is the time of the scene; true = it is over.
import { TAU, rnd, clamp, lerp, ramp, outC, inC, inOut, pick, rgba, mix, glow } from './util.js';

const path = (c, pts, close) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };
const lines = (c, list) => { c.beginPath(); list.forEach((pts) => pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))); c.stroke(); };
const layer = (S) => { const cv = document.createElement('canvas'), c = cv.getContext('2d'), d = Math.min(S.dpr, 1.5); cv.width = S.W * d; cv.height = S.H * d; c.scale(d, d); return [cv, c]; };

// Molten rock: violet where it cools, then red, orange and almost white.
export const LAVA = ['#8a1fd1', '#ff4a17', '#ff9b21', '#fff2b8'];

// Lava fills the screen from below and runs off again. times: rises, is up, begins to sink, is gone.
export function lavaSea(S, [t0, t1, t2, t3], high) {
  const { W, H, U } = S, low = H + 40, pops = [], plates = Array.from({ length: Math.round(W / (26 * U)) + 8 }, () => ({ x: rnd(W), d: rnd() ** 1.4 * H * .5 + 12 * U, r: rnd(12, 40) * U, v: rnd(-22, 34) * U, o: rnd(TAU), p: Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * TAU) * rnd(.75, 1.15), Math.sin(i / 8 * TAU) * rnd(.28, .5)]) }));
  const level = (t) => (t < t2 ? lerp(low, high, inOut(ramp(t, t0, t1))) : lerp(high, low, inOut(ramp(t, t2, t3))));
  const wave = (x, t) => { const a = U * (9 + 9 * Math.abs(Math.sin(t * .9))); let y = Math.sin(x / (95 * U) + t * 2.6) * a + Math.sin(x / (41 * U) - t * 3.7) * a * .5; for (const p of pops) { const k = t - p.t, d = (x - p.x) / (p.r * 2.6); y -= Math.exp(-d * d) * p.r * 1.5 * Math.sin(Math.min(k / .5, 1) * Math.PI); } return y; };
  const draw = (c, t) => {
    if (t > t3) return true; if (t < t0) return false;
    const y0 = level(t), line = (dy) => { c.beginPath(); c.moveTo(-10, H + 60); for (let x = -10; x <= W + 12; x += 11) c.lineTo(x, y0 + wave(x, t) + dy); c.lineTo(W + 12, H + 60); c.closePath(); };
    while (pops.length && t - pops[0].t > .5) pops.shift();
    const air = c.createLinearGradient(0, y0 - H * .3, 0, y0); air.addColorStop(0, 'rgba(255,74,23,0)'); air.addColorStop(1, 'rgba(255,74,23,.5)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = air; c.fillRect(0, y0 - H * .3, W, H * .3 + 20); c.globalCompositeOperation = 'source-over';
    line(-5 * U); c.fillStyle = LAVA[0]; c.fill(); line(0); c.fillStyle = LAVA[3]; c.fill(); line(6 * U); c.fillStyle = LAVA[2]; c.fill(); line(15 * U);
    const g = c.createLinearGradient(0, y0, 0, y0 + H * .55); g.addColorStop(0, '#ff7a1c'); g.addColorStop(.35, LAVA[1]); g.addColorStop(.75, '#b3147a'); g.addColorStop(1, '#4a12a0'); c.fillStyle = g; c.fill(); c.save(); c.clip();
    for (const q of plates) { const x = ((q.x + q.v * t) % (W + 80) + W + 80) % (W + 80) - 40, y = y0 + wave(x, t) * .7 + q.d + Math.sin(t * 1.8 + q.o) * 4 * U, deep = q.r * (.7 + q.d / H); // a crust that floats and glows around its edges
      for (const [k, col] of [[1.3, 'rgba(255,190,70,.5)'], [1, '#5b1230'], [.72, '#36103a']]) { c.fillStyle = col; c.beginPath(); q.p.forEach(([a, b], i) => (i ? c.lineTo(x + a * deep * k, y + b * deep * k) : c.moveTo(x + a * deep * k, y + b * deep * k))); c.closePath(); c.fill(); } }
    c.restore();
    for (let i = 0; i < 9; i++) { const life = 1 + (i % 4) * .22, q = (t + i * .37) % life / life, n = Math.floor((t + i * .37) / life), x = ((i * 137 + n * 263) % 100) / 100 * W, r = (9 + (i * 5) % 14) * U * Math.sin(Math.min(q * 1.15, 1) * Math.PI / 2), y = y0 + wave(x, t) + 8 * U; if (q > .87) { c.globalAlpha = 1 - (q - .87) / .13; c.strokeStyle = LAVA[3]; c.lineWidth = 2.5 * U; c.beginPath(); c.ellipse(x, y, r * 1.7, r * .6, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; continue; } // bubbles swell and burst
      for (const [k, col] of [[1.15, LAVA[1]], [1, LAVA[2]], [.55, LAVA[3]]]) { c.fillStyle = col; c.beginPath(); c.arc(x - (1 - k) * r * .3, y - (1 - k) * r * .45, r * k, 0, TAU); c.fill(); } }
    return false;
  };
  return { level, draw, splash: (x, r, t) => { if (pops.length < 14) pops.push({ x, r: Math.max(r, 10 * U), t }); } };
}

// Lava on the camera: a blob lands, hangs for a moment, then runs down and cools.
export function lava(S, at, x, y, r, pal) {
  const lumps = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + rnd(-.3, .3), q = rnd(.5, .95); return [Math.cos(a) * r * q, Math.sin(a) * r * q * .85, r * rnd(.22, .5)]; });
  const runs = [[0, 1, 0], [rnd(-.62, -.4), .55, .25], [rnd(.4, .62), .62, .12]].map(([dx, w, wait]) => ({ dx: dx * r, w: w * r * .36, wait, far: rnd(.75, 1.15) * w }));
  const specks = Array.from({ length: 12 }, () => { const a = rnd(TAU), d = r * rnd(1.15, 2.1); return [Math.cos(a) * d, Math.sin(a) * d, r * rnd(.04, .13)]; });
  const shape = (c, k, fall, inset) => {
    c.beginPath();
    const dot = (px, py, q) => { if (q > .4) { c.moveTo(px + q, py); c.arc(px, py, q, 0, TAU); } };
    dot(x, y, r * .74 * k - inset);
    lumps.forEach(([dx, dy, q]) => dot(x + dx * k, y + dy * k, q * k - inset));
    specks.forEach(([dx, dy, q]) => dot(x + dx * k, y + dy * k, q * k - inset * .4));
    runs.forEach((n) => {
      const d = Math.max(0, fall - n.wait), len = (S.H - y) * .62 * n.far * (d * d * .16 + d * .1), top = n.w * .62 - inset, end = n.w - inset, px = x + n.dx;
      if (!len || top < .5) return;
      c.moveTo(px + top * 1.5, y); c.bezierCurveTo(px + top * .8, y + len * .25, px + top * .7, y + len * .6, px + end, y + len); c.arc(px, y + len, end, 0, Math.PI);
      c.bezierCurveTo(px - top * .7, y + len * .6, px - top * .8, y + len * .25, px - top * 1.5, y); c.closePath();
    });
    c.fill();
  };
  return (c, t) => {
    const age = t - at; if (age < 0) return false;
    const fade = 1 - ramp(age, 3.1, 4.3); if (!fade) return true;
    const k = age < .09 ? lerp(.3, 1.12, age / .09) : lerp(1.12, 1, ramp(age, .09, .3)), fall = Math.max(0, age - .3), cool = ramp(age, .9, 3.4), g = r * 5.5;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = fade * .55 * (1 - cool * .8); c.drawImage(glow(pal[1]), x - g / 2, y - g / 2, g, g);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = fade;
    c.fillStyle = 'rgba(18,4,46,.5)'; c.save(); c.translate(r * .05, r * .09); shape(c, k, fall, -1.5); c.restore();
    pal.forEach((hot, i) => { c.fillStyle = mix(hot, i ? pal[0] : '#1c0a45', cool * (i ? .85 : .75)); shape(c, k, fall, r * [0, .07, .17, .29][i] * (1 + cool * .5)); });
    c.fillStyle = `rgba(255,255,255,${.75 - cool * .35})`;
    for (const [dx, dy, w, h] of [[-.36, -.42, .2, .09], [-.1, -.56, .07, .05]]) { c.beginPath(); c.ellipse(x + dx * r, y + dy * r, w * r, h * r, -.6, 0, TAU); c.fill(); }
    return false;
  };
}

// Ice: ferns grow from the edges towards the middle and stay there.
export function frost(S, at, grow = 1.6, deep = .3) {
  const { W, H, U } = S, [cv, f] = layer(S), seg = [], m = Math.min(W, H);
  const fern = (x, y, a, len, d0, w) => {
    const n = Math.max(3, len / (7 * U) | 0), step = len / n, bend = rnd(-.035, .035);
    for (let i = 0; i < n; i++) {
      const x1 = x + Math.cos(a) * step, y1 = y + Math.sin(a) * step;
      seg.push([d0, x, y, x1, y1, w * (1 - i / n * .7)]); x = x1; y = y1; a += bend + rnd(-.05, .05); d0 += step;
      if (w > .55 && i > 0) for (const s of [-1, 1]) fern(x, y, a + s * 1.02, (len - i * step) * rnd(.22, .42), d0, w * .52);
    }
  };
  const per = 2 * (W + H), count = Math.round(per / (34 * U));
  for (let i = 0; i < count; i++) {
    const p = (i / count * per + rnd(-12, 12) + per) % per;
    const [x, y, a, side] = p < H ? [0, p, 0, 1] : p < H + W ? [p - H, H, -Math.PI / 2, .55] : p < 2 * H + W ? [W, 2 * H + W - p, Math.PI, 1] : [per - p, 0, Math.PI / 2, .55];
    const n = S.num, text = x < 1 && y > n.y - 12 && y < n.y + n.h + 100 ? .3 : 1; // the number and the text stay readable
    const corner = 1 - Math.min(1, Math.hypot(Math.min(x, W - x), Math.min(y, H - y)) / (m * .6));
    fern(x, y, a + rnd(-.5, .5), m * deep * (rnd(.35, .8) * side + corner * .75) * text, 0, rnd(1.1, 2.1));
  }
  seg.sort((a, b) => a[0] - b[0]);
  const far = seg[seg.length - 1][0]; let done = 0; f.lineCap = 'round';
  const stroke = (s, w, col) => { f.strokeStyle = col; f.lineWidth = w * U; f.beginPath(); f.moveTo(s[1], s[2]); f.lineTo(s[3], s[4]); f.stroke(); };
  return (c, t) => {
    const k = outC(ramp(t, at, at + grow)); if (!k) return false;
    for (; done < seg.length && seg[done][0] <= far * k; done++) { const s = seg[done]; stroke(s, s[5] * 3.4, rgba(S.lv.pal[2], .22)); stroke(s, s[5] * .95, 'rgba(240,251,255,.85)'); }
    const d = m * deep * 1.05 * k;
    c.globalAlpha = k;
    for (const q of [[0, 0, d, 0], [W, 0, W - d, 0], [0, H, 0, H - d * .6], [0, 0, 0, d * .6]]) { const g = c.createLinearGradient(...q); g.addColorStop(0, rgba(S.lv.pal[2], .62)); g.addColorStop(.4, rgba(S.lv.pal[1], .2)); g.addColorStop(1, rgba(S.lv.pal[1], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 1; c.drawImage(cv, 0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; // it glitters
    for (let i = 0; i < 16; i++) { const s = seg[(i * 7919) % seg.length], q = Math.max(0, Math.sin(t * 2.1 + i * 2.4)) ** 6 * 20 * U; if (q > 1 && s[0] <= far * k) c.drawImage(glow('#ffffff'), s[1] - q / 2, s[2] - q / 2, q, q); }
    return false;
  };
}

// A stone hits the screen: straight cracks that fork, splinters around the hit.
export function crack(S, at, x, y, r, stay = 2.6) {
  const go = (a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d], rays = [], shards = [], n = 11;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rnd(-.24, .24), far = r * rnd(.5, 1.45), k = rnd(.3, .6), bend = a + rnd(-.1, .1), fork = bend + pick([-1, 1]) * rnd(.22, .5);
    rays.push([[x, y], go(a, far * k), go(bend, far)], [go(a, far * k), go(fork, far * rnd(.75, 1.05))]);
    if (i % 2) { const w = rnd(.12, .34), q = r * rnd(.12, .42); shards.push([go(a, q * .3), go(a + w, q), go(a - w * .6, q * rnd(.8, 1.3))]); }
  }
  const blade = (c, pts, w) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w, e = i === pts.length - 1 ? 0 : .45; c.beginPath(); c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1 + nx * e, y1 + ny * e); c.lineTo(x1 - nx * e, y1 - ny * e); c.lineTo(x0 - nx, y0 - ny); c.fill(); w *= .45; } };
  return (c, t) => {
    const age = t - at; if (age < 0) return false;
    const a = 1 - ramp(age, stay, stay + .9); if (!a) return true;
    const k = outC(ramp(age, 0, .1)), q = r * 1.5, U = S.U;
    c.translate(x, y); c.scale(k, k); c.translate(-x, -y); c.globalAlpha = a;
    shards.forEach((p, i) => { c.fillStyle = `rgba(255,255,255,${[.1, .3, .18][i % 3]})`; path(c, p, true); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = U; c.stroke(); });
    for (const [o, w, col] of [[2, 3.4, 'rgba(1,12,28,.6)'], [0, 2.4, '#ffffff']]) { c.fillStyle = col; c.save(); c.translate(o, o); rays.forEach((p) => blade(c, p, (p.length > 2 ? w : w * .5) * U)); c.restore(); }
    c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(...go(i / 9 * TAU, r * (i % 2 ? .05 : .085))); c.fill();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * (1 - ramp(age, 0, .7)); c.drawImage(glow(S.lv.pal[1]), x - q / 2, y - q / 2, q, q);
    return false;
  };
}

// The edges of the screen smoulder like paper, then go out.
export function char(S, at, until, deep) {
  const { W, H, U } = S, per = 2 * (W + H), n = Math.round(per / (11 * U)), f = [1, 2, 3].map(() => rnd(TAU));
  const noise = Array.from({ length: n }, (_, i) => { const q = i / n * TAU; return .62 + .2 * Math.sin(q * 9 + f[0]) + .16 * Math.sin(q * 23 + f[1]) + .09 * Math.sin(q * 51 + f[2]) + rnd(-.07, .07); });
  const pts = (k, t) => noise.map((v, i) => { const p = i / n * per, d = deep * k * Math.max(.12, v + .05 * Math.sin(i * .5 + t * 2)); const q = deep * k * .6, X = (v) => clamp(v, q, W - q), Y = (v) => clamp(v, q, H - q); return p < W ? [X(p), d] : p < W + H ? [W - d, Y(p - W)] : p < 2 * W + H ? [X(2 * W + H - p), H - d] : [d, Y(per - p)]; });
  const soft = (c, p) => { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.moveTo(...m(p[n - 1], p[0])); p.forEach((q, i) => c.quadraticCurveTo(...q, ...m(q, p[(i + 1) % n]))); c.closePath(); };
  return (c, t, dt) => {
    const k = outC(ramp(t, at, at + .9)) * (1 - inOut(ramp(t, until, until + 1.1))); if (k <= 0) return t > until;
    const p = pts(k, t), pal = S.lv.pal;
    c.beginPath(); c.rect(-2, -2, W + 4, H + 4); soft(c, p); c.fillStyle = '#0c0503'; c.globalAlpha = .95; c.fill('evenodd');
    c.beginPath(); soft(c, p); c.strokeStyle = '#3a1206'; c.globalAlpha = .9; c.lineWidth = 7 * U; c.stroke();
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = pal[0]; c.globalAlpha = .55; c.lineWidth = 3 * U; c.stroke();
    for (let i = 0; i < n; i += 2) { const hot = Math.sin(i * .37 + t * 3.1) * Math.sin(i * .11 - t * 1.7); if (hot < .1) continue; const s = 34 * U * hot + 8; c.globalAlpha = hot * .8; c.drawImage(glow(pal[1]), p[i][0] - s / 2, p[i][1] - s / 2, s, s); c.drawImage(glow(pal[3]), p[i][0] - s / 8, p[i][1] - s / 8, s / 4, s / 4); }
    if (dt) for (let i = 0; i < 4; i++) { const [x, y] = pick(p); S.add({ x, y, vx: (W / 2 - x) * .25 + rnd(-30, 30), vy: -rnd(60, 220) * U, turb: 170, size: rnd(3, 9) * U, life: rnd(.6, 1.6) }); }
    return false;
  };
}

// The frame of the screen turns red-hot with every blow and cools down. times = [[when, how hot]…]
export const hotFrame = (S, times) => (c, t) => {
  const a = Math.max(...times.map(([h, g]) => (t > h ? g * Math.exp(-(t - h) * 1.7) : 0)));
  if (a < .02) return t > times[times.length - 1][0] + 1;
  const { W, H } = S, d = Math.min(W, H) * .3, pal = S.lv.pal; c.globalCompositeOperation = 'lighter';
  for (const q of [[0, 0, d, 0], [W, 0, W - d, 0], [0, H, 0, H - d], [0, 0, 0, d]]) { const g = c.createLinearGradient(...q); g.addColorStop(0, rgba(pal[3], a)); g.addColorStop(.1, rgba(pal[1], a * .8)); g.addColorStop(.4, rgba(pal[0], a * .35)); g.addColorStop(1, rgba(pal[0], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  return false;
};

// Sparks fly into the camera; some stick to the glass and burn out there.
export function toCamera(S, x, y, n, spread = .25) {
  const { W, H, U } = S;
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU), far = rnd(.3, .75) * Math.hypot(W, H), stick = i % 3 === 0, tx = stick ? rnd(.04, .96) * W : x + Math.cos(a) * far, ty = stick ? rnd(.04, .9) * H : y + Math.sin(a) * far, big = rnd(16, 46) * U;
    S.add({ wait: rnd(spread), life: rnd(.5, .9), size: 2, move(p) {
      const q = p.age / p.life, k = inC(q) * .85 + q * .15; p.x = lerp(x, tx, k); p.y = lerp(y, ty, k); p.size = lerp(2, big, k ** 2);
      if (stick && k > .9 && !p.hit) { p.hit = true; S.lens.push(burnt(S, S.t, tx, ty, big * .55)); }
    } });
  }
}
const burnt = (S, at, x, y, r) => (c, t) => {
  const k = ramp(t, at, at + 1.5); if (k === 1) return true; c.globalCompositeOperation = 'lighter';
  for (const [q, col, a] of [[5, S.lv.pal[1], .5], [1.7, S.lv.pal[3], 1]]) { const s = r * q * (1 - k * .3); c.globalAlpha = a * (1 - k) ** 1.6; c.drawImage(glow(col), x - s / 2, y - s / 2, s, s); }
  return false;
};

// Flames climb up both sides of the screen: the same living fire, cut out and set along the edges.
export const sides = (S, from, to) => (c, t, dt) => {
  if (t > to) return true; if (t < from) return false;
  const { W, H, U, flame: f, fire } = S, rise = outC(ramp(t, from, from + .8)), out = 1 - inOut(ramp(t, to - .9, to)), w = Math.min(W * .5, 420);
  if (fire.gl) {
    const k = fire.cv.width / W, size = Math.min(W * .5, H * .36), sw = size * 1.5, sh = size * 2.5, sx = (W - sw) / 2, sy = H * .95 - sh; c.globalAlpha = out;
    fire.draw(W, H, S.fdpr, { ...f, x: W / 2, y: H * .95 - size * .22, size, h: 1.1, w: 1, on: 1, hot: 0, lean: 0, glow: 0 }, S.lv, t + 40); // today's flame is already on the picture, the same canvas is free
    for (const side of [-1, 1]) for (const [y, h, q, flip] of [[.5, .58, .66, 1], [.8, .68, .85, -1], [1.06, .8, 1.05, 1]]) {
      const hh = H * h * clamp(rise * 2.2 - (1.06 - y) * 2) * (.92 + .08 * Math.sin(t * 5 + y * 9 + side)) * (.4 + .6 * out), ww = w * q * (.5 + .5 * out); if (hh < 4) continue;
      c.save(); c.translate(side < 0 ? 0 : W, H * y); c.scale(side * flip, 1); c.drawImage(fire.cv, sx * k, sy * k, sw * k, sh * k, -ww / 2, -hh, ww, hh); c.restore();
    }
  }
  if (dt) for (let i = 0; i < 4 * out; i++) S.add({ x: rnd() < .5 ? rnd(w * .25) : W - rnd(w * .25), y: H * rnd(.2, 1), vx: rnd(-40, 40), vy: -rnd(160, 420) * U, turb: 190, size: rnd(3, 8) * U, life: rnd(.5, 1.2) });
  return false;
};

// Lightning runs around the frame.
export function frameBolts(S, from, to) {
  const { W, H, U } = S, per = 2 * (W + H); let p = [], key;
  const at = (q, d) => { q = ((q % per) + per) % per; return q < W ? [q, d] : q < W + H ? [W - d, q - W] : q < 2 * W + H ? [2 * W + H - q, H - d] : [d, per - q]; };
  return (c, t) => {
    if (t > to) return true; if (t < from) return false;
    const f = Math.floor(t * 20), a = 1 - ramp(t, to - .5, to);
    if (f !== key) { key = f; p = [0, .5].map((o) => Array.from({ length: 34 }, (_, i) => at((t * .42 + o) * per + i * per * .006, 5 + rnd(15) * U))); }
    c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
    for (const [w, col, al] of [[14, S.lv.pal[0], .5], [5, S.lv.pal[1], .8], [1.6, '#ffffff', 1]]) { c.strokeStyle = col; c.lineWidth = w * U; c.globalAlpha = a * al; lines(c, p); }
    return false;
  };
}

// Breath on the glass.
export const fog = (S, at, x, y, r) => (c, t) => {
  const age = t - at; if (age < 0) return false;
  const a = ramp(age, 0, .35) * (1 - ramp(age, .6, 2.4)); if (age > .5 && !a) return true; c.globalAlpha = a * .8;
  for (const [dx, dy, q] of [[0, 0, 1], [-.4, .15, .75], [.42, .1, .8], [.1, -.3, .7]]) {
    const X = x + dx * r, Y = y + dy * r, s = r * q * (1 + ramp(age, 0, .6) * .25), g = c.createRadialGradient(X, Y, 0, X, Y, s);
    g.addColorStop(0, 'rgba(225,242,255,.6)'); g.addColorStop(.55, 'rgba(225,242,255,.32)'); g.addColorStop(1, 'rgba(225,242,255,0)'); c.fillStyle = g; c.fillRect(X - s, Y - s, s * 2, s * 2);
  }
  return false;
};

// Four claws across the glass.
export function claws(S, at) {
  const { W, H, U } = S, m = Math.min(W, H);
  const cuts = [0, 1, 2, 3].map((i) => { const x = W * .5 + m * (.34 - i * .17), y = H * .3 + m * (i === 1 || i === 2 ? -.1 : 0), L = m * (i === 3 ? .62 : .82); return [x, y, x - L * .42, y + L]; });
  return (c, t) => {
    const age = t - at; if (age < 0) return false;
    const a = 1 - ramp(age, 2.3, 3.2); if (!a) return true; c.globalAlpha = a;
    cuts.forEach(([x0, y0, x1, y1], i) => {
      const k = outC(ramp(age, i * .025, .13 + i * .025)), x = lerp(x0, x1, k), y = lerp(y0, y1, k), mx = (x0 + x) / 2 + 12 * U, my = (y0 + y) / 2, w = 15 * U; if (!k) return;
      for (const [q, col] of [[1.9, 'rgba(1,12,28,.55)'], [1, rgba(S.lv.pal[2], .95)], [.42, '#ffffff']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + w * q, my, x, y); c.quadraticCurveTo(mx - w * q, my, x0, y0); c.fill(); }
    });
    return false;
  };
}

// The dragon puts its eye to the screen: comes from the right, blinks, finds you, leaves.
export function dragonEye(S, from, to) {
  const { W, H } = S, pal = S.lv.pal, m = Math.min(W, H * .62), rx = m * .36, ry = m * .25, skin = ['#0d2a4d', '#17406f', '#235a94', '#3577b5'], edge = W * 1.2 + m * .2, q0 = m * .125;
  const scales = [];
  for (let j = -15; j < 19; j++) for (let i = -14; i < 15; i++) { const x = (i + (j & 1) / 2) * q0 * 1.15, y = j * q0 * .62, d = Math.hypot(x / (rx * 1.3), y / (ry * 1.5)); if (d > .88) scales.push([x, y, q0 * clamp(.55 + (d - .88) * .7, .55, 1.12), d, rnd()]); }
  const head = (c) => { c.beginPath(); c.moveTo(-edge * .62, -H); c.quadraticCurveTo(-edge * .86, 0, -edge * .6, H * 1.3); };
  const lid = (c, k) => { c.beginPath(); c.moveTo(-rx * 1.08, ry * .12); c.bezierCurveTo(-rx * .5, -ry * 1.32 * k, rx * .5, -ry * 1.32 * k, rx * 1.1, -ry * .06); c.bezierCurveTo(rx * .5, ry * 1.2 * k, -rx * .5, ry * 1.25 * k, -rx * 1.08, ry * .12); };
  return (c, t) => {
    if (t < from) return false; if (t > to) return true;
    const len = to - from, u = t - from, come = outC(ramp(u, 0, .5)), go = inC(ramp(u, len - .42, len));
    const blink = Math.max(1 - Math.abs(u - .78) / .12, 1 - Math.abs(u - 1.02) / .1, 0), open = (1 - clamp(blink)) * lerp(.72, 1, ramp(u, 1.05, 1.3)), ex = (u < .95 ? -.5 : lerp(-.5, 0, inOut(ramp(u, 1.05, 1.2)))) * rx * .5, slit = lerp(.36, .12, ramp(u, 1.15, 1.35)), R = ry * 1.12;
    c.translate(W * .5 + (1 - come) * W * 1.25 + go * W * 1.35, H * .42 + Math.sin(u * 2.1) * m * .012 - go * H * .12); c.rotate(-.1);
    c.save(); c.fillStyle = skin[0]; head(c); c.lineTo(edge * 1.5, H * 1.3); c.lineTo(edge * 1.5, -H); c.fill(); c.clip();
    for (const [x, y, q, d, s] of scales) {
      c.fillStyle = mix(skin[1], skin[2], clamp(s * .7 + (1.6 - d) * .35)); c.beginPath(); c.arc(x, y, q * .62, .1, Math.PI - .1); c.quadraticCurveTo(x - q * .6, y - q * .5, x, y - q * .62); c.quadraticCurveTo(x + q * .6, y - q * .5, x + q * .6, y); c.fill();
      c.strokeStyle = skin[0]; c.lineWidth = q * .07; c.stroke(); c.strokeStyle = rgba(pal[1], .2); c.lineWidth = q * .05; c.beginPath(); c.arc(x, y, q * .5, .5, Math.PI - .9); c.stroke();
    }
    c.restore(); c.strokeStyle = rgba(pal[1], .5); c.lineWidth = m * .02; head(c); c.stroke();
    for (const [sx, sy, col] of [[1.2, 1.28, '#06182f'], [1.1, 1.13, skin[3]], [1, 1, skin[0]]]) { c.save(); c.scale(sx, sy); c.fillStyle = col; lid(c, 1); c.fill(); c.restore(); }
    if (open > .03) {
      c.save(); lid(c, open); c.clip();
      const g = c.createRadialGradient(ex, 0, R * .1, ex, 0, R * 1.5); [[0, '#ffffff'], [.3, '#d9f6ff'], [.6, '#5cc4ff'], [.85, '#1560b8'], [1, '#0a2f66']].forEach((q) => g.addColorStop(...q)); c.fillStyle = g; c.fillRect(-rx * 1.3, -ry * 1.4, rx * 2.6, ry * 2.8);
      c.strokeStyle = 'rgba(10,60,130,.45)'; c.lineWidth = m * .004;
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + Math.sin(i * 5) * .06, o = 1 + .2 * Math.sin(i * 3); c.beginPath(); c.moveTo(ex + Math.cos(a) * R * .3, Math.sin(a) * R * .42); c.lineTo(ex + Math.cos(a) * R * o, Math.sin(a) * R * 1.05); c.stroke(); }
      c.fillStyle = '#020c1b'; c.beginPath(); c.moveTo(ex, -R * .95); c.quadraticCurveTo(ex + R * slit * 2, 0, ex, R * .95); c.quadraticCurveTo(ex - R * slit * 2, 0, ex, -R * .95); c.fill();
      const sh = c.createLinearGradient(0, -ry, 0, -ry * .2); sh.addColorStop(0, 'rgba(2,12,27,.75)'); sh.addColorStop(1, 'rgba(2,12,27,0)'); c.fillStyle = sh; c.fillRect(-rx * 1.3, -ry * 1.4, rx * 2.6, ry * 1.6);
      c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(ex - R * .42, -R * .34, R * .17, R * .11, -.5, 0, TAU); c.fill(); c.beginPath(); c.arc(ex + R * .36, R * .36, R * .055, 0, TAU); c.fill(); c.restore();
    }
    c.fillStyle = skin[1]; c.beginPath(); c.moveTo(-rx * 1.5, -ry * .25); c.bezierCurveTo(-rx * .7, -ry * 1.9, rx * .6, -ry * 2.05, rx * 1.75, -ry * .95); c.bezierCurveTo(rx * .7, -ry * 1.35, -rx * .5, -ry * 1.2, -rx * 1.5, -ry * .25); c.fill(); c.strokeStyle = rgba(pal[1], .55); c.lineWidth = m * .012; c.stroke(); // brow
    [.5, .7, .62, .44].forEach((h, i) => { const px = lerp(-rx * .7, rx * 1.25, i / 3), py = -ry * (1.28 + .35 * Math.sin(i / 3 * Math.PI)); c.fillStyle = pal[1]; c.beginPath(); c.moveTo(px - m * .035, py + m * .02); c.quadraticCurveTo(px + m * .02, py - ry * h * .4, px + m * .075, py - ry * h); c.quadraticCurveTo(px + m * .06, py - ry * .1, px + m * .05, py + m * .02); c.fill(); });
    return false;
  };
}

// A curious bird looks in from a side of the screen. side: -1 left, 1 right.
export function birdPeek(S, from, to, side, y0, s) {
  const pal = S.lv.pal, fire = S.lv.prism || pal, { W } = S, len = to - from;
  const plume = (c, L, w, col) => { const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, pal[0]); g.addColorStop(.45, '#ff8a2e'); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.moveTo(0, -w * .3); c.bezierCurveTo(L * .35, -w, L * .8, -w * .7, L, 0); c.bezierCurveTo(L * .8, w * .55, L * .35, w * .8, 0, w * .3); c.fill(); };
  const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x * s, y * s, w * s, h * s, a, 0, TAU); c.fill(); };
  return (c, t) => {
    if (t < from) return false; if (t > to) return true;
    const u = t - from, q = ramp(u, 0, .3) - 1, k = (1 + 2.2 * q ** 3 + 1.2 * q * q) * (1 - inC(ramp(u, len - .2, len))), blink = clamp(1 - Math.abs(u - len * .62) / .07);
    c.translate(side < 0 ? lerp(-s * 1.15, s * .42, k) : lerp(W + s * 1.15, W - s * .42, k), y0 + (1 - k) * s * .25); c.rotate(side * (-.32 + .3 * inOut(ramp(u, .32, .52))));
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5; c.drawImage(glow(pal[1]), -s * 1.7, -s * 1.7, s * 3.4, s * 3.4); c.restore();
    for (let i = 0; i < 9; i++) { c.save(); c.translate(0, -s * .38); c.rotate(-Math.PI / 2 + (i - 4) * .27 + Math.sin(t * 5 + i) * .05); plume(c, s * (1 - Math.abs(i - 4) * .085), s * .12, fire[(i * 2) % fire.length]); c.restore(); } // crest
    for (const z of [-1, 1]) for (let i = 0; i < 5; i++) { c.save(); c.scale(z, 1); c.translate(s * .42, s * (.02 + i * .13)); c.rotate(.15 + i * .2 + Math.sin(t * 6 + i) * .04); plume(c, s * .42, s * .11, fire[(i * 3 + 1) % fire.length]); c.restore(); }
    const nk = c.createLinearGradient(0, s * .3, side * s, s * 1.5); nk.addColorStop(0, '#ff7a26'); nk.addColorStop(.5, '#ee4a2c'); nk.addColorStop(1, '#b3202f'); c.save(); c.fillStyle = nk;
    c.beginPath(); c.moveTo(-side * s * .46, s * .2); c.bezierCurveTo(-side * s * .42, s * .95, side * s * .1, s * 1.35, side * s * 1.5, s * 1.9); c.lineTo(side * s * 1.5, s * .5); c.bezierCurveTo(side * s * .9, s * .5, side * s * .5, s * .5, side * s * .46, s * .2); c.fill(); c.clip();
    for (let j = 0; j < 6; j++) for (let i = -3; i < 4; i++) { const k1 = j / 5, px = lerp(0, side * s * 1.05, k1 * k1) + (i + (j & 1) / 2) * s * .2, py = s * (.5 + j * .18); c.fillStyle = ['#ff9a36', '#ff7a26', '#f2552b'][(i + j + 9) % 3]; c.beginPath(); c.moveTo(px - s * .1, py - s * .08); c.quadraticCurveTo(px - s * .09, py + s * .1, px, py + s * .13); c.quadraticCurveTo(px + s * .09, py + s * .1, px + s * .1, py - s * .08); c.fill(); c.strokeStyle = 'rgba(150,25,35,.4)'; c.lineWidth = s * .012; c.stroke(); }
    c.restore();
    const g = c.createRadialGradient(0, -s * .2, s * .1, 0, 0, s * .75); g.addColorStop(0, '#ffc24a'); g.addColorStop(.6, '#ff8427'); g.addColorStop(1, '#ee4a2c'); oval(c, 0, 0, .56, .54, g);
    oval(c, -.235, -.02, .245, .275, '#fff1cf', -.12); oval(c, .235, -.02, .245, .275, '#fff1cf', .12); oval(c, 0, .22, .22, .2, '#fff1cf');
    for (const z of [-1, 1]) {
      const ex = z * .235 - side * .045, ey = -.04; c.save(); c.translate(0, ey * s); c.scale(1, Math.max(.08, 1 - blink)); c.translate(0, -ey * s);
      oval(c, ex, ey, .156, .156, '#e8432a'); oval(c, ex, ey, .138, .138, '#04162e'); oval(c, ex - .045, ey - .055, .05, .05, '#fff'); oval(c, ex + .05, ey + .05, .02, .02, '#fff'); c.restore();
      c.strokeStyle = '#c93420'; c.lineWidth = s * .05; c.lineCap = 'round'; c.beginPath(); c.moveTo(z * s * .12, -s * .29); c.quadraticCurveTo(z * s * .26, -s * (.39 + .05 * ramp(u, .3, .5)), z * s * .42, -s * .25); c.stroke();
    }
    c.fillStyle = '#ffab1c'; c.beginPath(); c.moveTo(-s * .125, s * .13); c.quadraticCurveTo(0, s * .03, s * .125, s * .13); c.quadraticCurveTo(s * .09, s * .34, 0, s * .45); c.quadraticCurveTo(-s * .09, s * .34, -s * .125, s * .13); c.fill();
    c.strokeStyle = '#b9560a'; c.lineWidth = s * .02; c.beginPath(); c.moveTo(-s * .1, s * .21); c.quadraticCurveTo(0, s * .27, s * .1, s * .21); c.stroke();
    return false;
  };
}

// Its long tail sweeps across the whole screen.
export function tail(S, from, to) {
  const { W, H } = S, L = Math.max(W, H * .7) * 1.15, pal = S.lv.pal, fire = S.lv.prism || pal, w = H * .032;
  return (c, t, dt) => {
    if (t < from) return false; if (t > to) return true;
    const k = ramp(t, from, to), x = lerp(W + L * .1, -L * 1.25, inOut(k) * .5 + k * .5), y = H * lerp(.72, .3, k);
    for (let i = 6; i >= 0; i--) {
      const b = Math.sin(t * 4.2 + i) * H * .05, l = L * (1 - Math.abs(i - 3) * .07), col = fire[(i * 2) % fire.length], g = c.createLinearGradient(0, 0, l, 0), eye = (dx, dy, a, h, q) => { c.fillStyle = q; c.beginPath(); c.ellipse(l * dx, b + dy * w, w * a, w * h, 0, 0, TAU); c.fill(); };
      c.save(); c.translate(x, y + (i - 3) * H * .05); c.rotate((i - 3) * .1 + Math.sin(t * 5 + i * .8) * .07);
      g.addColorStop(0, pal[3]); g.addColorStop(.2, '#ffb52e'); g.addColorStop(.6, '#f5452f'); g.addColorStop(.88, col); g.addColorStop(1, rgba(col, .3)); c.globalAlpha = .95; c.fillStyle = g;
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .3, -w + b * .4, l * .7, -w * .9 + b, l * .9, b - w * 1.3); c.quadraticCurveTo(l * 1.02, b, l * .9, b + w * 1.3); c.bezierCurveTo(l * .7, w * .9 + b, l * .3, w + b * .4, 0, 0); c.fill();
      c.strokeStyle = 'rgba(255,245,215,.55)'; c.lineWidth = 2 * S.U; c.beginPath(); c.moveTo(l * .04, 0); c.bezierCurveTo(l * .3, b * .4, l * .7, b, l * .9, b); c.stroke();
      eye(.9, 0, 1.05, .85, '#083064'); eye(.895, 0, .62, .5, '#00e2c5'); eye(.89, -.06, .2, .2, '#fff4c9'); c.restore();
    }
    if (dt) for (let i = 0; i < 9; i++) S.add({ x: x + rnd(L), y: y + rnd(-.16, .16) * H, vx: rnd(60, 220), vy: rnd(-40, 120), turb: 120, size: rnd(4, 12) * S.U, life: rnd(.5, 1.5) });
    return false;
  };
}

// A feather lands on the glass and slides down.
export const feather = (S, at, x, y, L, turn, col) => (c, t) => {
  const age = t - at; if (age < 0) return false;
  const a = ramp(age, 0, .12) * (1 - ramp(age, 2.8, 3.8)), s = lerp(2.2, 1, outC(ramp(age, 0, .22))), d = Math.max(0, age - .6); if (age > 1 && !a) return true;
  c.globalAlpha = a; c.translate(x + Math.sin(d * 2) * 8 * S.U, y + d * d * 14 * S.U + d * 10); c.rotate(turn + Math.sin(d * 1.6) * .1); c.scale(s, s);
  const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#fff4c9'); g.addColorStop(.3, '#ffb52e'); g.addColorStop(.7, col); g.addColorStop(1, S.lv.pal[0]); c.fillStyle = g;
  c.beginPath(); c.moveTo(L * .12, 0); c.bezierCurveTo(L * .3, -L * .2, L * .78, -L * .19, L, -L * .02); c.bezierCurveTo(L * .8, L * .13, L * .35, L * .16, L * .12, 0); c.fill();
  c.strokeStyle = '#fff4c9'; c.lineWidth = L * .018; c.lineCap = 'round'; c.beginPath(); c.moveTo(-L * .08, L * .02); c.quadraticCurveTo(L * .4, -L * .02, L * .93, -L * .015); c.stroke();
  c.strokeStyle = 'rgba(120,20,30,.28)'; c.lineWidth = L * .01; for (let i = 0; i < 9; i++) { const q = L * (.24 + i * .075); lines(c, [[[q, -L * .01], [q + L * .08, -L * .12]], [[q, 0], [q + L * .08, L * .09]]]); }
  return false;
};
