// "What to work on first" on the ITP home and under an ITP result: every line opens a short free set with that kind of question.
import { html, listRow, $ } from '../core/ui.js';
import { track } from '../core/track.js';
import { ITP_SETS, itpData } from '../core/itp.js';
import { onSeen } from './on-seen.js';

const LOOK = { listening: 'listening', structure: 'writing', reading: 'reading' };

// A set that is not done yet, with the most questions of this kind. All done: the one done longest ago. No such set: undefined.
export function weakSet({ section, skill }, done = itpData().done) {
  const count = (s) => s.sections[0].screens.flatMap((x) => x.questions).filter((q) => q.skill === skill).length;
  const last = (s) => done.find((d) => d.setId === s.id)?.ts || 0; // done is newest first
  return ITP_SETS.filter((s) => s.kind && s.sections[0].id === section && count(s)).sort((a, b) => last(a) - last(b) || count(b) - count(a))[0];
}

// name: the title of a line.
export const weakRows = (weak, max, name) => weak.map((w) => [w, weakSet(w)]).filter(([, set]) => set).slice(0, max).map(([w, set]) => listRow({
  href: `#/itp/${set.id}?from=weak`, ic: LOOK[w.section], title: name(w), sub: `${set.sections[0].total} questions, ${set.sections[0].minutes} min`, value: `${w.right} of ${w.total}`, cls: `sec-${LOOK[w.section]} js-weak` }));

let saw = false;
export function weakSeen(outlet, where) {
  const row = $('.js-weak', outlet);
  if (row) onSeen(row, () => { if (!saw) track('itp_weak_seen', { where }); saw = true; }); // once per visit
}
