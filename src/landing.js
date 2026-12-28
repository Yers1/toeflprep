// Landing interactions. Vanilla ports of 21st.dev patterns: Sliding Number
// (Motion Primitives, MIT) for the hero score, Text Rotate for the section
// word, Marquee and Container Scroll (CSS only, see landing.css).
import { track } from './core/track.js';
import { clip } from './core/clip.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
if (document.documentElement.classList.contains('ny')) import('./ny-glass.js').catch(() => {}); // till 13 Jan

// ---- language -------------------------------------------------------------
// RU and EN are separate pages (/ru and /). The cookie only tells vercel.json not to
// send a Russian browser from / back to /ru after the visitor picked EN.
const langs = document.querySelector('.lang-switch');
document.addEventListener('click', (e) => {
  const l = e.target.closest('[data-set-lang]')?.dataset.setLang;
  if (l) document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
  if (!e.target.closest('.lang-switch')) langs.open = false;
});

// ---- top bar: the island opens on phones, and marks the section on screen ---
const topRow = document.querySelector('.top-row');
const topToggle = document.querySelector('.top-toggle');
function openTop(open) {
  topRow.classList.toggle('is-open', open);
  topToggle.setAttribute('aria-expanded', String(open));
}
topToggle.addEventListener('click', () => openTop(!topRow.classList.contains('is-open')));
document.addEventListener('click', (e) => { if (e.target.closest('.top-nav a') || !e.target.closest('.top-row')) openTop(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { openTop(false); langs.open = false; } });
const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
  document.querySelector(`.top-nav a[href="#${en.target.id}"]`).toggleAttribute('aria-current', en.isIntersecting);
}), { rootMargin: '-45% 0px -54%' });
$$('.top-nav a').forEach((a) => spy.observe(document.querySelector(a.hash)));

// ---- sliding number: the hero band climbs 3.5 -> 6.0 ----------------------
const digits = $$('.score .digit');
digits.forEach((d) => {
  d.innerHTML = `<span>${[...'0123456789'].map((n) => `<span>${n}</span>`).join('')}</span>`;
});
function showScore(v) {
  const [a, b] = v.toFixed(1).split('.');
  [a, b].forEach((n, i) => { digits[i].firstChild.style.transform = `translateY(-${Number(n) * 10}%)`; });
}
const steps = [3.5, 4, 4.5, 5, 5.5, 6];
if (calm) showScore(6);
else {
  showScore(steps[0]);
  steps.slice(1).forEach((v, i) => setTimeout(() => showScore(v), 600 + i * 420));
}

// ---- rotating section word -----------------------------------------------
const WORDS = [['Writing', 'writing'], ['Speaking', 'speaking'], ['Reading', 'reading'], ['Listening', 'listening']];
$$('.rotate').forEach((box) => {
  box.innerHTML = WORDS.map(([w, c], i) => `<span class="w-${c}${i ? ' in' : ''}">${w}</span>`).join('');
  if (calm) return;
  let i = 0;
  setInterval(() => {
    const items = box.children;
    items[i].classList.add('out');
    const next = (i + 1) % items.length;
    items[next].classList.remove('out', 'in');
    const prev = i;
    setTimeout(() => { items[prev].classList.remove('out'); items[prev].classList.add('in'); }, 650);
    i = next;
  }, 2200);
});

// ---- one real task: Build a Sentence ---------------------------------------
const ANSWER = ['if', 'I', 'can find', 'someone', 'to cover'];
const slots = $$('.slots button');
const words = $$('.words button');
const filled = ANSWER.map(() => null);
const gap = document.documentElement.lang === 'ru' ? 'Место' : 'Gap';
function drawTask() {
  const full = !filled.includes(null);
  const state = !full ? 'open' : filled.every((w, i) => w === ANSWER[i]) ? 'ok' : 'bad';
  slots.forEach((b, i) => {
    b.textContent = filled[i] || '';
    b.className = !filled[i] ? '' : !full ? 'on' : filled[i] === ANSWER[i] ? 'ok' : 'bad';
    b.setAttribute('aria-label', filled[i] || `${gap} ${i + 1}`);
  });
  words.forEach((b) => b.setAttribute('aria-pressed', String(filled.includes(b.textContent))));
  $$('.verdict [data-state]').forEach((p) => { p.hidden = p.dataset.state !== state; });
  if (full) track('landing_task', { ok: state === 'ok' });
}
drawTask();
document.querySelector('.task').addEventListener('click', (e) => {
  const w = e.target.closest('button')?.textContent;
  if (!w) return;
  const at = filled.indexOf(w);
  if (at >= 0) filled[at] = null; // a placed word goes back, tapped in the sentence or below
  else if (filled.includes(null)) filled[filled.indexOf(null)] = w;
  else return;
  drawTask();
});

// ---- platform tabs --------------------------------------------------------
$$('.tabs [data-shot]').forEach((tab) => tab.addEventListener('click', () => {
  $$('.tabs [data-shot]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
  $$('.device-screen img').forEach((img) => img.classList.toggle('is-on', img.dataset.name === tab.dataset.shot));
  track('landing_tab', { tab: tab.dataset.shot });
}));

// ---- error report: bars settle from week 1 to the latest week --------------
const MAX = 6;
function showWeek(w) {
  $$('[data-week]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.week === String(w))));
  $$('.rows li[data-w1]').forEach((row) => {
    const w1 = Number(row.dataset.w1);
    const v = Number(w === 1 ? w1 : row.dataset.w4);
    row.querySelector('.bar-ghost').style.width = `${(w1 / MAX) * 100}%`;
    row.querySelector('.bar-fill').style.width = `${(v / MAX) * 100}%`;
    const now = row.querySelector('.now');
    now.textContent = v.toFixed(1);
    now.classList.toggle('down', v < w1);
  });
}
showWeek(4); // final numbers are right even if nothing animates
document.addEventListener('click', (e) => {
  const week = e.target.closest('[data-week]');
  if (week) showWeek(Number(week.dataset.week));
});

// ---- draw charts when they scroll into view --------------------------------
const io = 'IntersectionObserver' in window && !calm ? new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const ease = 'cubic-bezier(.16,1,.3,1)';
    const fade = (el, delay) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay, easing: ease, fill: 'backwards' });
    $$('.line-chart .line', en.target).forEach((el) => el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1600, easing: ease, fill: 'backwards' }));
    $$('.line-chart .pts circle', en.target).forEach((el, i) => fade(el, 150 + i * 220));
    $$('.line-chart .area, .line-chart .tag', en.target).forEach((el) => fade(el, 1300));
    $$('.meters span', en.target).forEach((el, i) => el.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1200, delay: i * 100, easing: ease, fill: 'backwards', pseudoElement: '::before' }));
    if (en.target.classList.contains('report')) {
      $$('.rows .bar-fill', en.target).forEach((el) => el.animate([{ width: el.previousElementSibling.style.width }, { width: el.style.width }], { duration: 1300, easing: 'cubic-bezier(.16,1,.3,1)' }));
    }
    $$('.words button', en.target).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: i * 90, easing: ease, fill: 'backwards' }));
    io.unobserve(en.target);
  });
}, { threshold: 0.35 }) : null;
if (io) $$('.task, .chart-card, .report, .t-rubric').forEach((el) => io.observe(el));

track('$pageview', { route: 'landing' });

// ---- video of the day
setTimeout(() => {
  clip();
  // On a computer it floats in the corner: at the end of the page it would lie on the footer links, on the winter first screen on the Start button.
  const busy = new Set();
  const io = new IntersectionObserver((list) => {
    list.forEach((e) => busy[e.isIntersecting ? 'add' : 'delete'](e.target));
    if (matchMedia('(min-width: 901px)').matches) clip(!busy.size);
  });
  io.observe(document.querySelector('.foot-end'));
  if (document.documentElement.classList.contains('ny')) io.observe(document.querySelector('.hero-inner'));
}, 2500);
