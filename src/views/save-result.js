// One line under an AI-checked result: sign in with Google and the result is kept in the account.
// Closed once, it never comes back in this browser. Nothing for signed-in people, and nothing inside
// Instagram, TikTok and other apps, where Google refuses to sign people in.
import { html, mount, $, icon } from '../core/ui.js';
import { track } from '../core/track.js';

const OFF = 'tp3:save-off';
const closed = () => { try { return !!localStorage.getItem(OFF); } catch { return false; } };
const shown = new Set(); // one save_shown for a result, though its page is drawn again after every check

// id: the saved attempt. Google comes back to its page: the task's own address opens empty.
export async function saveRow(el, id, where) {
  if (!el || closed()) return;
  // Loaded here, not at the top: npm test opens these views without a browser, and sign-in needs one.
  const [acc, win] = await Promise.all([import('../core/account.js'), import('./sign-in.js')]).catch(() => []);
  if (!win || acc.IN_APP || await acc.ready || !el.isConnected) return;
  mount(el, html`<div class="card list save-row">
    <button class="li js-save" type="button">${icon('profile')}<span class="li-in"><span class="li-text">Save this result<small>Now it is only in this browser. Sign in with Google, free.</small></span></span></button>
    <button class="save-x" type="button" aria-label="Close and do not show again"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
  </div>`);
  $('.js-save', el).addEventListener('click', (e) => { track('save_clicked', { where }); win.goGoogle(e.currentTarget, `#/report/${id}`); });
  $('.save-x', el).addEventListener('click', () => {
    track('save_closed', { where });
    try { localStorage.setItem(OFF, '1'); } catch { /* storage blocked: it is gone from this page only */ }
    el.replaceChildren();
  });
  if (shown.has(id) || !('IntersectionObserver' in window)) return;
  // On the screen, above the bottom menu. The wait skips the page's own scroll to the score.
  setTimeout(() => new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting || shown.has(id)) return;
    shown.add(id);
    io.disconnect();
    track('save_shown', { where });
  }, { threshold: 1, rootMargin: '0px 0px -90px' }).observe(el), 1500);
}
