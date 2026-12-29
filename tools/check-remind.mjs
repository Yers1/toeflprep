// The calendar reminder: the Google link, the Apple file, and what the server must refuse. Run: npm test
import assert from 'node:assert';
import handler from '../api/remind.js';
import { remindUrl } from '../src/views/remind-row.js';

const call = (query) => { const r = { h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.c = c; return this; }, send(b) { this.b = b; return this; } }; handler({ query }, r); return r; };
const now = new Date();
const g = new URL(remindUrl('/practice/writing_email', '6climb: 15 min', now));
const [a, b] = g.searchParams.get('dates').split('/');
assert.match(a, /^\d{8}T\d{6}Z$/);
assert.match(b, /^\d{8}T\d{6}Z$/);
assert.equal(g.searchParams.get('recur'), 'RRULE:FREQ=DAILY;COUNT=7');
assert.equal(g.searchParams.get('details'), 'https://6climb.com/app?utm_source=reminder#/practice/writing_email');

const q = Object.fromEntries(new URL(remindUrl('/itp/we5', 'TOEFL, дома;\nATTENDEE:x ' + 'я'.repeat(90), now, true), 'https://x').searchParams);
const ok = call(q);
assert.equal(ok.c, 200);
assert.ok(ok.b.includes(`DTSTART:${a.slice(0, 8)}`));
assert.ok(ok.b.split('\r\n').every((l) => Buffer.byteLength(l) <= 75), 'a line is too long');
assert.ok(!/^ATTENDEE/m.test(ok.b), 'a title must not add a line');
for (const bad of [{ ...q, to: '//evil.com' }, { ...q, to: '/pro?x=1' }, { ...q, at: 'x' }, { ...q, at: '1' }, {}]) assert.equal(call(bad).c, 400);
console.log('Reminder checks OK');
