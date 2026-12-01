// Anonymous usage events to PostHog's capture API. No SDK, no cookies, no
// response text: only event names, the route and a random per-browser id.
// ponytail: raw capture endpoint instead of posthog-js; switch to the SDK if
// we ever need session replay or feature flags.

const KEY = 'phc_BgMB7U5L32zKf3YH45yFFmuUujTgzajS9TYn7vXAoqQR'; // PostHog project 6climb (public key)
const HOST = 'https://eu.i.posthog.com';

function uid() {
  try {
    let v = localStorage.getItem('tp3:uid');
    if (!v) localStorage.setItem('tp3:uid', (v = crypto.randomUUID()));
    return v;
  } catch { return 'anon'; }
}

export function track(event, props = {}) {
  if (!KEY || location.hostname === 'localhost' || location.protocol === 'file:') return;
  const body = JSON.stringify({
    api_key: KEY,
    event,
    distinct_id: uid(),
    properties: { ...props, $current_url: location.href, $process_person_profile: false },
  });
  try {
    if (!navigator.sendBeacon?.(`${HOST}/i/v0/e/`, body)) fetch(`${HOST}/i/v0/e/`, { method: 'POST', body, keepalive: true });
  } catch { /* analytics must never break the app */ }
}
