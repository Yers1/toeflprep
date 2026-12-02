// Drift-free countdown. Uses wall-clock time so background tabs stay accurate.

export class Countdown {
  constructor(seconds, { onTick = () => {}, onEnd = () => {} } = {}) {
    this.total = seconds;
    this.remainingAtPause = seconds;
    this.onTick = onTick;
    this.onEnd = onEnd;
    this.endAt = 0;
    this.handle = null;
    this.running = false;
    this.finished = false;
  }

  start() {
    if (this.running || this.finished) return this;
    this.running = true;
    this.endAt = performance.now() + this.remainingAtPause * 1000;
    this.tick();
    this.handle = setInterval(() => this.tick(), 200);
    return this;
  }

  tick() {
    const left = this.remaining();
    this.onTick(left, this.total);
    if (left <= 0) this.finish();
  }

  remaining() {
    if (!this.running) return this.remainingAtPause;
    return Math.max(0, (this.endAt - performance.now()) / 1000);
  }

  elapsed() {
    return this.total - this.remaining();
  }

  pause() {
    if (!this.running) return;
    this.remainingAtPause = this.remaining();
    this.running = false;
    clearInterval(this.handle);
  }

  finish() {
    if (this.finished) return;
    this.pause();
    this.remainingAtPause = 0;
    this.finished = true;
    this.onEnd();
  }

  stop() {
    this.pause();
    this.finished = true;
  }
}

// ETS shows the clock as 00:06:51.
export function etsClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

// Renders a timer pill that turns amber in the last 20% and red in the last 10%.
export function timerPill(el, left, total) {
  const s = Math.max(0, Math.ceil(left));
  el.textContent = etsClock(s);
  const r = total ? left / total : 1;
  el.dataset.state = r <= 0.1 ? 'critical' : r <= 0.2 ? 'warn' : 'ok';
}

// ETS "Hide Time": a .js-hide-time button hides the .js-timer in the same bar.
export const hideTimeButton = '<button class="ets-link js-hide-time" type="button" aria-pressed="false">Hide Time</button>';
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.js-hide-time');
    const t = b?.parentElement.querySelector('.js-timer');
    if (!t) return;
    const off = t.classList.toggle('is-hidden');
    b.textContent = off ? 'Show Time' : 'Hide Time';
    b.setAttribute('aria-pressed', String(off));
  });
}
