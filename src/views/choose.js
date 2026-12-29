// The first visit to Home: iBT or ITP? main.js saves the answer from ?exam= and never asks again; the switch on Home changes it.
import { html, mount, icon } from '../core/ui.js';
import { settings } from '../core/store.js';
import { track } from '../core/track.js';

const TESTS = [
  ['ibt', 'TOEFL iBT', 'Score 1–6', '#/', 'Reading, listening, writing, speaking', 'ETS, at a test center or at home'],
  ['itp', 'TOEFL ITP', 'Score 310–677', '#/itp', 'Listening, grammar, reading', 'Your school or university'],
];

export default function choose(outlet) {
  mount(outlet, html`<section class="page choose"><div class="choose-logo"></div>
    <h1>Choose your test</h1><p class="muted">Take the test that your school or program names.</p>
    <nav aria-label="Choose your test">${TESTS.map(([id, name, score, href, parts, who]) => html`<a class="card" href="${href}?exam=${id}">
      <strong>${name}</strong><b>${score}</b><span>${icon('tests')}<i>${parts}</i></span><span>${icon('profile')}<i>${who}</i></span></a>`)}</nav>
    <p class="muted">We remember your choice. You can change it on Home.</p></section>`);
  const logo = document.querySelector('.nav .brand svg')?.cloneNode(true);
  if (logo) outlet.querySelector('.choose-logo').append(logo);
  track('exam_asked');
  // Signed in: the answer given on another device arrives while this screen is open.
  const known = () => { if (settings().examPicked) window.dispatchEvent(new Event('hashchange')); };
  window.addEventListener('tp:data', known);
  return () => window.removeEventListener('tp:data', known);
}
