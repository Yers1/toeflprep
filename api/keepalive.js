// Daily database read (vercel.json schedules): Supabase pauses a free project after
// a quiet week, and on 9 Dec 2026 that broke sign-in, and with it buying Pro.
// Public on purpose: it reads one id, changes nothing and returns no data.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  try {
    const r = await fetch(`${url}/rest/v1/progress?select=user_id&limit=1`, {
      headers: { apikey: key, authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error('keepalive: database answered', r.status);
    return res.status(r.ok ? 200 : 503).json({ ok: r.ok });
  } catch (err) {
    console.error('keepalive: database unreachable', err.message);
    return res.status(503).json({ ok: false });
  }
}
