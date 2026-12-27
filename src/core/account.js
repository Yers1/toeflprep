// Optional Google account (Supabase Auth). Neither practice nor buying Pro needs it;
// signed in, Pro and progress follow the learner to every device.
// Signed in, the whole progress blob (store.js) lives in one row per user;
// row-level security lets each user read and write only their own row.
// The library loads only for people who have signed in (or are signing in).
import { load, mergeData } from './store.js';
import { toast } from './ui.js';
import { track } from './track.js';

const SB_URL = 'https://skkhnxkgxcvthacmubjf.supabase.co';
const SB_KEY = 'sb_publishable__IlLb_NZtyd5wn2uh1Jzcg_Fy1Q55ep'; // publishable: safe in the page, RLS guards the data
const FLAG = 'tp3:acct'; // set once this browser started a sign-in
const AFTER = 'tp3:after'; // route to open after the Google round trip
// Google shows the host it returns to. Through Supabase that is its technical address,
// so on the live site Google returns to our own auth.html, which leaves the reply in BACK.
const GOOGLE_ID = '163645377087-cjt4jjma71hnal0negd3l0it8i75v06i.apps.googleusercontent.com';
const BACK = 'tp3:google';
const NONCE = 'tp3:nonce';

let sb = null;
let user = null;

const take = (k) => { try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v; } catch { return null; } };
const flag = (v) => { try { if (v === undefined) return localStorage.getItem(FLAG); if (v) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch { return null; } };

async function client() {
  if (!sb) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.97.0/+esm');
    sb = createClient(SB_URL, SB_KEY, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } });
  }
  return sb;
}

export const currentUser = () => user;

// Google refuses to sign people in inside the browsers of Instagram, TikTok, Facebook and other apps.
export const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|; wv\)/i.test(navigator.userAgent);

// Called once at start-up. Resolves to the signed-in user or null.
export const ready = (async () => {
  const back = new URLSearchParams(location.search);
  const google = take(BACK);
  if (!flag() && !back.has('code')) return null;
  try {
    const c = await client();
    const token = google && new URLSearchParams(google).get('id_token');
    const { data, error } = token
      ? await c.auth.signInWithIdToken({ provider: 'google', token, nonce: take(NONCE) })
      : await c.auth.getSession(); // also finishes the ?code= exchange after Google
    if (error) console.warn('Account:', error.message);
    user = data.session?.user || null;
    if (google !== null || back.has('code') || back.has('error')) {
      const to = take(AFTER) || '#/';
      history.replaceState(null, '', location.pathname + to);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    if (user) await sync(true);
    else flag(false);
  } catch (err) {
    console.warn('Account:', err.message);
  }
  if (google !== null) track('sign_in_done', { ok: !!user }); // back from Google; the address tells from where
  if (google !== null) toast(user ? `Signed in as ${user.email}` : 'Sign-in did not finish. Please try again.', user ? 'info' : 'error');
  return user;
})();

// False when the account server is down (a paused project has no address at all).
export const signInWorks = () => fetch(`${SB_URL}/auth/v1/settings`, { headers: { apikey: SB_KEY }, signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false);

export async function signIn(after = location.hash || '#/') {
  if (IN_APP) throw new Error('Google does not allow sign-in inside this app. Open 6climb.com in Safari or Chrome and sign in there.');
  try { sessionStorage.setItem(AFTER, after); } catch { /* ignore */ }
  flag(true);
  if (location.hostname === '6climb.com') {
    const nonce = crypto.randomUUID();
    sessionStorage.setItem(NONCE, nonce);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)); // Google gets the hash, Supabase checks it against the nonce
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: GOOGLE_ID, redirect_uri: 'https://6climb.com/auth', response_type: 'id_token', scope: 'openid email profile',
      nonce: [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join(''),
    });
    return;
  }
  const c = await client();
  const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  if (error) throw error;
}

export async function signOut() {
  if (sb) await sb.auth.signOut();
  user = null;
  flag(false);
  window.dispatchEvent(new Event('tp:account'));
}

// "Delete all progress" while signed in: remove the account copy too, then sign out.
export async function deleteCloud() {
  clearTimeout(timer);
  const { error } = await sb.from('progress').delete().eq('user_id', user.id);
  if (error) throw new Error('Could not delete the copy in your account, so nothing was deleted. Check the connection and try again.');
  await signOut();
}

// Pull the account copy into this device, then write the union back.
// first = right after sign-in: show what came down (tp:data) once.
async function sync(first = false) {
  const c = await client();
  if (!user) return;
  const { data: row, error } = await c.from('progress').select('data').maybeSingle();
  if (error) return console.warn('Sync:', error.message);
  if (row?.data) mergeData(row.data, { silent: !first });
  const r = await c.from('progress').upsert({ user_id: user.id, data: load(), updated_at: new Date().toISOString() });
  if (r.error) console.warn('Sync:', r.error.message);
}

// Every change is saved to the account a few seconds later, and right away when the tab is hidden.
let timer = 0;
window.addEventListener('tp:data', () => { if (user) { clearTimeout(timer); timer = setTimeout(sync, 3000); } });
document.addEventListener('visibilitychange', () => { if (user && document.hidden) { clearTimeout(timer); sync(); } });
