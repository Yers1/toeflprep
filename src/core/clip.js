// A small card in the corner with one of our videos, a new one every day. Opens YouTube or Instagram in a new tab.
// Closed = gone until tomorrow. Never on a task, a test, a report or the Pro page: main.js decides where.
import { track } from './track.js';

const YT = 'https://www.youtube.com/shorts/';
const CLIPS = [ // id = the file in assets/clips; add new ones at the end
  ['QVFF1tIGkhw', 'Forgot the word? Say this instead'],
  ['0906b94T0eA', 'Same TOEFL answer, three ways to say it'],
  ['MhU7zu5x13E', 'Let’s fix this TOEFL answer'],
  ['pNdhNWEx_4Y', 'Which one is S tier?'],
  ['Dhd-BbqIbxd', 'TOEFL ITP or iBT: which one do you need?', 'https://www.instagram.com/6climb.toefl/reel/'],
  ['owJcD9TMUxU', 'Helps or hurts your TOEFL Writing?'],
  ['IChtHMxOzW0', 'One mistake here. Can you see it?'],
];
const KEY = 'tp3:clip';
const today = () => new Date().toDateString();
export const clipOf = (d = new Date()) => CLIPS[Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5) % CLIPS.length];
const closed = () => { try { return localStorage.getItem(KEY) === today(); } catch { return false; } };

const CSS = `.clip{position:fixed;z-index:30;left:16px;bottom:16px;width:138px;animation:clip-in .5s cubic-bezier(.2,.9,.3,1.2) both}
.clip[hidden]{display:none}
.clip a{display:block;position:relative;aspect-ratio:9/16;border-radius:20px;overflow:hidden;background:#031f42;box-shadow:0 14px 34px rgba(3,31,66,.28)}
.clip img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s}
.clip a:hover img{transform:scale(1.06)}
.clip a:focus-visible,.clip button:focus-visible{outline:3px solid #00e2c5;outline-offset:2px}
.clip i{position:absolute;left:10px;bottom:10px;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#fff;color:#031f42;box-shadow:0 2px 10px rgba(3,31,66,.35)}
.clip i svg{width:16px;height:16px;margin-left:2px}
.clip button{position:absolute;right:-12px;top:-12px;width:44px;height:44px;padding:0;border:0;background:none;display:grid;place-items:center;cursor:pointer}
.clip button span{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#fff;color:#031f42;box-shadow:0 2px 8px rgba(3,31,66,.3);font:600 17px/1 system-ui}
@keyframes clip-in{from{opacity:0;transform:translateY(24px)}}
.shell~.clip{left:auto;right:16px}
@media (min-width:901px) and (min-height:1010px){.shell~.clip{left:16px;right:auto}}
/* on a phone it would lie on a button or a word tile: it stands at the end of the page instead */
@media (max-width:900px){.clip{position:relative;left:auto;right:auto;bottom:auto;width:120px;margin:28px auto}}
/* in the app the same on a laptop, where neither corner is free */
@media (max-width:1699px) and (max-height:1009px),(max-width:900px){.shell~.clip{position:relative;left:auto;right:auto;bottom:auto;width:120px;margin:28px auto}}
@media (max-width:900px){.shell~.clip{margin-bottom:calc(110px + env(safe-area-inset-bottom))}}
@media (prefers-reduced-motion:reduce){.clip{animation:none}.clip img{transition:none}}
@media print{.clip{display:none}}`;

let box;
export function clip(show = true) {
  if (box || !show) { if (box) box.hidden = !show; return; }
  if (closed()) return;
  const [id, title, base = YT] = clipOf();
  const place = base === YT ? 'YouTube' : 'Instagram';
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  box = Object.assign(document.createElement('aside'), { className: 'clip', innerHTML: `<a href="${base}${id}" target="_blank" rel="noopener" aria-label="Watch on ${place}: ${title}"><img src="/assets/clips/${id}.webp" alt="" width="270" height="480"><i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.500v13l11-6.500Z" fill="currentColor"/></svg></i></a><button type="button" aria-label="Hide the video until tomorrow"><span aria-hidden="true">×</span></button>` });
  box.setAttribute('aria-label', 'Video of the day');
  box.querySelector('a').addEventListener('click', () => track('clip_opened', { clip: id, place }));
  box.querySelector('button').addEventListener('click', () => {
    try { localStorage.setItem(KEY, today()); } catch { /* storage blocked: hidden for this visit */ }
    box.remove(); box = { hidden: true };
    track('clip_closed', { clip: id });
  });
  document.body.append(box);
  track('clip_shown', { clip: id });
}
