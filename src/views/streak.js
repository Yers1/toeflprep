// Full-screen streak, once a day: a flame climbs the steps to today, the day
// count rolls over, then the flame flies into the counter in the top bar.
import { html, raw, mount, $, $$ } from '../core/ui.js';
import { streak, iso, shift, shownToday, flameSvg, MILESTONES } from '../core/streak.js';
import { track } from '../core/track.js';

const STEPS = 7;
const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

function words({ current, longest, next }) {
  if (current === 1) return ['day', `A new run starts today.${longest > 1 ? ` Your longest is ${longest} days.` : ''}`];
  if (!next) return ['days in a row', 'More than a year without a break.'];
  if (MILESTONES.includes(current)) return ['days in a row', `You reached the ${current}-day flag. The next one is on day ${next}.`];
  const left = next - current;
  return ['days in a row', `${left} more ${left === 1 ? 'day' : 'days'} to the ${next}-day flag.`];
}

export default async function showStreak() {
  shownToday();
  const s = streak();
  const n = s.current;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Today's step: low at the start of a run, then always the fifth, with two days still ahead.
  const at = Math.min(n, 5) - 1;
  const today = iso(new Date());
  const [label, hint] = words(s);
  const from = String(n - 1).padStart(String(n).length, ' ');

  const dlg = document.createElement('dialog');
  dlg.className = 'streak';
  dlg.tabIndex = -1;
  dlg.setAttribute('aria-labelledby', 'streak-title');
  mount(dlg, html`
    <div class="streak-copy">
      <h2 id="streak-title" aria-label="${n} ${label}">
        <span class="streak-num">${[...String(n)].map((c, i) => html`<span class="reel">${c === from[i] ? html`<b>${c}</b>` : html`<b class="reel-old">${from[i]}</b><b class="reel-new">${c}</b>`}</span>`)}</span>
        <span class="streak-label">${label}</span></h2>
      <p class="streak-hint">${hint}</p>
    </div>
    <div class="stairs" aria-hidden="true">
      ${Array.from({ length: STEPS }, (_, i) => {
        const day = n - at + i;
        const name = new Date(`${shift(today, i - at)}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
        return html`<div class="stair ${i < at ? 'is-done' : i === at ? 'is-today' : 'is-next'}" style="--i:${i}">
          ${i > at && MILESTONES.includes(day) ? html`<b class="stair-flag">${day}</b>` : ''}<i></i><span>${i === at ? 'Today' : name}</span></div>`;
      })}
      <div class="climber" style="--i:${at}"><div class="climber-y">${raw(flameSvg(calm))}</div></div>
    </div>
    <button class="btn streak-go" type="button"><i></i><span>Continue</span></button>`);
  document.body.append(dlg);
  dlg.showModal();
  dlg.focus(); // the dialog itself, so the button has no focus ring until Tab
  track('streak_shown', { days: n });

  const chip = $('.js-streak');
  const centre = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const iris = () => {
    const [x, y] = centre(chip);
    return [`circle(0px at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`];
  };
  const run = (el, frames, opts) => el.animate(frames, { fill: 'both', easing: EASE, ...opts });
  const climber = $('.climber', dlg), body = $('.climber-y', dlg), flame = $('.flame', dlg);

  let closing = false;
  async function close() {
    if (closing) return;
    closing = true;
    if (!calm) {
      dlg.classList.add('is-leaving');
      const [a, b] = iris();
      const [fx, fy] = centre(flame), small = $('.flame', chip);
      const [cx, cy] = centre(small);
      const now = getComputedStyle(climber).transform;
      const m = new DOMMatrix(now === 'none' ? '' : now);
      const k = small.getBoundingClientRect().height / flame.getBoundingClientRect().height;
      climber.style.transformOrigin = '50% 50%';
      run(climber, [{ transform: m.toString() }, { transform: `translate(${m.e + cx - fx}px, ${m.f + cy - fy}px) scale(${k})` }], { duration: 560, easing: 'cubic-bezier(.6, 0, .2, 1)' });
      await run(dlg, [{ clipPath: b }, { clipPath: a }], { duration: 480, delay: 260, easing: 'cubic-bezier(.6, 0, .2, 1)' }).finished;
      chip.animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
    }
    dlg.close();
    dlg.remove();
  }
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', close); // the button or anywhere else
  if (calm) return; // everything is already in its final state and waits for a tap

  // ---- the climb ----
  const stairs = $$('.stair', dlg);
  const back = { fill: 'backwards' };
  const held = (el, frames, opts) => { const an = run(el, frames, opts); an.pause(); return an; };
  const [a, b] = iris();
  run(dlg, [{ clipPath: a }, { clipPath: b }], { duration: 700, ...back });
  stairs.forEach((el, i) => run(el, [{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: 700, delay: 160 + i * 55, ...back }));
  run($('.streak-num', dlg), [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 420, ...back });
  const onLanding = [
    held($('.is-today i', dlg), [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 520, ...back }),
    held($('.is-today > span', dlg), [{ color: '#8fa9cb' }, { color: '#031f42' }], { duration: 520, ...back }),
    ...$$('.reel-old', dlg).map((el) => held(el, [{ transform: 'none' }, { transform: 'translateY(-105%)' }], { duration: 620 })),
    ...$$('.reel-new', dlg).map((el) => held(el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 620 })),
    ...['.streak-label', '.streak-hint', '.streak-go'].map((q, i) => held($(q, dlg), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 60 + i * 90, ...back })),
  ];

  const w = stairs[0].offsetWidth, rise = stairs[1].offsetHeight - stairs[0].offsetHeight;
  const first = Math.max(-1, at - 3); // -1 = jumps in from outside the screen
  const place = (i) => `translate(${(i - at) * w}px, ${(at - i) * rise}px)`;
  climber.style.transform = place(first);
  run(body, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 620, ...back });
  await wait(1040);
  for (let i = first + 1; i <= at && !closing; i++) {
    const last = i === at;
    const ms = last ? 520 : 360;
    climber.animate([{ transform: place(i - 1) }, { transform: place(i) }], { duration: ms, easing: 'linear' });
    climber.style.transform = place(i);
    await body.animate([
      { transform: 'scale(1.12, .86)', easing: 'cubic-bezier(.2, .7, .4, 1)' },
      { transform: `translateY(${last ? -120 : -64}px) scale(.93, 1.1)`, offset: 0.5, easing: 'cubic-bezier(.6, 0, .8, .3)' },
      { transform: 'none' },
    ], { duration: ms }).finished;
    body.animate([{ transform: 'scale(1.16, .84)' }, { transform: 'none' }], { duration: last ? 420 : 160, easing: EASE });
    stairs[i].animate([{ transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 260, easing: EASE });
  }
  if (closing) return;
  climber.style.transform = '';
  onLanding.forEach((x) => x.play());
  burst(dlg, centre(flame), MILESTONES.includes(n));
  await wait(700);
  if (closing) return;
  // It leaves by itself; the button fills up to show when.
  await $('.streak-go i', dlg).animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 3800, fill: 'forwards' }).finished.catch(() => {});
  if (dlg.isConnected) close();
}

// Sparks and one ring from the landing point; twice as many on a flag day.
function burst(root, [x, y], big) {
  const count = big ? 44 : 22;
  for (let i = 0; i <= count; i++) {
    const p = document.createElement('i');
    p.className = i ? `spark spark-${i % 3}` : 'ring';
    p.style.cssText = `left:${x}px;top:${y}px`;
    root.append(p);
    const ang = (i / count) * Math.PI * 2, r = (big ? 190 : 130) * (0.55 + Math.random() * 0.7);
    const dx = Math.cos(ang) * r, dy = Math.sin(ang) * r;
    p.animate(i ? [
      { transform: `translate(${dx * 0.2}px, ${dy * 0.2}px) rotate(${ang}rad)`, opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${ang}rad)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx * 1.1}px, ${dy * 1.1 + 46}px) rotate(${ang}rad) scale(.2)`, opacity: 0 },
    ] : [{ transform: 'scale(.2)', opacity: 0.9 }, { transform: `scale(${big ? 5 : 3.4})`, opacity: 0 }],
    { duration: i ? 900 + Math.random() * 500 : 800, easing: 'cubic-bezier(.1, .7, .3, 1)' }).finished.then(() => p.remove(), () => {});
  }
}
