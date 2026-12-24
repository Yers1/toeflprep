// Study-plan generator. Allocates daily minutes across the 12 tasks, weighted
// toward the sections furthest from the target, with Writing and Speaking
// always present. Our mock test and an official ETS test open the plan, an ETS test closes it.

import { TASKS, tasksIn } from '../tasks/index.js';
import { attempts } from './store.js';

export const TASK_MINUTES = {
  writing_email: 12, writing_discussion: 15, writing_sentence: 8,
  speaking_interview: 10, speaking_repeat: 6,
  reading_ctw: 6, reading_daily: 6, reading_academic: 10,
  listening_response: 6, listening_conversation: 6, listening_announcement: 5, listening_academic: 8,
};

const SECTION_BOOST = { writing: 1.3, speaking: 1.3, reading: 1, listening: 1 };
const MAX_DAYS = 84;

export function isoDate(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

export function todayIso() {
  return isoDate(new Date());
}

function addDays(iso, n) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export function daysBetween(a, b) {
  return Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
}

function weights(current, target) {
  const w = {};
  for (const s of ['reading', 'listening', 'writing', 'speaking']) {
    const gap = current?.[s] != null ? Math.max(0, target - current[s]) : 1;
    w[s] = (0.5 + gap) * SECTION_BOOST[s];
  }
  return w;
}

// input: { testDate, target, hoursPerWeek, current: {reading,...}|null, restDay: 0-6|null, testId1, testId2 }
export function generatePlan(input) {
  const start = todayIso();
  const total = Math.min(MAX_DAYS, Math.max(1, daysBetween(start, input.testDate)));
  const perDay = Math.max(20, Math.round((input.hoursPerWeek * 60) / (input.restDay == null ? 7 : 6)));
  const w = weights(input.current, input.target);
  const credit = { reading: 0, listening: 0, writing: 0, speaking: 0 };
  const rotation = Object.fromEntries(['reading', 'listening', 'writing', 'speaking'].map((s) => [s, 0]));
  const days = [];

  const pickSection = () => {
    // Weighted deficit round-robin.
    const tot = Object.values(w).reduce((a, b) => a + b, 0);
    Object.keys(credit).forEach((s) => { credit[s] += w[s] / tot; });
    const s = Object.entries(credit).sort((a, b) => b[1] - a[1])[0][0];
    credit[s] -= 1;
    return s;
  };
  const nextTask = (section) => {
    const list = tasksIn(section);
    const t = list[rotation[section] % list.length];
    rotation[section]++;
    return t;
  };
  const taskItem = (task) => ({ kind: 'task', task, minutes: TASK_MINUTES[task], label: TASKS[task].name });

  const diagnostic = input.testId1 && total >= 5;
  // The last big test is a real one from ETS, 6 days before the exam; our second mock goes 3 days earlier.
  const etsLast = total >= 8 ? total - 6 : -1;
  const finalMockDay = input.testId2 && total >= 14 ? total - 9 : -1;
  let etsFirst = total >= 14; // still to be placed, after the diagnostic

  for (let i = 0; i < total; i++) {
    const date = addDays(start, i);
    const weekday = new Date(`${date}T12:00:00`).getDay();
    const daysLeft = total - i;
    const phase = i < Math.min(7, Math.ceil(total * 0.2)) ? 'Foundation' : daysLeft <= 7 ? 'Final week' : 'Build';
    const items = [];

    if (input.restDay != null && weekday === input.restDay && daysLeft > 1 && !(diagnostic && (i === 0 || (i === 1 && perDay < 90))) && i !== finalMockDay && i !== etsLast) {
      days.push({ date, phase, rest: true, items: [] });
      continue;
    }

    if (diagnostic && i === 0) {
      if (perDay >= 90) items.push({ kind: 'test', testId: input.testId1, minutes: 95, label: 'Diagnostic: full practice test' });
      else items.push({ kind: 'test', testId: input.testId1, section: 'reading', minutes: 30, label: 'Diagnostic: Reading' }, { kind: 'test', testId: input.testId1, section: 'listening', minutes: 30, label: 'Diagnostic: Listening' });
    } else if (diagnostic && i === 1 && perDay < 90) {
      items.push({ kind: 'test', testId: input.testId1, section: 'writing', minutes: 25, label: 'Diagnostic: Writing' }, { kind: 'test', testId: input.testId1, section: 'speaking', minutes: 10, label: 'Diagnostic: Speaking' });
    } else if (etsFirst || i === etsLast) {
      items.push({ kind: 'official', testId: etsFirst ? 'ets-s1' : 'ets-s2', minutes: 90, label: `Official ETS practice test ${etsFirst ? 1 : 2}, on ets.org` });
      etsFirst = false;
    } else if (i === finalMockDay) {
      items.push({ kind: 'test', testId: input.testId2, minutes: 95, label: 'Full practice test on 6climb' });
    } else if (daysLeft === 1) {
      items.push(taskItem('speaking_repeat'), taskItem('writing_email'), { kind: 'note', minutes: 0, label: 'Light day: check ID, test time, equipment. Sleep early.' });
    } else {
      let used = 0;
      // Every regular day: one rubric writing task and one speaking task.
      const w1 = (i % 2 === 0) ? 'writing_discussion' : 'writing_email';
      const s1 = (i % 3 === 0) ? 'speaking_repeat' : 'speaking_interview';
      [w1, s1].forEach((t) => { items.push(taskItem(t)); used += TASK_MINUTES[t]; });
      let guard = 0;
      while (used < perDay - 4 && guard++ < 20) {
        const t = nextTask(pickSection());
        if (items.some((x) => x.task === t)) continue;
        if (used + TASK_MINUTES[t] > perDay + 4) break;
        items.push(taskItem(t));
        used += TASK_MINUTES[t];
      }
      if (i % 7 === 6) items.push({ kind: 'review', minutes: 10, label: 'Review week: reread feedback, rewrite your weakest email or post' });
    }
    days.push({ date, phase, items });
  }

  return {
    created: Date.now(),
    input,
    perDay,
    truncated: daysBetween(start, input.testDate) > MAX_DAYS,
    days,
    done: {},
  };
}

const matches = (item, a) => (item.kind === 'task' ? a.task === item.task
  : item.kind === 'test' && a.kind === 'test' && a.setId === item.testId && (!item.section || a.section === item.section || a.section === 'all'));

// The item this attempt was opened from ("2026-12-23:0"), if the plan still has it: a rebuilt plan may not.
function ownKey(plan, a) {
  if (!a.plan || a.ts < plan.created) return null;
  const [date, i] = a.plan.split(':');
  const item = plan.days.find((d) => d.date === date)?.items[i];
  return item && matches(item, a) ? a.plan : null;
}

// Done: what the learner set by hand; otherwise an attempt opened from this item,
// or one opened outside the plan on that day.
export function itemDone(plan, day, idx) {
  const key = `${day.date}:${idx}`;
  const set = plan.done?.[key]; // true: ticked by hand, 0: taken off by hand (false is from the old code and means nothing)
  if (set || set === 0) return !!set;
  return attempts().some((a) => matches(day.items[idx], a) && (ownKey(plan, a) || (isoDate(a.ts) === day.date && key)) === key);
}

// A click sets the opposite of what is on the screen. Kept only when it differs from the automatic tick.
export function toggleItem(plan, day, idx) {
  const key = `${day.date}:${idx}`;
  const want = !itemDone(plan, day, idx);
  plan.done ||= {};
  delete plan.done[key];
  if (itemDone(plan, day, idx) !== want) plan.done[key] = want || 0;
}

// key: the item's place in the plan, so the attempt ticks this very item.
export function planItemHref(item, key) {
  if (item.kind === 'task') return `#/practice/${item.task}?plan=${key}`;
  if (item.kind === 'test') return `#/test/${item.testId}?${item.section ? `section=${item.section}&` : ''}plan=${key}`;
  if (item.kind === 'official') return `#/official/${item.testId}`;
  if (item.kind === 'review') return '#/history';
  return null;
}
