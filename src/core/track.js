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

const off = () => !KEY || location.hostname === 'localhost' || location.protocol === 'file:';
const payload = (event, props) => JSON.stringify({
  api_key: KEY,
  event,
  distinct_id: uid(),
  properties: { ...props, $current_url: location.href, $process_person_profile: false },
});

export function track(event, props = {}) {
  if (off()) return;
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
