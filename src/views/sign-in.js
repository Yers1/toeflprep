// The sign-in window: opened from the top bar, Settings, My profile and the landing page.
import { html, raw, mount, $, toast } from '../core/ui.js';
import { signIn, signInWorks } from '../core/account.js';

const G = raw('<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>');

export const googleButton = () => html`<button class="btn btn-google js-google" type="button">${G}<span>Continue with Google</span></button>`;

export async function goGoogle(btn, after) {
  btn.disabled = true;
  window.addEventListener('pageshow', () => { btn.disabled = false; }, { once: true }); // Back from Google
  try {
    if (!(await signInWorks())) throw new Error('Sign-in is not available right now. Your progress is still saved in this browser.');
    await signIn(after);
  } catch (err) {
    toast(err.message, 'error');
    btn.disabled = false;
  }
}

export default function signInWindow(after = location.hash || '#/') {
  const dlg = document.createElement('dialog');
  dlg.className = 'dialog sign-in';
  dlg.setAttribute('aria-labelledby', 'sign-in-title');
  mount(dlg, html`
    <form method="dialog"><button class="sign-in-x" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></form>
    <h2 id="sign-in-title">Sign in to 6climb</h2>
    <p>Your streak, results and Pro will open on any device.</p>
    ${googleButton()}
    <p class="small muted">New here? The same button creates your account. You can also practice without one. <a href="/privacy">Privacy</a></p>`);
  document.body.appendChild(dlg);
  $('.js-google', dlg).addEventListener('click', (e) => goGoogle(e.currentTarget, after));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // a click on the backdrop
  // Back on a phone closes the window: it has its own entry in the history, with the same address.
  let back = false;
  const onBack = () => { back = true; dlg.close(); };
  dlg.addEventListener('close', () => {
    dlg.remove();
    window.removeEventListener('popstate', onBack);
    if (!back) history.back();
  });
  dlg.showModal();
  history.pushState(null, '');
  window.addEventListener('popstate', onBack);
}
