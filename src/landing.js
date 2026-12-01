// Landing: RU/EN switch and the report's week switch (bars settle from
// week 1 to week 4 once on load; the switch replays it).
import { track } from './core/track.js';

const root = document.documentElement;
const MAX = 6; // errors per 100 words at a full bar

function setLang(l) {
  root.dataset.lang = l;
  root.lang = l;
  try { localStorage.setItem('6c:lang', l); } catch { /* private mode */ }
  document.querySelectorAll('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === l)));
}

function showWeek(w) {
  document.querySelectorAll('[data-week]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.week === String(w))));
  document.querySelectorAll('.report-table tr[data-w1]').forEach((row) => {
    const w1 = Number(row.dataset.w1);
    const v = Number(w === 1 ? w1 : row.dataset.w4);
    row.querySelector('.bar-ghost').style.width = `${(w1 / MAX) * 100}%`;
    row.querySelector('.bar-fill').style.width = `${(v / MAX) * 100}%`;
    const now = row.querySelector('.now');
    now.textContent = v.toFixed(1);
    now.classList.toggle('down', v < w1);
  });
  document.querySelector('.report').classList.toggle('is-week1', w === 1);
}

document.addEventListener('click', (e) => {
  const lang = e.target.closest('[data-set-lang]');
  if (lang) setLang(lang.dataset.setLang);
  const week = e.target.closest('[data-week]');
  if (week) showWeek(Number(week.dataset.week));
});

setLang(root.dataset.lang || 'ru');
// The final state is set first, so the numbers are right even if the
// animation never plays; the bars then settle from week 1 to week 4.
showWeek(4);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.report-table tr[data-w1] .bar-fill').forEach((el) => {
    el.animate([{ width: el.previousElementSibling.style.width }, { width: el.style.width }], { duration: 1400, delay: 250, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
  });
}
track('$pageview', { route: 'landing' });
