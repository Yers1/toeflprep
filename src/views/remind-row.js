// One line under a finished test: put tomorrow's practice into the person's own calendar. No sign-in, no e-mail.
// Of the first four buyers all four came back on another day before paying; of the people who never came back, none paid (Dec 2026).
import { html, mount, $, icon } from '../core/ui.js';
import { track } from '../core/track.js';
import { translate } from '../core/i18n.js';

const OFF = 'tp3:remind-off';
const off = () => { try { return localStorage.getItem(OFF); } catch { return ''; } };
const setOff = () => { try { localStorage.setItem(OFF, '1'); } catch { /* storage blocked: it is gone from this page only */ } };
let seen = false;

const stamp = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '');
// to: the hash of the next task. Tomorrow at this time, 15 minutes, seven days in a row.
export function remindUrl(to, title, now = new Date(), apple = false) {
  const at = new Date(now); at.setDate(at.getDate() + 1); at.setSeconds(0, 0);
  if (apple) return `/api/remind?${new URLSearchParams({ at: +at, to, title })}`;
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE', text: title, dates: `${stamp(at)}/${stamp(new Date(+at + 9e5))}`, recur: 'RRULE:FREQ=DAILY;COUNT=7',
    details: `https://6climb.com/app?utm_source=reminder#${to}` })}`;
}

export function remindRow(el, to, where) {
  if (!el || !to || off()) return;
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  const say = (s) => translate(s) ?? s;
  mount(el, html`<div class="card list save-row">
    <a class="li js-remind" href="${remindUrl(to, `6climb: ${say('15 minutes of TOEFL practice')}`, new Date(), apple)}" target="_blank" rel="noopener">${icon('plan')}<span class="li-in"><span class="li-text">Practice again tomorrow<small>Put 15 minutes a day into your calendar, for 7 days. Free, no sign-in.</small></span></span></a>
    <button class="save-x" type="button" aria-label="Close and do not show again"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
  </div>`);
  $('.js-remind', el).addEventListener('click', () => { track('remind_clicked', { where }); setOff(); });
  $('.save-x', el).addEventListener('click', () => { track('remind_closed', { where }); setOff(); el.replaceChildren(); });
  if (seen || !('IntersectionObserver' in window)) return;
  setTimeout(() => new IntersectionObserver(([e], io) => { // on the screen, above the bottom menu; once per visit
    if (!e.isIntersecting || seen) return;
    seen = true;
    io.disconnect();
    track('remind_shown', { where });
  }, { threshold: 1, rootMargin: '0px 0px -90px' }).observe(el), 1500);
}
