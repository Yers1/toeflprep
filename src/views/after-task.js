// Word of mouth, shown under a finished task: "Share my result" for everyone
// and, for Pro users who have done 10 tasks, one request for a review.
// The review goes out as a `feedback` event with kind "review" (see feedback.js).
import { html, mount, $, toast } from '../core/ui.js';
import { attempts } from '../core/store.js';
import { isPro, FREE_SETS } from '../core/access.js';
import { explainLang } from '../core/ai.js';
import { track, send } from '../core/track.js';
import { TASKS } from '../tasks/index.js';

// The app is in English; only the message to the friend follows the user's language.
const MSG = {
  ru: {
    won: (got, max, name) => `${got} из ${max} в задании ${name} из нового TOEFL. А сколько будет у тебя? Бесплатно и без регистрации`,
    tested: (band, name) => `Пробный TOEFL 2026, ${name || 'весь тест'}: примерно ${band} из 6. А сколько будет у тебя? Бесплатно и без регистрации`,
    streak: (n) => `Готовлюсь к TOEFL на 6climb, дней подряд: ${n}. Догоняй, это бесплатно и без регистрации`,
    invite: 'Попробуй это задание из нового TOEFL, бесплатно и без регистрации',
  },
  en: {
    won: (got, max, name) => `${got} out of ${max} in ${name}, a task from the new TOEFL. What will you get? Free, no sign-up`,
    tested: (band, name) => `TOEFL 2026 practice test, ${name || 'full test'}: about ${band} out of 6. What will you get? Free, no sign-up`,
    streak: (n) => `TOEFL practice on 6climb, days in a row: ${n}. Catch up with me: free, no sign-up`,
    invite: 'Try this task from the new TOEFL, free and with no sign-up',
  },
};
const msg = () => MSG[explainLang()] || MSG.en;

// A weak result is never put into the message: then it is a plain invitation.
function goodScore(task) {
  const s = attempts({ kind: 'task', task })[0]?.score || {}; // read at click time: AI may have changed it
  const [got, max] = s.total ? [s.correct, s.total] : [s.rubric, 5];
  return got / max >= 0.6 ? [got, max] : null;
}
export const shareButton = (task) => html`<button class="btn btn-ghost js-share" type="button">${goodScore(task) ? 'Share my result' : 'Send to a friend'}</button>`;

async function share(where, text, hash) {
  const url = `https://6climb.com/app?utm_source=friend${hash}`;
  track('friend_share', { where });
  // Phone: the system sheet (WhatsApp, Telegram, Instagram...). The link goes separately so the chat shows its preview card.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ text, url }).catch(() => {});
  const full = `${text}: ${url}`, enc = encodeURIComponent;
  const box = document.createElement('dialog');
  box.className = 'dialog share-box';
  mount(box, html`
    <h2>Send to a friend</h2>
    <div class="share-row">
      <a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${enc(full)}">WhatsApp</a>
      <a class="btn btn-ghost" target="_blank" rel="noopener" href="https://t.me/share/url?url=${enc(url)}&text=${enc(text)}">Telegram</a>
      <button class="btn btn-ghost js-copy" type="button">Copy link</button>
    </div>
    <button class="btn btn-ghost btn-sm js-close" type="button">Close</button>`);
  document.body.append(box);
  box.addEventListener('close', () => box.remove());
  box.addEventListener('click', async (e) => {
    if (e.target === box || e.target.closest('.js-close, a')) return box.close();
    if (!e.target.closest('.js-copy')) return;
    try { await navigator.clipboard.writeText(full); toast('Copied. Paste it into a chat.'); box.close(); } catch { prompt('Copy this link', url); }
  });
  box.showModal();
}

// Mock test report. Test 1 is the free one, so the friend always gets that.
export const testShareButton = () => html`<button class="btn btn-ghost js-share-test" type="button">Share my result</button>`;
export const shareTest = (band, section) => share('test', msg().tested(band, section), '#/test/pt1');
export const shareStreak = (n) => share('streak', msg().streak(n), '#/');

// ponytail: "asked already" lives in this browser only, so a second device can ask once more.
const KEY = 'tp3:review-at'; // ask when this many tasks are done
const askAt = () => { try { return Number(localStorage.getItem(KEY)) || 10; } catch { return Infinity; } };
const setAskAt = (n) => { try { localStorage.setItem(KEY, n); } catch { /* private mode */ } };

export function afterTask(root, { task, hash, index }) {
  // A Pro-only set would meet the friend with a lock: send the task page instead.
  root.onclick = (e) => {
    if (!e.target.closest('.js-share')) return;
    const score = goodScore(task);
    share(task, score ? msg().won(...score, TASKS[task].name) : msg().invite, index < FREE_SETS ? hash : `#/practice/${task}`);
  };

  const done = attempts({ kind: 'task' }).length;
  if (!isPro() || done < askAt()) return;
  const box = document.createElement('form');
  box.className = 'card review-ask';
  box.autocomplete = 'off';
  mount(box, html`
    <h2>What helps you in 6climb, and what gets in the way?</h2>
    <p class="muted small">The person who built the site reads this. Be honest: the bad parts are useful too. Any language is fine.</p>
    <label class="field"><span>Your review</span><textarea name="text" rows="4" maxlength="2000" required placeholder="For example: what became clearer, what is missing, what annoys you"></textarea></label>
    <label class="field"><span>Name and city (optional)</span><input name="name" type="text" maxlength="80"></label>
    <label class="check"><input type="checkbox" name="publish"> 6climb may show this review on the site</label>
    <div class="row gap-s wrap"><button class="btn btn-primary" type="submit">Send review</button><button class="btn btn-ghost js-later" type="button">Not now</button></div>`);
  root.append(box);
  track('review_asked', { task });
  $('.js-later', box).addEventListener('click', () => { setAskAt(done + 20); track('review_later'); box.remove(); });
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(box);
    const text = String(f.get('text')).trim();
    if (text.length < 5) return toast('Please write a few words.', 'error');
    const btn = $('[type=submit]', box);
    btn.disabled = true;
    const ok = await send('feedback', { kind: 'review', text, contact: String(f.get('name')).trim(), publish: f.has('publish'), where: task });
    btn.disabled = false;
    if (!ok) return toast('Could not send. Your text is still here: try again or write to hello@6climb.com.', 'error');
    setAskAt(1e9);
    mount(box, html`<h2>Thank you, your review is sent</h2><p>Is a friend taking the TOEFL too? Send them this task.</p><p>${shareButton(task)}</p>`);
  });
}
