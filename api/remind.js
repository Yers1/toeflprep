// A calendar file for "Practice again tomorrow" on Apple devices: Safari opens it as "Add to calendar".
// GET /api/remind?at=<ms>&to=<app hash>&title=<text>. Nothing is stored. The link inside always leads to our own app.
const esc = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, ' ');
const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, '');
// RFC 5545: a line is at most 75 bytes; a longer one goes on after a line break and a space.
const fold = (line) => {
  const out = []; let cur = '';
  for (const c of line) { if (Buffer.byteLength(cur + c) > 70) { out.push(cur); cur = ''; } cur += c; }
  return [...out, cur].join('\r\n ');
};

export default function handler(req, res) {
  const { at, to, title } = req.query;
  const ms = Number(at);
  if (!(Math.abs(ms - Date.now()) < 3 * 864e5) || !/^\/(practice|itp)\/[\w-]{1,60}$/.test(String(to))) return res.status(400).send('Bad reminder');
  const url = `https://6climb.com/app?utm_source=reminder#${to}`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//6climb//reminder//EN', 'BEGIN:VEVENT', `UID:${ms}@6climb.com`, `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(ms)}`, `DTEND:${stamp(ms + 9e5)}`, 'RRULE:FREQ=DAILY;COUNT=7', `SUMMARY:${esc(String(title || 'TOEFL practice').slice(0, 80))}`, `DESCRIPTION:${esc(url)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:TOEFL practice', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''];
  res.setHeader('content-type', 'text/calendar; charset=utf-8');
  res.setHeader('content-disposition', 'inline; filename="6climb.ics"');
  res.setHeader('cache-control', 'no-store');
  return res.status(200).send(lines.map(fold).join('\r\n'));
}
