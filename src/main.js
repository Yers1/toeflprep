// App entry: hash router, shell navigation, theme.

import { settings, aiQuota } from './core/store.js';
import { findPaidCheckout } from './core/ai.js';
import { stopSpeaking } from './core/audio.js';
import { html, mount, $, $$, toast } from './core/ui.js';
import { track } from './core/track.js';
import { ready, currentUser, signOut } from './core/account.js'; // optional Google account: starts syncing if this browser signed in before
import { checkIn, streak, flameSvg } from './core/streak.js';

const routes = [
  { path: /^\/?$/, view: () => import('./views/home.js'), nav: 'home', title: 'Dashboard' },
  { path: /^\/signin\/?$/, view: () => import('./views/home.js'), nav: 'home', title: 'Sign in' }, // the landing page links here
  { path: /^\/practice\/?$/, view: () => import('./views/practice-hub.js'), nav: 'practice', title: 'Practice' },
  { path: /^\/practice\/([a-z_]+)\/?$/, view: () => import('./views/practice-task.js'), nav: 'practice', title: 'Practice', keys: ['task'] },
  { path: /^\/tests\/?$/, view: () => import('./views/tests.js'), nav: 'tests', title: 'Practice tests' },
  { path: /^\/flashcards\/?$/, view: () => import('./views/flashcards.js'), nav: 'flashcards', title: 'Flashcards' },
  { path: /^\/course\/?$/, view: () => import('./views/course.js'), nav: 'course', title: 'Course' },
  { path: /^\/course\/([\w-]+)\/?$/, view: () => import('./views/course.js'), nav: 'course', title: 'Course', keys: ['lesson'] },
  { path: /^\/lesson\/?$/, view: () => import('./views/course.js'), nav: 'course', title: 'Course' }, // old address
  { path: /^\/drill\/?$/, view: () => import('./views/drill.js'), nav: 'drill', title: 'Listening Drill' },
  { path: /^\/stages\/?$/, view: () => import('./views/stages.js'), nav: 'drill', title: 'Stages 4–8' },
  { path: /^\/hard\/?$/, view: () => import('./views/hard.js'), nav: 'drill', title: 'Hard Repeat' },
  { path: /^\/official\/?$/, view: () => import('./views/official.js'), nav: 'official', title: 'ETS practice tests' },
  { path: /^\/official\/([\w-]+)\/?$/, view: () => import('./views/official.js'), nav: 'official', title: 'ETS practice test', keys: ['id'] },
  { path: /^\/test\/([\w-]+)\/?$/, view: () => import('./views/test-runner.js'), nav: 'tests', title: 'Test', keys: ['id'], focus: true },
  { path: /^\/report\/([\w-]+)\/?$/, view: () => import('./views/report.js'), nav: 'tests', title: 'Score report', keys: ['id'] },
  { path: /^\/criteria\/?$/, view: () => import('./views/criteria.js'), nav: 'criteria', title: 'Scoring criteria' },
  { path: /^\/plan\/?$/, view: () => import('./views/plan.js'), nav: 'plan', title: 'Study plan' },
  { path: /^\/resources\/?$/, view: () => import('./views/tests.js'), nav: 'tests', title: 'Tests' }, // old links: the resources page is gone
  { path: /^\/(help|feedback)\/?$/, view: () => import('./views/help.js'), nav: 'help', title: 'Help' },
  { path: /^\/admin\/?$/, view: () => import('./views/admin.js'), nav: 'admin', title: 'Help chats' },
  { path: /^\/errors\/?$/, view: () => import('./views/errors.js'), nav: 'errors', title: 'My repeating errors' },
  { path: /^\/history\/?$/, view: () => import('./views/history.js'), nav: 'history', title: 'History' },
  { path: /^\/profile\/?$/, view: () => import('./views/profile.js'), nav: 'profile', title: 'My profile' },
  { path: /^\/pro\/?$/, view: () => import('./views/pro.js'), nav: 'pro', title: 'Pro' },
  { path: /^\/settings\/?$/, view: () => import('./views/settings.js'), nav: 'settings', title: 'Settings' },
];

let cleanup = null;
let navToken = 0;

function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = h.split('?');
  return { path, query: Object.fromEntries(new URLSearchParams(query)) };
}

export function go(path) {
  location.hash = path.startsWith('#') ? path : `#${path}`;
}

async function render() {
  const token = ++navToken;
  const { path, query } = parseHash();
  const route = routes.find((r) => r.path.test(path));
  const outlet = $('#main');
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } }
  cleanup = null;
  stopSpeaking();

  $$('.nav a').forEach((a) => a.setAttribute('aria-current', route && a.dataset.nav === route.nav ? 'page' : 'false'));
  document.body.classList.toggle('focus-mode', !!route?.focus);
  proButton(route);

  if (!route) {
    mount(outlet, html`<section class="page"><h1>Page not found</h1><p><a href="#/">Back to the dashboard</a></p></section>`);
    return;
  }
  const params = {};
  const m = path.match(route.path);
  (route.keys || []).forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
  document.title = `${route.title} · 6climb`;
  track('$pageview', { route: route.nav, ...params });

  try {
    const mod = await route.view().catch((err) => {
      // A tab opened before a release mixes its old modules with the new view: load the page again, once.
      // The address stays, so a Pro code from the checkout is not lost.
      let last = Date.now();
      try { last = +sessionStorage.getItem('tp3:reload'); sessionStorage.setItem('tp3:reload', Date.now()); } catch { /* no storage: no reload, or it could loop */ }
      if (Date.now() - last < 60000) throw err;
      location.reload();
      return new Promise(() => {});
    });
    if (token !== navToken) return;
    // Fresh container per navigation so delegated listeners die with the view.
    const view = document.createElement('div');
    view.className = 'view';
    outlet.replaceChildren(view);
    const done = await mod.default(view, params, query);
    if (token !== navToken) { done?.(); return; } // left while the view was loading
    cleanup = done;
  } catch (err) {
    console.error(err);
    crash(err);
    mount(outlet, html`<section class="page"><h1>Something went wrong</h1><p class="error">${err.message}</p><p><a href="#/">Back to the dashboard</a></p></section>`);
  }
  if (!query.keepScroll) window.scrollTo({ top: 0 });
  outlet.focus({ preventScroll: true });
  if (path.startsWith('/signin')) {
    if (!(await ready)) (await import('./views/sign-in.js')).default('#/');
    history.replaceState(null, '', '#/');
    return;
  }
  daily();
}

// First visit of the day: the full-screen streak, then new achievements. Never over a running test, the Pro page,
// or a task and its result: there it hid the AI check button. It waits for the next page.
// By address, not by what is drawn: on a slow phone the page may still be loading.
function awardsAllowed() {
  const { path } = parseHash();
  const route = routes.find((r) => r.path.test(path));
  return !!route && !route.focus && route.nav !== 'pro' && !/^\/(practice|report)\/./.test(path);
}
let dailyBusy = false;
async function daily() {
  if (dailyBusy || document.hidden) return;
  dailyBusy = true;
  try {
    await Promise.race([ready, new Promise((r) => { setTimeout(r, 2500); })]); // days from the account first
    const due = checkIn();
    if (!awardsAllowed()) return;
    const [show, awards] = await Promise.all([import('./views/streak.js'), import('./core/awards.js')]);
    if (due && awardsAllowed()) await show.default(); // checked again: files load slowly, the learner may be in a task by now
    if (!awardsAllowed()) return;
    const list = awards.newAwards();
    if (list.length) await show.showAwards(list);
  } catch (err) { console.warn('Streak:', err.message); } finally { dailyBusy = false; }
}
document.addEventListener('visibilitychange', daily); // a tab left open since yesterday
let dailySoon;
window.addEventListener('tp:data', () => { clearTimeout(dailySoon); dailySoon = setTimeout(daily, 1200); }); // for data that changes outside a task

function streakChip() {
  $('.js-streak').innerHTML = `${flameSvg()}<span>${streak().current}</span><span class="sr-only"> in a row. My profile</span>`;
}

// Top "Get Pro" button on every page; a quiet Pro badge once bought; none on the Pro page itself.
function proButton(route = routes.find((r) => r.path.test(parseHash().path))) {
  const proTop = $('.js-pro-top');
  if (!proTop) return;
  const pro = aiQuota().pro;
  proTop.innerHTML = pro ? 'Pro ✓' : 'Get Pro<span class="top-price">· $2.99</span>';
  proTop.classList.toggle('is-pro', pro);
  proTop.hidden = route?.nav === 'pro';
}

// Right end of the bar: "Sign in", or the learner's picture with a small menu.
const meTop = $('.js-me');
function accountButton() {
  const user = currentUser();
  const meta = user?.user_metadata || {};
  const name = settings().name || meta.full_name || meta.name || '';
  meTop.classList.toggle('is-in', !!user);
  if (!user) {
    meTop.removeAttribute('popovertarget');
    meTop.textContent = 'Sign in';
    return;
  }
  meTop.setAttribute('popovertarget', 'me-menu');
  mount(meTop, html`${meta.avatar_url ? html`<img src="${meta.avatar_url}" alt="" width="40" height="40" referrerpolicy="no-referrer">` : (name || user.email)[0].toUpperCase()}<span class="sr-only">Account</span>`);
  mount($('.js-me-who'), html`${name ? html`<strong>${name}</strong>` : ''}<span>${user.email}</span>`);
}
meTop.addEventListener('click', async () => { if (!currentUser()) (await import('./views/sign-in.js')).default(); });
const meMenu = $('#me-menu');
meMenu.addEventListener('beforetoggle', () => {
  const r = meTop.getBoundingClientRect();
  meMenu.style.top = `${r.bottom + 18}px`;
  meMenu.style.right = `${Math.max(12, document.documentElement.clientWidth - r.right)}px`;
});
meMenu.addEventListener('click', (e) => { if (e.target.closest('a, button')) meMenu.hidePopover(); });
$('.js-me-out').addEventListener('click', async () => { await signOut(); toast('Signed out. Progress stays on this device too.'); });
window.addEventListener('tp:account', accountButton);
ready.then(accountButton);

function applyTheme() {
  const t = settings().theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}

window.addEventListener('hashchange', render);
// "Practice again" links to the page already open: the address does not change, so draw it again here.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#/"]');
  if (a && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && a.getAttribute('href') === location.hash) { e.preventDefault(); render(); }
});
// Crashes learners meet, so they are seen before someone writes about them. At most 5 per page.
let crashes = 0;
const crash = (err) => { if (err && crashes++ < 5) track('app_error', { message: String(err.message || err).slice(0, 200), at: String(err.stack || '').split('\n')[1]?.trim().slice(0, 160) || '' }); };
window.addEventListener('error', (e) => crash(e.error));
window.addEventListener('unhandledrejection', (e) => crash(e.reason));
window.addEventListener('tp:data', () => { applyTheme(); proButton(); streakChip(); });

function openNav(open) {
  document.body.classList.toggle('nav-open', open);
  $('.nav-toggle').setAttribute('aria-expanded', String(open));
}
$('.nav-toggle').addEventListener('click', () => openNav(!document.body.classList.contains('nav-open')));
document.addEventListener('click', (e) => { if (e.target.closest('.nav a') || !e.target.closest('.nav')) openNav(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openNav(false); });

applyTheme();
checkIn(); // today counts before anything is drawn
streakChip();
render();
findPaidCheckout();
window.addEventListener('pageshow', (e) => { if (e.persisted) findPaidCheckout(); }); // Back from the checkout
import('./views/help.js').then((h) => h.checkReplies()).then((dot) => dot && $('[data-nav="help"]')?.classList.add('has-dot'));
