// Streak scenes: one fire engine, ten flames (levels), ten scenes.
// new Show(canvas).play({ scene, level, day }): everything is drawn on that one canvas,
// so the same picture can be recorded as a video. { w, h, dpr, clip } = fixed size for a video.
import { LEVELS } from '../core/streak.js';

import { TAU, FONT, rnd, clamp, lerp, ramp, outC, inC, inOut, pick, hex, mix, rgba, glow } from './util.js';
import * as glass from './glass.js';

// ------------------------------------------------------------ fire shader
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform vec2 uR,uB;uniform float uT,uS,uH,uW,uOn,uHot,uPrism,uGlow,uLean;uniform vec3 uC[4];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 rb(float x){return .62+.38*cos(6.2831*(x+vec3(0.,.33,.67)));}
float tongue(vec2 p,float ox,float hh,float w,float sp,float seed){
  float y=p.y/hh; if(y<-.15||y>1.25)return 0.;
  float yy=clamp(y,0.,1.);
  float n=fbm(vec2(p.x*2.3+seed,p.y*1.5-uT*sp)), n2=fbm(vec2(p.x*5.+seed*2.,p.y*3.1-uT*sp*1.7));
  float x=p.x-ox*(.3+.7*smoothstep(0.,.55,y))+(n-.47)*1.05*yy*yy+sin(uT*3.1+seed+p.y*3.)*.05*yy-uLean*yy*yy;
  float prof=w*(.52+.55*smoothstep(0.,.3,yy))*pow(1.-yy,.8);
  if(y<0.)prof=w*.52*sqrt(clamp(1.-y*y/.0169,0.,1.));
  float v=1.-abs(x)/max(prof,.001);
  return clamp(v-(n2-.32)*1.05*yy,0.,1.);
}
float smax(float a,float b){float h=max(.3-abs(a-b),0.)/.3;return max(a,b)+h*h*.075*step(.001,min(a,b));}
void main(){
  vec2 p=(gl_FragCoord.xy-uB)/uS; float hh=uH;
  vec3 col=vec3(0.);float al=0.;
  if(uOn>.001){
    float q=uW/.4, v=tongue(p,0.,hh,uW,1.5,0.);
    if(uHot>.15){v=smax(v,tongue(p,-.2*q,hh*.7,uW*.66,1.8,7.3)*.86);v=smax(v,tongue(p,.22*q,hh*.6,uW*.64,2.,13.1)*.86);}
    if(uHot>.5){v=smax(v,tongue(p,-.31*q,hh*.54,uW*.5,2.2,21.)*.66);v=smax(v,tongue(p,.33*q,hh*.48,uW*.5,2.4,31.)*.66);}
    vec3 c0=uC[0],c1=uC[1],c2=uC[2],c3=uC[3];
    if(uPrism>.5){float g0=p.y/hh*.75+p.x*.35-uT*.28;c0=rb(g0)*vec3(.9);c1=rb(g0+.1);c2=mix(rb(g0+.2),vec3(1.),.3);}
    float k=v*(1.15-.35*clamp(p.y/hh,0.,1.));
    col=mix(c0,c1,smoothstep(.03,.2,k));col=mix(col,c2,smoothstep(.3,.56,k));col=mix(col,c3,smoothstep(.62,.95,k));
    al=smoothstep(0.,.09,v)*uOn;
    float d=length((p-vec2(0.,hh*.36))/vec2(1.,max(1.,hh*.72)));
    float g=exp(-d*d*2.1)*.5+exp(-d*1.35)*.2;
    vec3 gc=uPrism>.5?rb(uT*.12+d*.25):uC[1];
    float ga=g*uGlow*uOn*(.92+.08*sin(uT*9.));
    col=col*al+gc*ga*(1.-al*.6); al=al+ga*(1.-al)*.55;
  }
  gl_FragColor=vec4(col,al);
}`;

class Fire {
  constructor(cv) {
    this.cv = cv;
    const gl = this.gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = new Proxy({}, { get: (c, k) => (c[k] ??= gl.getUniformLocation(pr, k)) });
  }
  draw(W, H, dpr, f, lv, t) {
    const { gl, u } = this;
    if (!gl) return;
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.uniform2f(u.uR, this.cv.width, this.cv.height);
    gl.uniform2f(u.uB, f.x * dpr, (H - f.y) * dpr);
    gl.uniform1f(u.uT, t); gl.uniform1f(u.uS, f.size * dpr); gl.uniform1f(u.uH, f.h); gl.uniform1f(u.uW, f.w);
    gl.uniform1f(u.uOn, f.on); gl.uniform1f(u.uHot, f.hot); gl.uniform1f(u.uGlow, f.glow); gl.uniform1f(u.uLean, f.lean);
    gl.uniform1f(u.uPrism, lv.prism ? 1 : 0);
    gl.uniform3fv(u['uC[0]'], lv.pal.flatMap((c) => hex(c).map((x) => x / 255)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// ------------------------------------------------------------ the show
// A phone that cannot keep up gets fewer pixels and sparks, from then on until the page reloads.
let lite = false;

// the logo without its tag: two shapes, white and mint
const MARK = [['#fff', 'M48 2.1L54.3 2L56 2.1L59.1 2.6L61 3.1L63.4 4L65.5 5.1L67.5 6.3L69.4 7.8L71.4 9.8L74.1 13.4L75.2 15.2L76.2 17.8L77.3 21.3L77.3 22L77.1 22.5L76.4 22.9L61.2 27.2L60.6 27.1L60.1 26.6L59.1 23.5L58.2 22L56.5 20.7L54.8 20.1L50.4 20L47.7 20.5L44.8 21.8L43.2 23L42.2 24L40.6 26.3L39.7 28.5L31.1 60.3L31 61.8L31 64.1L31.2 65.9L31.9 68.6L32.6 70.4L34 72.8L35.5 74.5L37 76L38.7 77.2L40.5 78.3L43 79.2L44.5 79.6L47.2 80L55.8 80L57.7 79.6L60.1 78.6L61.8 77.3L63.3 75.6L64.3 73.7L65 70.7L65.3 70.3L65.8 70.1L66.9 70.1L69.8 71.8L71.6 72.4L73.3 72.6L75.3 72.6L76.9 72.2L78.7 71.6L80.8 70.2L81.5 70L82.2 70.1L82.6 70.3L82.8 70.7L83 71.2L82.9 72.6L82.3 76.6L81.1 80.3L79.9 82.9L78.8 84.8L77 87.4L75.6 89.1L73.5 91.1L71.2 92.9L68.8 94.4L66.9 95.4L64.4 96.4L62.2 97.1L57.5 97.9L47.1 98L43.6 97.8L40.2 97.2L36.2 96L32.5 94.5L29 92.5L27 91.1L24.5 89.1L21.8 86.3L19.7 83.8L17.4 80.2L15.9 77.1L14.6 73.8L13.6 69.9L13.1 66.7L12.9 64.4L13 60.7L13.2 58L13.9 54.8L22.2 23.6L23.1 21L24.8 17.5L26.8 14.4L29 11.7L32 8.8L35.2 6.5L38.3 4.8L41.5 3.5L44.5 2.7z'], ['#00e2c5', 'M40.5 38.7L40.8 38.3L41.3 38.2L46.3 37.5L51.8 37.4L56.6 37.8L60 38.5L63.7 39.6L67.1 41.1L70.4 43.1L73.5 45.7L76.1 48.6L77.7 51L79.4 54.7L80.5 57.6L81.2 61.2L81.2 62.8L81 64L80.6 65.1L79.9 66.2L79.1 67.2L77.9 68.1L77 68.6L75.4 69.1L74 69.2L72.6 69.1L71.5 68.8L70.2 68.2L68.8 67.1L67.5 65.3L67 63.9L66.2 60.8L65.7 59.4L64.6 57.6L63.8 56.6L62.4 55.3L61 54.4L57.8 53L55.7 52.4L53.2 52L49 51.9L43.8 52.5L38 54L37.1 53.8L36.7 53.3L36.7 52.6z']];

export class Show {
  constructor(canvas, fixed) {
    this.cv = canvas; this.fixed = fixed; this.c = canvas.getContext('2d', { alpha: false });
    this.fire = new Fire(document.createElement('canvas'));
    this.frame = 0;
  }
  play({ scene, level, day }) {
    cancelAnimationFrame(this.frame);
    this.lv = LEVELS[level]; this.level = level; this.day = day; this.pw = (level + 1) / 10;
    this.colors = this.lv.prism || [this.lv.pal[1], this.lv.pal[2], this.lv.pal[1], this.lv.pal[3], this.lv.pal[0]];
    this.parts = []; this.rings = []; this.lens = []; this.events = [];
    this.pre = SCENES[scene].pre || 0; this.t = -this.pre; // before zero somebody looks in
    this.cam = null; this.kickA = 0; this.shakeA = 0; this.flashA = 0; this.dim = 0; this.idle = false; this.countAt = this.litAt = this.heatAt = 1e9; // not yet
    this.resize();
    this.flame = { x: this.base.x, y: this.base.y, size: this.size, h: 1.25, w: .4, on: 0, hot: this.pw, glow: .55 + this.pw * .55, lean: 0, boost: 0 };
    this.build();
    this.scene = scene;
    this.s = SCENES[scene].make(this);
    this.last = 0;
    if (!this.manual) this.loop();
  }
  resize() {
    const x = this.fixed, W = this.W = x ? x.w : this.cv.clientWidth, H = this.H = x ? x.h : this.cv.clientHeight;
    const dpr = this.dpr = x ? x.dpr : Math.min(devicePixelRatio || 1, lite ? 1 : 2);
    this.cv.width = W * dpr; this.cv.height = H * dpr;
    const f = this.fdpr = Math.min(dpr, lite && !x ? .75 : 1.5); // the shader is soft anyway
    this.fire.cv.width = W * f; this.fire.cv.height = H * f;
    this.at = clamp(this.day, 3, 5) - 1; // never at the very edge; steps before the run stay dark
    this.U = clamp(W > H ? H / 540 : Math.min(W / 390, H / 780), .75, 1.9);
    this.col = W / 7;
    this.size = this.U * (84 + this.level * 8.5);
    this.base = { x: (this.at + .5) * this.col, y: this.top(this.at) + 3 };
  }
  top(i) { return this.H * (1 - (.17 + i * .052)); }
  ground(x) { return this.top(clamp(Math.floor(x / this.col), 0, 6)); }
  build() {
    const { day, at, lv } = this, n = String(day), from = String(day - 1).padStart(n.length, '\u2007');
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], now = new Date().getDay();
    const next = LEVELS[this.level + 1];
    this.names = Array.from({ length: 7 }, (_, i) => (i === at ? 'Today' : days[(now + i - at + 70) % 7]));
    this.digits = [...n].map((c, i) => [from[i], c]);
    this.label = day === 1 ? 'day' : 'days in a row';
    this.hint = this.fixed ? lv.name : `${lv.name}${next ? ` · next flame on day ${next.from}` : ' · the last flame'}`;
    const { W, H, c } = this, size = Math.min(H * .25, W * (n.length > 2 ? .42 : .48));
    c.font = `800 ${size}px ${FONT}`;
    this.wide = (d) => c.measureText(d).width * .955;
    this.num = { x: clamp(W * .07, 22, 90) - size * .03, y: H * (this.fixed ? .165 : .08), w: [...n].reduce((a, d) => a + this.wide(d), 0), h: size };
  }
  // ---- what scenes use
  at_(time, fn) { this.events.push({ time, fn }); }
  count() { this.countAt = Math.min(this.countAt, this.t); }
  light() { this.litAt = Math.min(this.litAt, this.t); }
  ignite() { this.count(); this.light(); this.idle = true; }
  shake(a) { this.shakeA = Math.max(this.shakeA, a * this.U); }
  kick(a) { this.kickA = a * this.U; this.kickT = this.t; } // the stairs jump
  flash(a) { this.flashA = Math.max(this.flashA, a); }
  add(o) { if (this.parts.length < (lite && !this.fixed ? 420 : 2600) && !(lite && !this.fixed && Math.random() < .6)) this.parts.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, turb: 0, size: 6, life: 1, age: 0, c: pick(this.colors), kind: 'dot', ...o }); }
  ring(o) { this.rings.push({ x: this.base.x, y: this.base.y - this.size * .35, r0: 6, r1: 300, w: 10, life: .9, age: 0, flat: 1, c: this.lv.pal[1], ...o }); }
  embers(x, y, n, o = {}) { for (let i = 0; i < n; i++) this.add({ x: x + rnd(-1, 1) * (o.spread ?? 14) * this.U, y: y - rnd(0, 18), vx: rnd(-40, 40), vy: -rnd(90, 300) * this.U, turb: 240, drag: .5, size: rnd(3, 11) * this.U, life: rnd(.8, 2.2), ...o.p }); }

  loop() {
    let slow = 0, seen = 0;
    const step = (now) => {
      if (!lite && this.last && ++seen < 90 && now - this.last > 26 && ++slow > 12) { lite = true; this.resize(); }
      const dt = this.last ? Math.min((now - this.last) / 1000, .12) : .016;
      this.last = now; this.advance(dt); this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  // Straight to that moment. peek = draw every n-th frame on the way: then the graphics card has
  // already prepared everything a scene uses, and the real run does not stumble.
  skip(to, peek = 0) {
    for (let i = 1; this.t < to; i++) { if (peek && i % peek === 0) delete this.draw; else this.draw = () => {}; this.advance(1 / 60); }
    delete this.draw; this.last = 0; this.draw();
  }
  stop() { cancelAnimationFrame(this.frame); this.fire.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  advance(dt) {
    this.t += dt;
    const { t, flame: f, U } = this;
    for (const e of this.events) if (!e.done && t >= e.time) { e.done = true; e.fn(); }
    this.s.update?.(t, dt);
    if (this.idle && Math.random() < dt * (3 + this.pw * 26)) this.add({ x: f.x + rnd(-.3, .3) * this.size, y: f.y - rnd(.1, .8) * this.size, vx: rnd(-12, 12), vy: -rnd(50, 150) * U, turb: 110, size: rnd(2.5, 7) * U, life: rnd(.8, 2) });
    for (const p of this.parts) {
      p.age += dt;
      if (p.wait > 0) { p.wait -= dt; p.age = 0; continue; }
      if (p.move) { p.move(p, dt); continue; }
      const k = Math.exp(-p.drag * dt);
      p.vx = p.vx * k + (p.turb ? Math.sin(p.y * .021 + t * 3.1 + p.size * 9) * p.turb * dt : 0);
      p.vy = p.vy * k + p.g * dt;
      p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.bounce !== undefined && p.vy > 0) {
        const y = this.ground(p.x);
        if (p.y > y && p.py <= y + 14) { p.y = y; p.vy *= -p.bounce; p.vx *= .72; if (Math.abs(p.vy) < 30) { p.vy = 0; p.vx -= (p.slide || 0) * dt; } }
      }
      if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
    }
    this.parts = this.parts.filter((p) => p.age < p.life && p.y < this.H + 80);
    this.rings.forEach((r) => { r.age += dt; }); this.rings = this.rings.filter((r) => r.age < r.life);
    this.shakeA *= Math.exp(-5 * dt); this.flashA *= Math.exp(-6.5 * dt);
    this.draw(dt);
  }
  draw(dt = 0) {
    const { c, W, H, dpr, t } = this, sh = this.shakeA;
    const world = (fn) => { // stairs and number: thrown up, or pulled into a point
      const kt = t - this.kickT, q = this.cam; c.save();
      if (this.kickA) c.translate(0, -this.kickA * Math.exp(-kt * 4.2) * Math.abs(Math.sin(kt * 7.5)));
      if (q) { c.translate(q.x, q.y); c.rotate(q.r); c.scale(q.z, q.z); c.translate(-q.x, -q.y); }
      fn.call(this); c.restore();
    };
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.fillStyle = '#031f42'; c.fillRect(0, 0, W, H);
    if (sh > .3) c.translate(Math.sin(t * 71) * sh, Math.cos(t * 83) * sh);
    const bare = SCENES[this.scene].bare; // an award: only sparks, the medal itself lies above
    if (!bare) world(this.stairs);
    if (this.dim > .005) { c.fillStyle = `rgba(0,0,0,${this.dim})`; c.fillRect(-60, -60, W + 120, H + 120); }
    this.s.under?.(c, t);
    const f = this.flame;
    if (f.on > .001 && !this.fire.gl) { const q = f.size * 2.4; c.globalAlpha = f.on; c.drawImage(glow(this.lv.pal[1]), f.x - q / 2, f.y - q * .72, q, q); } // no WebGL: a ball of light
    else if (f.on > .001) { this.fire.draw(W, H, this.fdpr, { ...f, h: f.h * (1 + f.boost) }, this.lv, t); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(this.fire.cv, 0, 0, W, H); }
    if (!bare) world(this.copy);
    c.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const k = r.age / r.life, rr = lerp(r.r0, r.r1, outC(k));
      c.globalAlpha = (1 - k) ** 1.4; c.lineWidth = r.w * (1 - k * .75);
      c.save(); c.translate(r.x, r.y); c.scale(1, r.flat);
      c.strokeStyle = r.c; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
      c.globalAlpha *= .3; c.lineWidth *= 3.6; c.stroke(); c.restore();
    }
    for (const p of this.parts) {
      if (p.wait > 0) continue;
      const k = p.age / p.life, a = (p.fadeIn ? clamp(p.age / p.fadeIn) : 1) * (1 - k ** 2.2);
      c.globalAlpha = a * (p.alpha ?? 1);
      if (p.kind === 'streak') {
        const v = Math.hypot(p.vx, p.vy) || 1, l = clamp(v * .045, 4, 70) * (p.len || 1);
        c.strokeStyle = p.c; c.lineCap = 'round'; c.lineWidth = p.size * .34 * (1 - k * .6);
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx / v * l, p.y - p.vy / v * l); c.stroke();
        const s = p.size * 1.5; c.drawImage(glow(p.c), p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.kind === 'rock') {
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1 - k ** 5;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0); c.fillStyle = p.c; const s = p.size;
        c.beginPath(); c.moveTo(-s, -s * .3); c.lineTo(-s * .2, -s); c.lineTo(s, -s * .5); c.lineTo(s * .7, s * .7); c.lineTo(-s * .6, s * .8); c.closePath(); c.fill();
        c.fillStyle = rgba(this.lv.pal[1], .9 * (1 - k)); c.beginPath(); c.moveTo(-s * .2, -s); c.lineTo(s, -s * .5); c.lineTo(s * .1, 0); c.closePath(); c.fill();
        c.restore(); c.globalCompositeOperation = 'lighter';
      } else {
        const s = p.size * 2.6 * (p.grow ? 1 + k * p.grow : 1 - k * .45);
        c.drawImage(glow(p.c), p.x - s / 2, p.y - s / 2, s, s);
      }
    }
    c.globalAlpha = 1;
    this.s.over?.(c, t);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.lens = this.lens.filter((f) => { c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; const over = f(c, t, dt); c.restore(); return !over; });
    if (this.flashA > .01) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'screen'; c.globalAlpha = clamp(this.flashA); c.fillStyle = this.lv.pal[2]; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 1;
  }
  stairs() {
    const { c, W, H, at, day, lv, col } = this, t = this.t + this.pre, px = clamp(W * .019, 12, 15);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `700 ${px}px ${FONT}`;
    const lit = outC(ramp(this.t, this.litAt, this.litAt + .5));
    for (let i = 0; i < 7; i++) {
      const e = outC(outC(ramp(t, i * .045, i * .045 + .55))), y = this.top(i) + (1 - e) * H * .62;
      const x0 = i ? i * col : -60, w = (i === 6 ? W + 60 : (i + 1) * col + .6) - x0, done = i < at && i > at - day;
      c.fillStyle = '#0b2d58'; c.fillRect(x0, y, w, H + 60 - y);
      if (done) { c.globalAlpha = .4 + i * .15; c.fillStyle = '#2f74cc'; c.fillRect(x0, y, w, H + 60 - y); c.globalAlpha = 1; }
      if (i === at && lit > 0) {
        const g = c.createLinearGradient(0, y, 0, H);
        if (lv.prism) [...lv.prism].reverse().forEach((q, k) => g.addColorStop(k / 6, q)); else { g.addColorStop(0, lv.pal[2]); g.addColorStop(.34, lv.pal[1]); }
        c.fillStyle = g; const h = (H - y) * lit; c.fillRect(x0, H - h, w, h + 60);
      }
      c.fillStyle = done ? '#fff' : i === at && lit > .9 ? '#031f42' : '#8fa9cb';
      c.fillText(this.names[i], (i + .5) * col, y + 10 + px * 1.15 + (i === at ? this.size * .16 : 0)); // today's name stays clear of the flame
    }
  }
  copy() {
    const { c, W, t, num: n, lv } = this, k = outC(outC(ramp(t, this.countAt, this.countAt + .5))), heat = t - this.heatAt, shown = outC(ramp(t + this.pre, .25, .6));
    c.globalCompositeOperation = 'source-over'; c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.font = `800 ${n.h}px ${FONT}`;
    c.fillStyle = '#fff'; c.globalAlpha = shown;
    if (heat >= 0 && heat < 1.1) { const q = heat / 1.1; c.fillStyle = q < .35 ? mix(lv.pal[3], lv.pal[1], q / .35) : mix(lv.pal[1], '#ffffff', (q - .35) / .65); const g = n.h * 2.4, x = n.x + this.wide(String(this.day)) / 2; c.globalAlpha = shown * (1 - q) * .75; c.globalCompositeOperation = 'lighter'; c.drawImage(glow(lv.pal[1]), x - g / 2, n.y + n.h * .5 - g / 2, g, g); c.globalCompositeOperation = 'source-over'; c.globalAlpha = shown; }
    let left = n.x;
    this.digits.forEach(([a, b]) => {
      const cell = lerp(this.wide(a), this.wide(b), k), x = left + cell / 2, y = n.y + n.h * .88; left += cell;
      if (a === b) { c.fillText(b, x, y); return; }
      c.save(); if (k > 0 && k < 1) { c.beginPath(); c.rect(x - n.h, n.y, n.h * 2, n.h * 1.02); c.clip(); }
      if (k < 1) c.fillText(a, x, y - k * n.h * 1.05); if (k > 0) c.fillText(b, x, y + (1 - k) * n.h * 1.05); c.restore();
    });
    c.textAlign = 'left';
    const L = clamp(W * .034, 25, 40), x = clamp(W * .07, 22, 90), y = n.y + n.h + 4;
    c.globalAlpha = ramp(t, this.countAt + .15, this.countAt + .55);
    c.font = `700 ${L}px ${FONT}`; c.fillText(this.label, x, y + L * .95);
    c.font = `500 16px ${FONT}`; c.fillStyle = '#b9cbe4'; c.fillText(this.hint, x + 20, y + L * 1.2 + 24);
    c.fillStyle = lv.pal[1]; c.beginPath(); c.arc(x + 6, y + L * 1.2 + 18.5, 6, 0, TAU); c.fill();
    if (this.fixed) { // whose streak it is: the logo and the address stay on screen all the time
      const by = n.y - 14; c.globalAlpha = shown;
      c.save(); c.translate(x, by - 27); c.scale(.32, .32); c.translate(-12.7, -1.7);
      MARK.forEach(([q, d]) => { c.fillStyle = q; c.fill(new Path2D(d), 'evenodd'); }); c.restore();
      c.fillStyle = '#fff'; c.font = `800 21px ${FONT}`; c.fillText('6climb.com', x + 36, by - 1); const w = c.measureText('6climb.com').width;
      c.fillStyle = '#b9cbe4'; c.font = `500 16px ${FONT}`; c.fillText('TOEFL practice', x + 46 + w, by - 1);
    }
    c.globalAlpha = 1;
  }
}

// ------------------------------------------------------------ ten scenes
const grow = (S, a, b) => { S.flame.on = Math.max(S.flame.on, ramp(S.t, a, a + .08)); S.flame.size = S.size * lerp(.25, 1, outC(ramp(S.t, a, b))); };
const settle = (S, t0, amount = .5) => { const k = S.t - t0; S.flame.boost = k > 0 ? amount * Math.exp(-2.4 * k) * Math.cos(Math.min(k * 5, Math.PI / 2)) : 0; };

export const SCENES = [
{
  make(S) {
    const first = Math.max(-1, S.at - 3), t0 = .95, hops = S.at - first, times = Array.from({ length: hops }, (_, i) => t0 + i * .38), end = t0 + (hops - 1) * .38 + .56;
    S.at_(end, () => { S.ignite(); S.shake(5 + S.pw * 6); S.ring({ r1: 170 * S.U, flat: .34, y: S.base.y, w: 9 }); for (let i = 0; i < 130 + S.pw * 120; i++) { const a = rnd(-2.75, -.39), v = rnd(220, 760) * S.U; S.add({ x: S.base.x, y: S.base.y - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, drag: 1.1, kind: 'streak', size: rnd(4, 9) * S.U, life: rnd(.6, 1.5), bounce: .4 }); } });
    S.at_(end, () => { glass.toCamera(S, S.base.x, S.base.y - 20, 46); S.kick(16); });
    return { update(t, dt) {
      grow(S, .6, .95);
      const i = times.findLastIndex((x) => t >= x), f = S.flame;
      if (t < end) {
        const from = first + Math.max(i, 0), d = i === hops - 1 ? .56 : .38, k = i < 0 ? 0 : clamp((t - times[i]) / d);
        const y = lerp(S.top(Math.max(from, -1)), S.top(from + 1), k) - Math.sin(k * Math.PI) * (i === hops - 1 ? 150 : 72) * S.U;
        f.lean = -.55 * Math.sin(k * Math.PI); f.x = lerp(from + .5, from + 1.5, k) * S.col; f.y = y + 3;
        if (i >= 0) S.embers(f.x, f.y - 20, 3 + S.pw * 4, { p: { vx: rnd(-60, 10), vy: rnd(-40, 60), life: rnd(.4, .9) } });
      } else { f.x = S.base.x; f.y = S.base.y; f.lean *= .8; settle(S, end, .7); if (t < end + 1.5) S.embers(f.x, f.y - 20, (2 + S.pw * 9) * (1 - ramp(t, end + .5, end + 1.5)), { p: { vy: -rnd(200, 620) * S.U } }); }
    } };
  } },

{
  make(S) {
    const end = 2.15, b = S.base;
    for (let i = 0; i < 330 + S.pw * 220; i++) {
      const a0 = rnd(TAU), r0 = rnd(.35, 1.1) * Math.max(S.W, S.H * .6), w = rnd(.55, 1.25), d = rnd(1, 1.35);
      S.add({ wait: w, life: d, fadeIn: .25, size: rnd(4, 10) * S.U, move(p) { const k = p.age / p.life, r = r0 * (1 - k) ** 1.7, a = a0 + k * k * 9; p.px = p.x; p.py = p.y; p.x = b.x + Math.cos(a) * r; p.y = b.y - S.size * .4 + Math.sin(a) * r * .55; } });
    }
    S.at_(end, () => { S.ignite(); S.shake(7 + S.pw * 6); S.ring({ r1: 210 * S.U, flat: .3, y: b.y }); });
    S.lens.push(glass.char(S, .7, end + 1.5, Math.min(S.W, S.H) * .1)); S.at_(end, () => glass.toCamera(S, b.x, b.y - 30, 40, .9));
    let acc = 0;
    return { update(t, dt) {
      grow(S, 1.35, end); S.flame.lean = Math.sin(t * 13) * .25 * (1 - ramp(t, end, end + .6)); settle(S, end, .9);
      if (t > end && t < end + 1.5) {
        acc += dt * (420 + S.pw * 260) * (1 - ramp(t, end + .7, end + 1.5) * .8);
        while (acc > 1) { acc--; const a0 = rnd(TAU), top = rnd(.6, 1.05) * b.y, dir = rnd(5.5, 9);
          S.add({ life: rnd(1.1, 1.7), size: rnd(3, 9) * S.U, move(p) { const k = p.age / p.life, h = outC(k) * top, r = (10 + h * .22 + Math.sin(h * .02 + t * 3) * 8) * S.U ** .5, a = a0 + p.age * dir; p.x = b.x + Math.cos(a) * r + Math.sin(h * .012 + p.age * 2) * 16; p.y = b.y - h + Math.sin(a) * r * .24; p.alpha = .55 + .45 * Math.sin(a); } }); }
      }
    } };
  } },

{
  make(S) {
    const hits = [1.05, 1.55, 2.1], n = S.num, cx = n.x + n.w * .5, floor = n.y + n.h * .5, b = S.base;
    hits.forEach((h, i) => S.at_(h, () => {
      S.shake(10 + i * 8); S.flash(.14 + i * .1); S.heatAt = S.t; S.kick(10 + i * 14); glass.toCamera(S, cx, floor, 14 + i * 18);
      if (i === 2) S.count();
      for (let k = 0; k < 50 + i * 40 + S.pw * 90; k++) { const a = rnd(Math.PI + .12, TAU - .12), v = rnd(240, 900) * S.U; S.add({ x: cx + rnd(-.45, .45) * n.w, y: floor, vx: Math.cos(a) * v * 1.1, vy: Math.sin(a) * v * .62, g: 1150, drag: .5, kind: 'streak', size: rnd(4, 9) * S.U, life: rnd(.7, 1.9), bounce: .46 }); }
      S.ring({ x: cx, y: floor, r1: (130 + i * 60) * S.U, flat: .5, life: .5 });
    }));
    for (let i = 0; i < 60 + S.pw * 60; i++) { const sx = cx + rnd(-.4, .4) * n.w, sy = floor + rnd(-20, 20), w = 2.12 + i * .004, mx = lerp(sx, b.x, .6), my = Math.min(sy, b.y) - rnd(10, 90) * S.U; S.add({ wait: w, life: .55, size: rnd(5, 11) * S.U, move(p) { const k = inOut(p.age / p.life), q = 1 - k; p.x = q * q * sx + 2 * q * k * mx + k * k * b.x; p.y = q * q * sy + 2 * q * k * my + k * k * (b.y - 20); } }); }
    S.at_(2.68, () => { S.light(); S.idle = true; S.ring({ r1: 150 * S.U, flat: .34, y: b.y }); S.embers(b.x, b.y - 20, 40 + S.pw * 60); });
    S.lens.push(glass.hotFrame(S, [[1.05, .45], [1.55, .65], [2.1, 1]]));
    return { update() { grow(S, 2.55, 3); settle(S, 2.7, .8); },
      over(c, t) {
        const i = hits.findIndex((h) => t < h + .13); if (t < .75 || i < 0) return;
        const h = hits[i], prev = i ? hits[i - 1] + .13 : .75, up = ramp(t, prev, h - .13), dn = inC(ramp(t, h - .13, h));
        const ang = lerp(lerp(i ? -.02 : -.5, -1.15, outC(up)), 0, dn), s = Math.max(n.h * .5, 70 * S.U), px = cx + s * 2.1, py = floor - s * .28;
        c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = ramp(t, .75, .95) * (i === 2 ? 1 - ramp(t, h + .03, h + .13) : 1);
        c.translate(px, py); c.rotate(-ang);
        c.fillStyle = '#274e83'; c.beginPath(); c.roundRect(-s * 2, -s * .09, s * 2.3, s * .18, s * .09); c.fill();
        const g = c.createLinearGradient(0, -s * .5, 0, s * .3); g.addColorStop(0, '#5d86bd'); g.addColorStop(.6, S.lv.pal[1]); g.addColorStop(1, S.lv.pal[3]);
        c.fillStyle = g; c.beginPath(); c.roundRect(-s * 2.45, -s * .52, s * .78, s * .82, s * .1); c.fill(); c.restore();
      } };
  } },

{
  make(S) {
    const end = 1.85, b = S.base, cracks = Array.from({ length: 7 }, (_, i) => { let x = b.x + (i / 6 - .5) * S.col * .8, y = b.y; const pts = [[x, y]]; while (y < S.H) { y += rnd(16, 40); x = clamp(x + rnd(-14, 14), b.x - S.col / 2 + 3, b.x + S.col / 2 - 3); pts.push([x, y]); } return pts; });
    S.at_(end, () => { S.ignite(); S.shake(16 + S.pw * 10); S.flash(.5); S.ring({ r1: 330 * S.U, flat: .28, y: b.y, w: 16 }); S.ring({ r1: 220 * S.U, flat: .28, y: b.y, w: 8, life: 1.2 }); S.kick(46); glass.toCamera(S, b.x, b.y - S.H * .2, 40, .8); });
    S.lens.push(glass.sides(S, end + .1, end + 2.6));
    return { update(t, dt) {
      const f = S.flame;
      if (t > .9 && t < end) { S.shakeA = Math.max(S.shakeA, ramp(t, .9, end) * 5 * S.U); if (Math.random() < dt * 70) S.add({ x: b.x + rnd(-.5, .5) * S.col, y: b.y, vy: -rnd(30, 160), vx: rnd(-20, 20), turb: 100, size: rnd(3, 7) * S.U, life: .7 }); }
      f.on = ramp(t, end - .02, end + .04); const k = t - end;
      if (k > 0) { const full = (b.y + S.H * .25) / S.size, e = outC(ramp(k, 0, .22)) * (1 - inOut(ramp(k, .85, 1.75))); f.h = lerp(1.25, full, e); f.w = lerp(.4, .62, e); f.glow = .55 + S.pw * .55 + e * .7;
        if (k < 1.5) for (let i = 0; i < (4 + S.pw * 7) * e; i++) S.add({ x: b.x + rnd(-.42, .42) * S.size, y: b.y - rnd(0, b.y * .8), vx: rnd(-130, 130), vy: -rnd(500, 1300) * S.U, kind: 'streak', size: rnd(4, 8) * S.U, life: rnd(.4, .9), turb: 260 }); }
    },
    over(c, t) { const k = ramp(t, .85, end), a = k * (1 - ramp(t, end, end + .5)); if (a <= 0) return; c.globalAlpha = a; c.strokeStyle = S.lv.pal[2]; c.lineJoin = 'round';
      for (const w of [7, 2]) { c.lineWidth = w; c.globalAlpha = a * (w > 3 ? .3 : 1); cracks.forEach((p) => { c.beginPath(); const m = Math.ceil(p.length * k); p.slice(0, m).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }); } } };
  } },

{
  make(S) {
    const a = .95, end = 1.72, b = S.base, sx = S.W * 1.08, sy = -S.H * .14, pos = (k) => [lerp(sx, b.x, k), lerp(sy, b.y - 10, k ** 1.12)];
    S.at_(end, () => {
      S.ignite(); S.shake(24 + S.pw * 10); S.flash(.75); S.ring({ r1: 420 * S.U, flat: .26, y: b.y, w: 20, life: 1.1 }); S.ring({ r1: 250 * S.U, w: 8, life: .6 });
      for (let i = 0; i < 24 + S.pw * 26; i++) { const g = rnd(-2.75, -.4), v = rnd(260, 860) * S.U; S.add({ kind: 'rock', c: pick(['#1c477f', '#2a5fa6', '#12355f', S.lv.pal[0]]), x: b.x + rnd(-.4, .4) * S.col, y: b.y - 6, vx: Math.cos(g) * v, vy: Math.sin(g) * v, g: 1500, size: rnd(4, 13) * S.U, spin: rnd(-9, 9), life: rnd(1.4, 2.4), bounce: .34 }); }
      for (let i = 0; i < 90 + S.pw * 150; i++) { const g = rnd(-3.3, .16), v = rnd(200, 1150) * S.U; S.add({ x: b.x, y: b.y - 10, vx: Math.cos(g) * v, vy: Math.sin(g) * v * .75, g: 480, drag: 1.7, kind: 'streak', size: rnd(4, 10) * S.U, life: rnd(.6, 1.6), bounce: .4 }); }
      S.kick(40); glass.toCamera(S, b.x, b.y - 10, 30);
      for (let i = 0; i < 36; i++) S.add({ x: b.x, y: b.y - 4, vx: (i % 2 ? 1 : -1) * rnd(120, 620) * S.U, vy: -rnd(10, 90), drag: 2.4, size: rnd(26, 60) * S.U, grow: 1.8, alpha: .1, life: rnd(.8, 1.5), c: S.lv.pal[0] });
    });
    // three stones reach the camera and break the glass
    [[.2, .5, .3, .42], [.78, .24, .46, .34], [.42, .74, .62, .26]].forEach(([x, y, d, r]) => {
      const at = end + d, X = x * S.W, Y = y * S.H, q = r * Math.min(S.W, S.H);
      S.at_(end, () => S.add({ kind: 'rock', c: '#2a5fa6', life: d, size: 4, move(p) { const u = p.age / p.life, k = inC(u) * .8 + u * .2; p.x = lerp(b.x, X, k); p.y = lerp(b.y, Y, k); p.size = lerp(3, q * .36, k ** 2); p.rot = p.age * 7; } }));
      S.at_(at, () => { S.shake(16); S.flash(.22); for (let i = 0; i < 16; i++) S.add({ kind: 'rock', c: '#8fc3ff', x: X, y: Y, vx: rnd(-420, 420) * S.U, vy: rnd(-460, 120) * S.U, g: 1500, size: rnd(3, 8) * S.U, spin: rnd(-12, 12), life: rnd(.7, 1.4) }); });
      S.lens.push(glass.crack(S, at, X, Y, q));
    });
    return { update(t) {
      const k = ramp(t, a, end);
      if (k > 0 && k < 1) { const [x, y] = pos(inC(k) * .35 + k * .65); S.hx = x; S.hy = y; for (let i = 0; i < 9 + S.pw * 12; i++) S.add({ x: x + rnd(-12, 12) * S.U, y: y + rnd(-12, 12) * S.U, vx: rnd(40, 260) * S.U, vy: -rnd(60, 300) * S.U, drag: 1.4, turb: 120, size: rnd(6, 20) * S.U, life: rnd(.35, 1.1) }); }
      grow(S, end, end + .35); if (t < end) S.flame.on = 0; settle(S, end, 1.1);
    },
    over(c, t) { const k = ramp(t, a, end); if (k <= 0 || k >= 1) return; for (const [s, col, al] of [[230, S.lv.pal[0], .7], [130, S.lv.pal[1], 1], [66, S.lv.pal[3], 1]]) { const q = s * S.U * (.6 + k * .6); c.globalAlpha = al; c.drawImage(glow(col), S.hx - q / 2, S.hy - q / 2, q, q); } } };
  } },

{
  make(S) {
    const b = S.base, hits = [1, 1.4, 1.95], steps = [S.at - 2, S.at - 1, S.at].map((x) => Math.max(0, x)), end = hits[2];
    const bolt = (x0, y0, x1, y1, jag, depth = 6) => { let p = [[x0, y0], [x1, y1]]; for (let d = 0, j = jag; d < depth; d++, j *= .54) p = p.flatMap((q, i) => (i ? [[(q[0] + p[i - 1][0]) / 2 + rnd(-j, j), (q[1] + p[i - 1][1]) / 2 + rnd(-j, j) * .5], q] : [q])); return p; };
    const strike = (x, y, big) => { const n = big ? 4 : 2, main = bolt(x + rnd(-90, 90), -20, x, y, 90 * S.U), out = [main]; for (let i = 0; i < n; i++) { const q = main[(main.length * rnd(.2, .75)) | 0]; out.push(bolt(q[0], q[1], q[0] + rnd(-150, 150) * S.U, q[1] + rnd(90, 260) * S.U, 36, 5)); } return out; };
    const stroke = (c, p, w, a) => { for (const [k, col, al] of [[7, S.lv.pal[0], .25], [3, S.lv.pal[1], .55], [1, '#ffffff', 1]]) { c.globalAlpha = a * al; c.lineWidth = w * k; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } };
    hits.forEach((h, i) => S.at_(h, () => { const x = (steps[i] + .5) * S.col, y = S.top(steps[i]); S.flash(i === 2 ? .85 : .3); S.shake(i === 2 ? 20 : 7); S.ring({ x, y, r1: (i === 2 ? 320 : 110) * S.U, flat: .3, life: .8, w: i === 2 ? 14 : 6 }); if (i === 2) S.ignite();
      for (let k = 0; k < (i === 2 ? 110 + S.pw * 140 : 36); k++) { const a = rnd(-3.1, -.04), v = rnd(180, i === 2 ? 1050 : 520) * S.U; S.add({ x, y: y - 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, g: 900, drag: .9, kind: 'streak', size: rnd(3, 8) * S.U, life: rnd(.4, 1.3), bounce: .5 }); } }));
    S.at_(end, () => { S.kick(34); glass.toCamera(S, b.x, b.y - 20, 26); });
    S.lens.push(glass.frost(S, end + .15, 2), glass.frameBolts(S, hits[0], end + .9)); // cold fire: the screen freezes from the edges
    let cur = [], key = -1;
    return { update(t) { S.dim = .55 * ramp(t, .7, 1) * (1 - ramp(t, end + .3, end + 1.2)); grow(S, end, end + .3); if (t < end) S.flame.on = 0; settle(S, end, 1); },
      over(c, t) {
        const f = Math.floor(t * 22), fresh = f !== key; key = f;
        hits.forEach((h, i) => { const age = t - h, life = i === 2 ? .42 : .24; if (age < 0 || age > life) return; if (fresh || !cur[i]) cur[i] = strike((steps[i] + .5) * S.col, S.top(steps[i]), i === 2); cur[i].forEach((p, k) => stroke(c, p, (i === 2 ? 2.6 : 1.7) * S.U * (k ? .5 : 1), (1 - age / life) * (f % 3 ? 1 : .55))); });
        if (t > end + .35 && t < end + 2.2) { // arcs crackle between the flame and the number
          if (fresh) { const n = S.num; cur[3] = Math.random() < .62 ? bolt(b.x + rnd(-20, 20), b.y - S.size * rnd(.3, .9), n.x + rnd(.2, 1) * n.w, n.y + n.h * rnd(.5, .95), 46 * S.U, 5) : null; const a = rnd(TAU), r = S.size * .6; cur[4] = bolt(b.x + Math.cos(a) * r, b.y - S.size * .5 + Math.sin(a) * r, b.x + Math.cos(a + 1.6) * r, b.y - S.size * .5 + Math.sin(a + 1.6) * r, 16, 4); }
          const al = .8 * (1 - ramp(t, end + 1.4, end + 2.2)); [3, 4].forEach((i) => cur[i] && stroke(c, cur[i], 1.1 * S.U, al));
        }
      } };
  } },

{
  make(S) { // today's step turns into a volcano, lava floods the stairs and runs off, the flame grows out of it
    const { W, H, U, base: b } = S, end = 1.8, born = 4.55, hot = glass.LAVA, m = Math.min(W, H * .62);
    const sea = glass.lavaSea(S, [2.35, 3.55, 4.15, 5.25], Math.min(b.y - S.size * .25, H * .56)), lumps = [], foot = Math.max(S.col * 1.9, m * .42), mouth = Math.max(S.col * .42, m * .085), top = b.y - m * .05;
    const edge = (q) => Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [b.x + q * (lerp(mouth, foot, k ** 1.5) + (i % 8 ? rnd(-.035, .035) * m : 0)), lerp(top, H + 20, k)]; });
    const L = edge(-1), R = edge(1), veins = Array.from({ length: 7 }, (_, i) => { let x = b.x + (i - 3) / 3 * mouth * .8, y = top; const p = [[x, y]]; for (let k = 1; k < 9; k++) { x += (i - 3) / 3 * foot * .1 + rnd(-.04, .04) * m; y += (H - top) / 9; p.push([x, y]); } return p; });
    S.lens.push(sea.draw);
    S.at_(end, () => { S.ignite(); S.shake(26 + S.pw * 10); S.flash(.75); S.kick(40); S.ring({ r1: 340 * U, flat: .3, y: b.y, w: 16, c: hot[1] }); for (let k = 0; k < 40; k++) S.add({ kind: 'rock', c: pick(['#2a1430', '#4a1c2c', '#1d1038']), x: b.x + rnd(-mouth, mouth), y: top, vx: rnd(-520, 520) * U, vy: -rnd(300, 1150) * U, g: 1500, size: rnd(5, 17) * U, spin: rnd(-9, 9), life: rnd(1, 1.9) }); });
    [[.24, .3, .38, .19], [.78, .2, .62, .15], [.1, .6, 1.2, .1]].forEach(([x, y, d, r]) => { // lumps of lava fly at you and stick
      const at = end + d, X = x * W, Y = y * H, q = r * m;
      S.at_(end, () => lumps.push({ x: b.x, y: top, r: 4, move(g, t) { const k = ramp(t, end, at); g.x = lerp(b.x, X, k); g.y = lerp(top, Y, k) - Math.sin(k * Math.PI) * H * .14; g.r = lerp(m * .02, q * .8, k ** 2); g.dead = k === 1; } }));
      S.at_(at, () => S.shake(12)); S.lens.push(glass.lava(S, at, X, Y, q, hot));
    });
    let acc = 0;
    return { update(t, dt) {
      if (t > .7 && t < end) { S.shake(ramp(t, .7, end) * 8); if (Math.random() < dt * 60) S.add({ x: b.x + rnd(-mouth, mouth), y: top, vy: -rnd(40, 150) * U, size: rnd(18, 46) * U, grow: 1.5, alpha: .16, life: 1.2, c: '#7a3a5c' }); if (Math.random() < dt * 40 * ramp(t, .9, end)) S.add({ x: b.x + rnd(-mouth, mouth), y: top, vx: rnd(-90, 90), vy: -rnd(200, 480) * U, g: 700, size: rnd(4, 9) * U, life: rnd(.5, 1), c: hot[2] }); }
      if (t > end && t < 4) S.shake(6 * (1 - ramp(t, 3, 4)));
      S.flame.on = 0; if (t > born - .02) { grow(S, born, born + .5); settle(S, born + .15, 1.3); }
      const force = t > end ? (1 - ramp(t, 3.1, 3.9)) * (.82 + .18 * Math.sin(t * 13)) : 0; acc += dt * (force ? 74 : 0);
      for (; acc > 1; acc--) { const v = Math.sqrt(2 * 1500 * U * (top - H * rnd(-.02, .34))) * force ** .5; lumps.push({ x: b.x + rnd(-.6, .6) * mouth, y: top + 8, vx: rnd(-1, 1) * W * .22 * rnd(.3, 1) * (1.4 - force * .5), vy: -v, r: m * rnd(.018, .056) }); }
      const lv = sea.level(t);
      for (const g of lumps) { if (g.move) { g.move(g, t); continue; } g.vy += 1500 * U * dt; g.x += g.vx * dt; g.y += g.vy * dt; if (g.vy > 0 && g.y > Math.min(lv, H) + g.r) { g.dead = true; if (lv < H) sea.splash(g.x, g.r, t); } }
      for (let k = lumps.length; k--;) if (lumps[k].dead) lumps.splice(k, 1);
      if (t > end && t < 4.4 && Math.random() < dt * 60) S.add({ x: rnd(W), y: Math.min(lv, H), vx: rnd(-50, 50), vy: -rnd(120, 420) * U, turb: 160, size: rnd(4, 10) * U, life: rnd(.7, 1.6), c: pick([hot[1], hot[2], hot[3]]) });
    },
    over(c, t) {
      const up = outC(ramp(t, .35, 1.15)), glowing = ramp(t, .8, end); if (!up || t > 5.3) return;
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.save(); c.translate(0, (1 - up + inC(ramp(t, 4.7, 5.3))) * (H - top) * 1.1); // the mountain
      const body = c.createLinearGradient(0, top, 0, H); body.addColorStop(0, '#4b1c3a'); body.addColorStop(.3, '#2b1440'); body.addColorStop(1, '#150b2b'); c.fillStyle = body;
      c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); [...R].reverse().forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,150,120,.1)'; c.beginPath(); c.moveTo(b.x - mouth, top); L.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(b.x - foot * .25, H); c.lineTo(b.x - mouth * .2, top); c.fill();
      c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round';
      for (const [w, col, a] of [[16, hot[1], .28], [6, hot[1], .8], [2.2, hot[3], 1]]) { c.strokeStyle = col; c.lineWidth = w * U; c.globalAlpha = a * glowing * (.8 + .2 * Math.sin(t * 17)); c.beginPath(); veins.forEach((p) => { const n = Math.max(2, Math.ceil(p.length * glowing)); p.slice(0, n).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }); c.stroke(); }
      c.restore(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = glowing; const q = mouth * (5 + (t > end ? 6 : 0)); c.drawImage(glow(hot[1]), b.x - q / 2, top - q / 2, q, q);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = mix('#1a0c24', hot[2], glowing); c.beginPath(); c.ellipse(b.x, top, mouth, mouth * .26, 0, 0, TAU); c.fill(); c.restore();
      // the fountain: all lumps of one layer together, so they melt into one mass
      hot.forEach((col, i) => { c.fillStyle = col; c.beginPath();
        if (t > end && t < 3.9) for (let k = 0; k < 16; k++) { const q = k / 15, h = outC(ramp(t, end, end + .2)) * (1 - ramp(t, 3.1, 3.9)) * m * .62, r = mouth * [.86, .68, .46, .24][i] * (1 - q * .62) * (.88 + .16 * Math.sin(t * 19 - k * 1.7)), x = b.x + Math.sin(t * 9 - q * 5) * mouth * .22 * q, y = top - q * h; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } // the jet
        for (const g of lumps) { const r = g.r * [1.14, .92, .62, .32][i], sp = Math.hypot(g.vx || 0, g.vy || 0), st = 1 + Math.min(.9, sp / (1500 * U)); if (r < .5) continue; const a = Math.atan2(g.vy || 0, g.vx || 1); c.moveTo(g.x + Math.cos(a) * r * st, g.y + Math.sin(a) * r * st); c.ellipse(g.x, g.y, r * st, r / Math.sqrt(st), a, 0, TAU); }
        c.fill(); });
    } };
  } },

{
  make(S) {
    const b = { x: S.base.x, y: S.base.y - S.size * .4 }, end = 2.25, hole = 2.08, R = Math.hypot(S.W, S.H), stars = Array.from({ length: 70 }, () => [rnd(S.W), rnd(S.H * .62), rnd(1, 2.6), rnd(TAU)]), rays = Array.from({ length: 26 }, (_, i) => [i / 26 * TAU + rnd(-.1, .1), rnd(.35, 1), rnd(.012, .05)]);
    for (let i = 0; i < 240 + S.pw * 360; i++) { const a = rnd(TAU), r = rnd(.25, .9) * R, w = rnd(.7, 1.3); S.add({ wait: w, life: hole - w - rnd(0, .08), fadeIn: .3, size: rnd(3, 9) * S.U, move(p) { const k = p.age / p.life, q = r * (1 - k ** 2.6), g = a + k * k * 1.6; p.x = b.x + Math.cos(g) * q; p.y = b.y + Math.sin(g) * q; } }); }
    S.at_(end, () => {
      S.ignite(); S.shake(26 + S.pw * 10); S.flash(1.5); [[1, 26, 1.3], [.62, 12, 1.05], [.34, 7, .8]].forEach(([k, w, l]) => S.ring({ x: b.x, y: b.y, r1: R * k, w: w * S.U, life: l, c: pick(S.colors) }));
      for (let i = 0; i < 280 + S.pw * 420; i++) { const a = rnd(TAU), v = rnd(60, 1900) * S.U; S.add({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: rnd(1.4, 2.8), kind: i % 3 ? 'streak' : 'dot', size: rnd(3, 10) * S.U, life: rnd(.8, 2.6), turb: 40 }); }
    });
    S.at_(end, () => glass.toCamera(S, b.x, b.y, 70, .7));
    return { update(t) {
      const pull = inC(ramp(t, 1.15, hole)), q = ramp(t, end, end + .55) - 1, back = 1 + 1.7 * q ** 3 + .7 * q * q, inside = t < end; // the stairs and the number fall in and fly out again
      S.cam = pull && q < 0 ? { x: b.x, y: b.y, z: Math.max(.001, inside ? 1 - pull : back), r: inside ? pull * 2.4 : (1 - back) * -1.2 } : null;
      S.dim = .8 * ramp(t, .7, 1.8) * (t < end ? 1 : 1 - ramp(t, end, end + 1.6)); if (t > end) grow(S, end, end + .4); settle(S, end, 1.2); },
      under(c, t) { const a = ramp(t, .7, 1.4) * (t < hole ? 1 : ramp(t, end + .5, end + 1.4)); if (a) for (const [x, y, s, p] of stars) { c.globalAlpha = a * (.35 + .45 * Math.sin(t * 2.4 + p)); c.fillStyle = S.lv.pal[3]; c.beginPath(); c.arc(x, y, s * .6, 0, TAU); c.fill(); } c.globalAlpha = 1; },
      over(c, t) {
        const k = ramp(t, 1, hole); if (k > 0 && t < hole) { const s = (30 + k * k * 170) * S.U; c.globalAlpha = k; c.drawImage(glow(S.lv.pal[1]), b.x - s / 2, b.y - s / 2, s, s); }
        if (t >= hole && t < end) { c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x, b.y, 3 * S.U, 0, TAU); c.fill(); }
        const q = ramp(t, end, end + 1.5); if (q > 0 && q < 1) for (const [i, [a, l, w]] of rays.entries()) { const L = R * l * outC(clamp(q * 2.4)), g = a + q * .22, gr = c.createLinearGradient(b.x, b.y, b.x + Math.cos(g) * L, b.y + Math.sin(g) * L), col = S.lv.prism ? S.lv.prism[i % 7] : S.lv.pal[1 + i % 2]; gr.addColorStop(0, rgba(col, .75)); gr.addColorStop(1, rgba(col, 0)); c.globalAlpha = (1 - q) ** 1.5; c.fillStyle = gr; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(g - w) * L, b.y + Math.sin(g - w) * L); c.lineTo(b.x + Math.cos(g + w) * L, b.y + Math.sin(g + w) * L); c.fill(); }
      } };
  } },

{
  make(S) {
    const { W, H, base: b, U } = S, a = .65, end = 2.95;
    const P = [[-.35, .8], [-.12, .66], [.32, .56], [.66, .34], [.48, .1], [.12, .07], [.02, .28], [.3, .44], [.72, .4], [.93, .2], [.8, .08]].map(([x, y]) => [x * W, y * H]); P.push([b.x, b.y - H * .2], [b.x, b.y - 8], [b.x, b.y + H * .1]);
    const cr = (u) => { const n = P.length - 3, s = clamp(u) * n, i = Math.min(Math.floor(s), n - 1), t = s - i, [p0, p1, p2, p3] = [P[i], P[i + 1], P[i + 2], P[i + 3]]; return [0, 1].map((k) => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)); };
    const N = 360, tab = [cr(0)], len = [0]; for (let i = 1; i <= N; i++) { tab.push(cr(i / N)); len.push(len[i - 1] + Math.hypot(tab[i][0] - tab[i - 1][0], tab[i][1] - tab[i - 1][1])); }
    const L = len[N], along = (d) => { d = clamp(d, 0, L); let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; len[m] <= d ? lo = m : hi = m; } const t = (d - len[lo]) / ((len[hi] - len[lo]) || 1); return [lerp(tab[lo][0], tab[hi][0], t), lerp(tab[lo][1], tab[hi][1], t)]; };
    const SEG = 46, gap = 8.5 * U, fat = (13 + S.pw * 8) * U, body = gap * SEG;
    S.at_(end, () => { S.ignite(); S.shake(18 + S.pw * 8); S.flash(.6); S.ring({ r1: 340 * U, flat: .3, y: b.y, w: 16 }); for (let i = 0; i < 120 + S.pw * 160; i++) { const g = rnd(-3.2, .05), v = rnd(160, 1000) * U; S.add({ x: b.x, y: b.y - 10, vx: Math.cos(g) * v, vy: Math.sin(g) * v, g: 520, drag: 1.4, kind: 'streak', size: rnd(4, 9) * U, life: rnd(.6, 1.7), bounce: .4 }); } });
    S.lens.push(glass.dragonEye(S, -2.15, -.02), glass.fog(S, -1.05, W * .3, H * .74, Math.min(W, H) * .2), glass.claws(S, .02), glass.frost(S, end + .1, 1.8, .2));
    S.at_(.02, () => { S.shake(20); S.flash(.3); });
    const ROAR = [.8, 2.1]; // the jaws are open, the air shakes
    for (let q = ROAR[0]; q < ROAR[1] - .2; q += .17) S.at_(q, () => { const [x, y] = along(head(S.t)); S.ring({ x, y, r0: fat * 2, r1: Math.hypot(W, H) * .6, w: 7, life: .75 }); });
    S.at_(end, () => { S.kick(40); glass.toCamera(S, b.x, b.y - 20, 34); });
    const head = (t) => { const k = ramp(t, a, end); return (k * .75 + k ** 3 * .25) * L + Math.max(0, t - end) * body * 1.7; };
    return { update(t) { const d = head(t); grow(S, end - .05, end + .5); if (t < end - .05) S.flame.on = 0; settle(S, end, 1.1); if (t > ROAR[0] && t < ROAR[1]) S.shake(11);
      if (t > a && t < end + .6) for (let i = 0; i < 4 + S.pw * 5; i++) { const q = d - rnd(body); if (q < 0 || q > L) continue; const [x, y] = along(q); S.add({ x: x + rnd(-fat, fat) * .7, y: y + rnd(-fat, fat) * .7, vx: rnd(-30, 30), vy: -rnd(20, 130), turb: 130, size: rnd(4, 11) * U, life: rnd(.5, 1.3) }); } },
    over(c, t) {
      if (t < a || t > end + .75) return; const d = head(t), pal = S.lv.pal;
      const seg = []; for (let i = SEG; i >= 0; i--) { const q = d - i * gap; if (q <= 0 || q >= L) continue; const [x, y] = along(q), [x2, y2] = along(q + 3), an = Math.atan2(y2 - y, x2 - x), wob = Math.sin(t * 11 - i * .42) * fat * .28 * (i / SEG), r = fat * (i < 5 ? .78 + i * .05 : (1 - (i / SEG) ** 1.5) * 1.02 + .06); seg.push({ i, x: x - Math.sin(an) * wob, y: y + Math.cos(an) * wob, an, r }); }
      c.globalCompositeOperation = 'lighter'; seg.forEach((s) => { const q = s.r * 5.4; c.globalAlpha = .16; c.drawImage(glow(S.lv.prism ? S.lv.prism[s.i % 7] : pal[1]), s.x - q / 2, s.y - q / 2, q, q); });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const tone = (s) => (S.lv.prism ? S.lv.prism[(s.i >> 2) % 7] : pal[1]), disc = (s, r, dy, col) => { c.fillStyle = col; c.beginPath(); c.arc(s.x - Math.sin(s.an) * dy, s.y + Math.cos(s.an) * dy, r, 0, TAU); c.fill(); };
      const side = (s) => (Math.cos(s.an) < 0 ? -1 : 1), within = (s, f) => { c.save(); c.translate(s.x, s.y); c.rotate(s.an); c.scale(1, side(s)); f(s.r); c.restore(); };
      seg.forEach((s) => within(s, (r) => {
        if (s.i % 2 === 0 && s.i > 2) { const w = 1 + .25 * Math.sin(t * 10 + s.i); c.fillStyle = s.i % 4 ? pal[2] : pal[3]; c.beginPath(); c.moveTo(r * .7, -r * .5); c.quadraticCurveTo(-r * .2, -r * 2 * w, -r * 2, -r * 2.5 * w); c.quadraticCurveTo(-r * 1.2, -r * 1.2, -r * .9, -r * .4); c.fill(); }
        if (s.i === 11 || s.i === 26) for (const leg of [-.7, .7]) { const sw = Math.sin(t * 9 + leg * 3 + s.i) * r * .35; c.strokeStyle = pal[0]; c.lineCap = c.lineJoin = 'round'; c.lineWidth = r * .62; c.beginPath(); c.moveTo(leg * r, r * .5); c.lineTo(leg * r - r * .9, r * 1.7); c.lineTo(leg * r + r * .1 + sw, r * 2.5); c.stroke(); c.strokeStyle = pal[3]; c.lineWidth = r * .17; for (const k of [-.5, 0, .5]) { c.beginPath(); c.moveTo(leg * r + r * .1 + sw, r * 2.5); c.lineTo(leg * r + r * .75 + sw, r * 2.75 + k * r * .9); c.stroke(); } }
      }));
      seg.forEach((s) => disc(s, s.r * 1.1, 0, pal[0])); seg.forEach((s) => disc(s, s.r * .92, -s.r * .12 * side(s), tone(s))); seg.forEach((s) => disc(s, s.r * .34, s.r * .56 * side(s), pal[3])); seg.forEach((s) => disc(s, s.r * .3, -s.r * .52 * side(s), pal[2]));
      c.lineCap = 'round'; seg.forEach((s) => s.i % 2 && s.i > 2 && within(s, (r) => { c.globalAlpha = .55; c.strokeStyle = pal[0]; c.lineWidth = r * .1; c.beginPath(); c.arc(-r * .55, -r * .05, r * .6, -1, .75); c.stroke(); }));
      seg.forEach((s) => { if (s.i) return; c.save(); c.translate(s.x, s.y); c.rotate(s.an); c.scale(1, side(s)); const col = tone(s);
        if (s.i === 0) { const r = fat * 1.75; // head
          c.strokeStyle = pal[3]; c.lineWidth = r * .2; c.lineCap = 'round'; for (const o of [0, .34]) { c.beginPath(); c.moveTo(-r * (.1 + o), -r * .6); c.quadraticCurveTo(-r * (.9 + o), -r * 1.15, -r * (1.75 + o), -r * (1.65 - o)); c.stroke(); }
          for (let m = 0; m < 6; m++) { c.fillStyle = m % 2 ? pal[2] : pal[1]; const y = -r * .5 + m * r * .24, w = Math.sin(t * 14 + m) * r * .18; c.beginPath(); c.moveTo(-r * .2, y - r * .2); c.quadraticCurveTo(-r * 1.1, y - r * .1 + w, -r * 1.9, y + w * 2); c.quadraticCurveTo(-r, y + r * .25 + w, -r * .2, y + r * .2); c.fill(); }
          const jaw = .2 + .13 * Math.sin(t * 9) + .5 * ramp(t, ROAR[0] - .1, ROAR[0] + .1) * (1 - ramp(t, ROAR[1] - .2, ROAR[1])); c.fillStyle = pal[0]; c.save(); c.rotate(jaw); c.beginPath(); c.moveTo(-r * .3, r * .2); c.lineTo(r * 1.5, r * .34); c.quadraticCurveTo(r * 1.3, r * .72, r * .2, r * .78); c.closePath(); c.fill(); c.restore();
          c.fillStyle = col; c.beginPath(); c.moveTo(-r * .7, r * .5); c.quadraticCurveTo(-r * .9, -r * .9, r * .1, -r * .86); c.quadraticCurveTo(r * .7, -r * .8, r * .95, -r * .38); c.quadraticCurveTo(r * 1.6, -r * .5, r * 1.85, -r * .06); c.quadraticCurveTo(r * 1.85, r * .3, r * 1.4, r * .28); c.lineTo(r * .3, r * .36); c.closePath(); c.fill();
          c.fillStyle = '#fff'; for (const x of [1.45, 1.12, .8]) { c.beginPath(); c.moveTo(r * x, r * .26); c.lineTo(r * (x - .09), r * .56); c.lineTo(r * (x - .2), r * .28); c.fill(); }
          c.beginPath(); c.ellipse(r * .42, -r * .36, r * .26, r * .17, .3, 0, TAU); c.fill(); c.fillStyle = '#031f42'; c.beginPath(); c.ellipse(r * .47, -r * .36, r * .07, r * .16, .1, 0, TAU); c.fill();
          c.strokeStyle = pal[2]; c.lineWidth = r * .09; c.beginPath(); c.moveTo(r * 1.6, r * .05); c.bezierCurveTo(r * 1.4, r * 1.1, r * .3, r * 1.2 + Math.sin(t * 8) * r * .3, -r * .9, r * 1.5 + Math.sin(t * 8 + 1) * r * .4); c.stroke(); }
        c.restore(); });
    } };
  } },

{
  make(S) {
    const { W, H, base: b, U } = S, end = 1.55, gone = 4.05, wide = W > H, span = wide ? H * .5 : Math.min(W * .52, H * .36), to = wide ? [W * .6, H * .42] : [W * .5, H * .44];
    S.at_(end, () => { S.ignite(); S.shake(14 + S.pw * 10); S.flash(.6); S.ring({ r1: 360 * U, w: 14 }); S.ring({ r1: 300 * U, flat: .28, y: b.y, w: 12, life: 1.2 }); S.embers(b.x, b.y - 30, 70 + S.pw * 80); });
    S.at_(2.72, () => { S.shake(9); S.ring({ x: to[0], y: to[1], r1: span * 1.5, w: 10 }); });
    const m = Math.min(W, H * .7);
    S.lens.push(glass.birdPeek(S, -2.25, -1.4, -1, H * .52, m * .3), glass.birdPeek(S, -1.28, -.45, 1, H * .34, m * .42), glass.tail(S, -.45, .75));
    [[.2, .3, .62, .7, '#ff4d5e'], [.74, .62, .9, 2.5, '#ff9a2e'], [.16, .7, 1.3, -.5, '#a777ff'], [.82, .2, 1.1, 1.9, '#45b7ff']].forEach(([x, y, d, r, q]) => S.lens.push(glass.feather(S, end + 1.17 + d, x * W, y * H, m * .24, r, q)));
    S.at_(end, () => { S.kick(34); glass.toCamera(S, b.x, b.y - 30, 44, .6); });
    const pose = (t) => { const k = outC(ramp(t, end, end + 1.15)), hov = Math.sin(t * 2.6) * 7 * U; return { x: lerp(b.x, to[0], k), y: lerp(b.y - S.size * .6, to[1], k) + hov * k, s: lerp(.1, 1, k) * span, a: ramp(t, end, end + .15) * (1 - ramp(t, gone - .5, gone)), flap: Math.sin((t - end) * 5.4 + .6) * lerp(.62, .2, ramp(t, end + 1.1, end + 2)) }; };
    const feather = (c, L, w, bend, g) => { c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * .3, -w + bend * .3, L * .75, -w * .8 + bend * .8, L, bend); c.bezierCurveTo(L * .75, w * .7 + bend * .7, L * .3, w + bend * .2, 0, 0); c.fill(); };
    const grad = (c, L, i) => { const p = S.lv.pal, q = S.lv.prism, g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, p[3]); g.addColorStop(.18, p[2]); g.addColorStop(.46, p[1]); g.addColorStop(.72, p[0]); g.addColorStop(.86, q ? q[(i * 3) % 7] : p[0]); g.addColorStop(1, rgba(q ? q[(i * 3) % 7] : p[0], .15)); return g; };
    return { update(t) {
      grow(S, .75, end); settle(S, end, 1.2); if (t < end) { S.flame.size *= .55; S.shakeA = Math.max(S.shakeA, ramp(t, 1, end) * 4); }
      if (t > end && t < gone) { const q = pose(t); for (let i = 0; i < 4 + S.pw * 8; i++) { const side = rnd() < .5 ? -1 : 1, r = rnd(.15, 1) * q.s; S.add({ x: q.x + side * r * .95, y: q.y - r * (.25 + q.flap * .7) + rnd(-20, 40) * U, vx: side * rnd(0, 60), vy: rnd(10, 150), turb: 110, size: rnd(3, 10) * U, life: rnd(.6, 1.9) }); } }
    },
    over(c, t) {
      if (t < end || t > gone) return; const { x, y, s, a, flap } = pose(t); c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
      const q = s * 2.3; c.globalAlpha = a * .45; c.drawImage(glow(S.lv.pal[1]), -q / 2, -q / 2, q, q);
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 7; i++) { c.save(); c.globalAlpha = a * .92; c.rotate(Math.PI / 2 + (i - 3) * .17 + Math.sin(t * 3 + i) * .05); c.translate(s * .12, 0); const L = s * (1.02 - Math.abs(i - 3) * .1); feather(c, L, s * .05, Math.sin(t * 4 + i * .8) * s * .09, grad(c, L, i)); c.restore(); }
      for (const side of [-1, 1]) { c.save(); c.scale(side, 1); c.translate(s * .05, -s * .06);
        for (const layer of [0, 1]) for (let i = 0; i < 12 - layer * 3; i++) { const n = 11 - layer * 3, k = i / n, root = s * (.03 + k * .34) * (1 - layer * .15), ang = lerp(1.05, -.62, k) - flap * (.35 + k * .95), L = s * (layer ? .42 : .62) * (.62 + .5 * Math.sin(k * 2.2 + .35)); c.save(); c.globalAlpha = a * (layer ? .95 : .9); c.rotate(-.36 - flap * .55); c.translate(root, 0); c.rotate(ang + .36); feather(c, L, s * (layer ? .045 : .055), s * .06 * (1 - k), grad(c, L, i + layer * 2)); c.restore(); }
        c.restore(); }
      c.globalAlpha = a; const p = S.lv.pal, bg = c.createLinearGradient(0, -s * .42, 0, s * .28); bg.addColorStop(0, p[2]); bg.addColorStop(.45, p[3]); bg.addColorStop(1, p[1]); c.fillStyle = bg;
      c.beginPath(); c.moveTo(0, s * .3); c.bezierCurveTo(-s * .17, s * .1, -s * .13, -s * .1, -s * .05, -s * .2); c.bezierCurveTo(-s * .03, -s * .28, -s * .08, -s * .36, 0, -s * .41); c.bezierCurveTo(s * .09, -s * .4, s * .07, -s * .28, s * .05, -s * .2); c.bezierCurveTo(s * .13, -s * .1, s * .17, s * .1, 0, s * .3); c.fill();
      for (let i = 0; i < 5; i++) { c.save(); c.translate(-s * .01, -s * .39); c.rotate(-Math.PI / 2 - .85 + i * .3 + Math.sin(t * 5 + i) * .05); feather(c, s * (.2 - Math.abs(i - 2) * .025), s * .016, s * .02, grad(c, s * .2, i)); c.restore(); }
      c.fillStyle = p[0]; c.beginPath(); c.moveTo(s * .05, -s * .37); c.lineTo(s * .145, -s * .325); c.lineTo(s * .045, -s * .315); c.fill(); c.fillStyle = '#031f42'; c.beginPath(); c.arc(s * .025, -s * .35, s * .011, 0, TAU); c.fill(); c.restore();
    } };
  } },
];

// An award is struck: the medal falls on the sparks at .33 s (see .forge in app.css).
SCENES.award = { bare: true,
  make(S) {
    const x = S.W / 2, y = S.H * .4;
    S.at_(.33, () => { S.shake(18); S.flash(.55); S.ring({ x, y, r1: 300 * S.U, w: 16 }); S.ring({ x, y, r1: 420 * S.U, w: 6, life: 1.3 });
      for (let i = 0; i < 240; i++) { const a = rnd(TAU), v = rnd(260, 1100) * S.U; S.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, drag: 1.4, kind: 'streak', size: rnd(4, 10) * S.U, life: rnd(.6, 1.8) }); } });
    return { update(t, dt) { if (t > .4 && Math.random() < dt * 26) S.add({ x: rnd(S.W), y: S.H + 10, vx: rnd(-20, 20), vy: -rnd(90, 260) * S.U, turb: 120, size: rnd(3, 8) * S.U, life: rnd(1.5, 3.5) }); } };
  } };

// An ordinary day: one leap from yesterday's step, about two seconds, same fire.
SCENES.daily = {
  make(S) {
    const from = S.at - 1, t0 = .62, end = 1.2, b = S.base;
    S.at_(end, () => { S.ignite(); S.shake(5 + S.pw * 7); S.flash(.12 + S.pw * .2); S.ring({ r1: (150 + S.pw * 130) * S.U, flat: .32, y: b.y });
      for (let i = 0; i < 40 + S.pw * 110; i++) { const a = rnd(-2.9, -.24), v = rnd(200, 720) * S.U; S.add({ x: b.x, y: b.y - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: 1.1, kind: 'streak', size: rnd(4, 9) * S.U, life: rnd(.5, 1.3), bounce: .4 }); } });
    return { update(t) {
      const f = S.flame; grow(S, .3, .6);
      if (t < end) { const k = ramp(t, t0, end); f.x = lerp(from + .5, S.at + .5, k) * S.col; f.y = lerp(S.top(from), S.top(S.at), k) - Math.sin(k * Math.PI) * 130 * S.U + 3; f.lean = -.5 * Math.sin(k * Math.PI); if (k > 0) S.embers(f.x, f.y - 20, 3 + S.pw * 4, { p: { vx: rnd(-60, 10), vy: rnd(-40, 60), life: rnd(.4, .9) } }); }
      else { f.x = b.x; f.y = b.y; f.lean *= .8; settle(S, end, .8); }
    } };
  } };

// Length from zero, with time for the tune to end. pre = seconds before zero, when somebody looks in.
[5.8, 5.7, 5.6, 7, 6.9, 7.1, 7.2, 7.5, 8.1, 6.8].forEach((d, i) => { SCENES[i].length = d; }); SCENES[8].pre = 2.2; SCENES[9].pre = 2.4;
SCENES.daily.length = 3.4; SCENES.award.length = 3;
