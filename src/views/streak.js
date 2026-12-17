// Full-screen moments: the daily streak and new achievements. The fire itself is
// drawn in src/fire/fx.js; here are the window around it, its buttons and the sound.
import { html, raw, mount, $, $$ } from '../core/ui.js';
import { streak, shownToday, LEVELS, levelOf } from '../core/streak.js';
import { draw, markShown } from '../core/awards.js';
import { track } from '../core/track.js';
import { Show, SCENES } from '../fire/fx.js';
import { prepare, hush, blocked, soundOn, setSound } from '../fire/sound.js';

const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEAKER = raw('<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path class="on" d="M15 9a4 4 0 0 1 0 6M17.8 6.2a8 8 0 0 1 0 11.6"/><path class="off" d="m15.5 9.5 5 5m0-5-5 5"/></svg>');

// One window. `what` = { scene, level, day } for the engine, `body` = what lies above the fire.
function stage({ title, what, body = '', side, asks }) {
  const calm = isCalm();
  const dlg = document.createElement('dialog');
  dlg.className = `streak${asks ? ' is-waiting' : ''}`;
  dlg.tabIndex = -1;
  dlg.setAttribute('aria-labelledby', 'streak-title');
  mount(dlg, html`<canvas aria-hidden="true"></canvas>
    <h2 class="sr-only" id="streak-title">${title}</h2>${body}
    ${calm ? '' : html`<button class="streak-sound js-sound" type="button" aria-label="Sound" aria-pressed="${String(soundOn())}">${SPEAKER}</button>`}
    <div class="streak-bar">${side}<button class="btn streak-go js-go" type="button"><i></i><span>${asks ? 'Light the fire' : 'Continue'}</span></button></div>`);
  document.body.append(dlg);
  dlg.showModal();
  dlg.focus(); // the dialog itself, so no button has a focus ring until Tab

  const show = new Show($('canvas', dlg));
  show.manual = true;
  const { pre = 0, length } = SCENES[what.scene];
  const still = (t) => { cancelAnimationFrame(show.frame); show.play(what); show.skip(t - pre); }; // t seconds after the start
  let waiting = asks, done;
  const st = { dlg, show, calm, what, closed: new Promise((r) => { done = r; }), leave: null };

  // Plays the scene from the start, or from `from` seconds when it stood still until a tap.
  st.start = async (from = 0) => {
    waiting = false;
    const ring = await prepare(what);
    if (!dlg.isConnected) return;
    dlg.classList.remove('is-waiting');
    $('.js-go span', dlg).textContent = 'Continue';
    still(from);
    $$('.medal', dlg).forEach((m) => { m.classList.remove('forge'); void m.offsetWidth; m.classList.add('forge'); });
    show.loop();
    ring?.(from);
  };
  st.close = async () => {
    if (st.closing) return;
    st.closing = true;
    hush();
    if (!calm) {
      const r = $('.js-streak').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      await dlg.animate({ clipPath: [`circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`, `circle(0px at ${x}px ${y}px)`] }, { duration: 420, fill: 'forwards', easing: 'cubic-bezier(.6, 0, .2, 1)' }).finished;
    }
    removeEventListener('resize', turned);
    show.stop();
    dlg.close();
    dlg.remove();
    done();
  };
  let width = innerWidth;
  const turned = () => { if (innerWidth !== width) { width = innerWidth; still(waiting ? .6 : length + pre); if (!calm && !waiting) show.loop(); } };
  addEventListener('resize', turned);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); st.close(); });
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('.js-sound')) {
      setSound(!soundOn());
      e.target.closest('.js-sound').setAttribute('aria-pressed', soundOn());
      if (!soundOn()) hush(); else if (!waiting) { st.leave?.cancel(); st.start(); } // hear it from the start
    } else if (e.target.closest('.js-share')) {
      st.leave?.cancel();
      st.share?.(e.target.closest('.js-share'));
    } else if (!e.target.closest('a')) { // the main button or anywhere else
      if (waiting) st.start(.6); else st.close();
    } else st.close();
  });
  if (calm) still(length + pre);
  else {
    if (asks) {
      still(.6);
      setTimeout(() => { if (waiting && dlg.isConnected) { show.skip(length, 12); still(.6); } }, 700); // behind the waiting picture
    }
    dlg.animate({ clipPath: ['circle(0% at 50% 40%)', 'circle(100% at 50% 40%)'] }, { duration: 600, easing: EASE });
  }
  return st;
}

// A phone opens its "share" menu with the file, a computer saves it.
async function give(file) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((err) => { if (err.name !== 'AbortError') throw err; });
    return 'Share again';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'Saved';
}

// Making the video takes seconds, and phones open the menu only right after a tap: hence two taps.
async function shareVideo(st, btn) {
  const say = (t) => { $('span', btn).textContent = t; };
  try {
    if (!st.file) {
      btn.disabled = true;
      say('Getting ready…');
      track('streak_clip', { days: st.what.day, scene: st.what.scene });
      cancelAnimationFrame(st.show.frame); // all power to the video
      const { clip } = await import('../fire/clip.js');
      st.file = await clip(st.what, (k) => say(`Video: ${Math.round(k * 100)}%`), () => !!st.closing);
      if (st.closing) return;
      if (!st.calm) st.show.loop();
      if (matchMedia('(pointer: coarse)').matches) { say('Send it'); return; }
    }
    say(await give(st.file));
  } catch (err) {
    console.warn('Video:', err.message);
    if (!st.calm && !st.closing) st.show.loop();
    say('Try again');
  } finally { btn.disabled = false; }
}

export default async function showStreak() {
  shownToday();
  const n = streak().current, level = levelOf(n), fresh = LEVELS[level].from === n;
  const next = LEVELS[level + 1];
  const what = { scene: fresh ? level : 'daily', level, day: n };
  track('streak_shown', { days: n, scene: what.scene });
  const calm = isCalm();
  await document.fonts.load('800 20px Manrope').catch(() => {}); // a canvas does not redraw itself when the font arrives
  if (!calm) prepare(what).catch(() => {}); // sounds start loading
  // A new flame is worth hearing, and browsers stay silent until the first tap: so it waits for one.
  const asks = fresh && !calm && soundOn() && await blocked();
  const st = stage({
    title: `${n} ${n === 1 ? 'day' : 'days in a row'}. ${LEVELS[level].name}${next ? `, next flame on day ${next.from}` : ''}`,
    what, asks, side: html`<button class="btn streak-side js-share" type="button"><span>Share video</span></button>`,
  });
  st.share = (btn) => shareVideo(st, btn);
  if (!asks && !calm) {
    await st.start();
    if (!fresh) { // an ordinary day leaves by itself; the button fills up to show when
      st.leave = $('.streak-go i', st.dlg).animate({ transform: ['scaleX(0)', 'none'] }, { delay: SCENES.daily.length * 1000 - 1200, duration: 3800, fill: 'both' });
      st.leave.finished.then(st.close, () => {});
    }
  }
  await st.closed;
}

// One award falls on the anvil; several (work done before awards existed) come together.
export async function showAwards(list) {
  const one = list.length === 1 ? list[0] : null;
  const fire = /^fire-(\d+)/.exec(list[0].id);
  markShown(list.filter((a) => a.fresh !== false));
  track('award_shown', { ids: list.map((a) => a.id).join(), count: list.length });
  const st = stage({
    title: one ? `Achievement: ${one.n}. ${one.t}` : `${list.length} achievements`,
    what: { scene: 'award', level: one && fire ? levelOf(+fire[1]) : 3, day: 1 },
    body: one
      ? html`<div class="prize"><div class="medal">${raw(draw(one))}</div><strong>${one.n}</strong><p>${one.t}</p></div>`
      : html`<div class="prizes"><strong>${list.length} achievements</strong><p>You have already earned these</p><ul>${list.map((a) => html`<li><div class="medal">${raw(draw(a))}</div>${a.n}</li>`)}</ul></div>`,
    side: one ? html`<button class="btn streak-side js-share" type="button"><span>Share picture</span></button>` : html`<a class="btn streak-side" href="#/profile">See all</a>`,
  });
  st.share = async (btn) => {
    track('award_share', { id: one.id });
    try {
      const { card } = await import('../fire/clip.js');
      $('span', btn).textContent = await give(await card($('.medal svg', st.dlg), one.n, one.t));
    } catch (err) { console.warn('Picture:', err.message); $('span', btn).textContent = 'Try again'; }
  };
  if (!st.calm) await st.start();
  await st.closed;
}
