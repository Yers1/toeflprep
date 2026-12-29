// Anonymous usage events to PostHog's capture API. No SDK, no cookies, no
// response text: only event names, the route and a random per-browser id.
// The one exception is the feedback form, which sends what the user typed there.
// ponytail: raw capture endpoint instead of posthog-js; switch to the SDK if
// we ever need session replay or feature flags.

const KEY = 'phc_BgMB7U5L32zKf3YH45yFFmuUujTgzajS9TYn7vXAoqQR'; // PostHog project 6climb (public key)
// Same-origin path proxied to eu.i.posthog.com by vercel.json, so ad blockers
// that block posthog.com do not drop events (or feedback).
const URL_ = '/c6/i/v0/e'; // no trailing slash: Vercel 404s it

function uid() {
  try {
    let v = localStorage.getItem('tp3:uid');
    if (!v) localStorage.setItem('tp3:uid', (v = crypto.randomUUID()));
    return v;
  } catch { return 'anon'; }
}

// Where this browser first came from: the referring site (tiktok.com, threads.net…)
// and any utm_* tags in the link. Saved on the first visit, sent with every event.
function source() {
  try {
    const saved = localStorage.getItem('tp3:src');
    if (saved) return JSON.parse(saved);
    const ref = document.referrer ? new URL(document.referrer).hostname : '';
    const s = { $initial_referring_domain: ref && ref !== location.hostname ? ref : '$direct' };
    const q = new URLSearchParams(location.search);
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) if (q.get(k)) s[`$initial_${k}`] = q.get(k);
    localStorage.setItem('tp3:src', JSON.stringify(s));
    return s;
  } catch { return {}; }
}

// Open any page with ?internal=1 once and this browser stops counting (?internal=0 counts it again):
// the owner's own visits and link checks must not look like learners.
const OWN = 'tp3:own';
try {
  const v = new URLSearchParams(location.search).get('internal');
  if (v === '1') localStorage.setItem(OWN, '1');
  else if (v === '0') localStorage.removeItem(OWN);
} catch { /* storage blocked, or Node */ }
const own = () => { try { return localStorage.getItem(OWN) === '1'; } catch { return false; } };

const off = () => !KEY || ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
const payload = (event, props) => JSON.stringify({
  api_key: KEY,
  event,
  distinct_id: uid(),
  properties: { ...source(), lang: globalThis.document?.documentElement.lang, ...props, $current_url: location.href.replace(/([?&]pro=)TP-[^&]*/, '$1TP-hidden'), $process_person_profile: false },
});

export function track(event, props = {}) {
  if (off() || own()) return;
  const body = payload(event, props);
  try {
    if (!navigator.sendBeacon?.(URL_, body)) fetch(URL_, { method: 'POST', body, keepalive: true });
  } catch { /* analytics must never break the app */ }
}

// For events that must arrive (feedback): resolves true only when PostHog accepted it.
export async function send(event, props = {}) {
  if (off()) return false;
  try { return (await fetch(URL_, { method: 'POST', body: payload(event, props) })).ok; } catch { return false; }
}
