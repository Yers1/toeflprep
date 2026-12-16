// Optional Google account (Supabase Auth). Free practice needs none; buying Pro
// asks for it so Pro and progress follow the learner to every device.
// Signed in, the whole progress blob (store.js) lives in one row per user;
// row-level security lets each user read and write only their own row.
// The library loads only for people who have signed in (or are signing in).
import { load, mergeData } from './store.js';

const SB_URL = 'https://skkhnxkgxcvthacmubjf.supabase.co';
const SB_KEY = 'sb_publishable__IlLb_NZtyd5wn2uh1Jzcg_Fy1Q55ep'; // publishable: safe in the page, RLS guards the data
const FLAG = 'tp3:acct'; // set once this browser started a sign-in
const AFTER = 'tp3:after'; // route to open after the Google round trip

let sb = null;
let user = null;

const flag = (v) => { try { if (v === undefined) return localStorage.getItem(FLAG); if (v) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch { return null; } };

async function client() {
  if (!sb) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.97.0/+esm');
    sb = createClient(SB_URL, SB_KEY, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } });
  }
  return sb;
}

export const currentUser = () => user;

// Called once at start-up. Resolves to the signed-in user or null.
export const ready = (async () => {
  const back = new URLSearchParams(location.search);
  if (!flag() && !back.has('code')) return null;
  try {
    const c = await client();
    const { data } = await c.auth.getSession(); // also finishes the ?code= exchange after Google
    user = data.session?.user || null;
    if (back.has('code') || back.has('error')) {
      let to = '#/';
      try { to = sessionStorage.getItem(AFTER) || '#/'; sessionStorage.removeItem(AFTER); } catch { /* ignore */ }
      history.replaceState(null, '', location.pathname + to);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    if (user) await sync(true);
    else flag(false);
  } catch (err) {
    console.warn('Account:', err.message);
  }
  return user;
})();

// False when the account server is down (a paused project has no address at all).
export const signInWorks = () => fetch(`${SB_URL}/auth/v1/settings`, { headers: { apikey: SB_KEY }, signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false);

export async function signIn(after = location.hash || '#/') {
  try { sessionStorage.setItem(AFTER, after); } catch { /* ignore */ }
  flag(true);
  const c = await client();
  const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  if (error) throw error;
}

export async function signOut() {
  if (sb) await sb.auth.signOut();
  user = null;
  flag(false);
}

// "Delete all progress" while signed in: remove the account copy too, then sign out.
export async function deleteCloud() {
  clearTimeout(timer);
  const { error } = await sb.from('progress').delete().eq('user_id', user.id);
  if (error) console.warn('Delete:', error.message);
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
