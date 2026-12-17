// Small helpers of the fire engine.
export const TAU = Math.PI * 2;
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const outC = (t) => 1 - (1 - t) ** 3;
export const inC = (t) => t ** 3;
export const inOut = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const pick = (a) => a[(Math.random() * a.length) | 0];

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join()})`; };
export const FONT = 'Manrope, system-ui, sans-serif';
export const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;

// a soft ball of light, drawn once per colour
const sprites = {};
export function glow(c) {
  if (sprites[c]) return sprites[c];
  const s = document.createElement('canvas'); s.width = s.height = 64;
  const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.16, rgba(c, 1)); g.addColorStop(.42, rgba(c, .36)); g.addColorStop(1, rgba(c, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (sprites[c] = s);
}
