// #/leaders: who finished the most in the last 24 hours, as balloons in the sky. Real people only: an empty place stays empty.
import { html, raw, mount, $, on, toast } from '../core/ui.js';
import { joined, join, leave, refresh, recent, mySkin, wearSkin, skinOpen, openStory } from '../core/board.js';
import { SKINS, balloon } from '../core/skins.js';
import { PADLOCK } from '../core/access.js';
import { track } from '../core/track.js';

const tasks = (n) => `${n} ${n === 1 ? 'task' : 'tasks'}`;
// Height goes by place, not by number: six people with one task each must not lie on each other.
// left and top in percent, then the same for a phone.
const SKY = [[24, 6, 20, 3], [62, 17, 80, 13], [38, 32, 50, 24], [84, 38, 83, 47], [13, 51, 17, 48], [57, 58, 50, 57]];
const cloud = (x, y, w, o) => `<path transform="translate(${x} ${y}) scale(${w})" d="M20 40a18 18 0 0 1 4-35 26 26 0 0 1 48-4 20 20 0 0 1 30 16 13 13 0 0 1-2 23Z" fill="#fff" opacity="${o}"/>`;
const CLOUDS = `<svg class="sky-back" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${cloud(60, 110, 1.3, 0.8)}${cloud(560, 60, 1, 0.7)}${cloud(800, 250, 1.5, 0.8)}${cloud(330, 360, 1.2, 0.7)}<path d="M0 560c180-50 330-10 500-24s330-40 500 6v58H0Z" fill="#fff"/></svg>`;
const ARROW = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 11V2M2 5.5 6 1.5l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const upChip = (up) => (up > 0 ? html`<span class="up">${raw(ARROW)}<span class="sr-only">practice score up by </span>${up.toFixed(1)}</span>` : '');

function flyer(p, i, waiting) {
  const [x, y, px, py] = SKY[i];
  if (!p && (waiting || i > 2)) return '';
  return html`<li class="flyer ${p ? '' : 'is-free'} ${p?.me ? 'is-me' : ''}" style="--x:${x}%;--y:${y}%;--px:${px}%;--py:${py}%;animation-delay:-${i * 1.3}s">
    ${raw(balloon(p?.skin || 'mint', p ? p.points : null))}<span class="flyer-tag"><strong>${p ? (p.me ? 'You' : p.name) : 'Free place'}</strong>${p ? html`<span class="sr-only">, place ${i + 1}, ${tasks(p.points)}</span>${upChip(p.up)}` : ''}</span></li>`;
}

const GROUPS = [['free', 'For everyone', ''], ['pro', 'With Pro', ''], ['story', 'For a story', 'Post your balloon in your story and all three open.']];
function shelf() {
  const now = mySkin();
  return html`<section class="card skins"><h2>Your balloon</h2>
    ${GROUPS.map(([kind, title, note]) => html`<h3>${title}</h3>${note ? html`<p class="small muted">${note}</p>` : ''}
      <ul>${Object.entries(SKINS).filter(([, s]) => s.kind === kind).map(([id, s]) => { const open = skinOpen(id); return html`<li><button type="button" class="skin js-skin ${id === now ? 'is-on' : ''}" data-skin="${id}" aria-pressed="${id === now}">
        <span class="skin-art ${open || s.shown ? '' : 'is-secret'}">${raw(balloon(id))}</span>${open ? '' : html`<span class="skin-lock ${s.shown ? 'is-corner' : ''}">${raw(PADLOCK)}</span>`}<span>${s.name}</span>${open ? '' : html`<span class="sr-only">, ${kind === 'pro' ? 'opens with Pro' : 'opens after a story'}</span>`}</button></li>`; })}</ul>`)}
  </section>`;
}

// ---- the picture for a story, 1080 x 1920 ----
async function storyPicture() {
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), g = c.getContext('2d');
  const paint = async (svg, x, y, w, h) => {
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" `).replace(/( xmlns="[^"]+")(.*?)\1/, '$1$2'))}`;
    await img.decode();
    g.drawImage(img, x, y, w, h);
  };
  const sky = g.createLinearGradient(0, 0, 0, 1920);
  sky.addColorStop(0, '#7fb2ec'); sky.addColorStop(1, '#e4f0fc');
  g.fillStyle = sky; g.fillRect(0, 0, 1080, 1920);
  await paint(`<svg viewBox="0 0 1080 1920">${cloud(90, 330, 2, 0.8)}${cloud(800, 620, 2.2, 0.8)}${cloud(-60, 900, 2, 0.7)}<path d="M0 1640c220-60 400-10 600-30s320-50 480 0v310H0Z" fill="#fff"/></svg>`, 0, 0, 1080, 1920);
  const n = recent(1).length;
  const wide = 560, tall = wide * 250 / 180; // room around the balloon for the ring
  await paint(balloon(mySkin(), n || null).replace('viewBox="0 0 120 170"', 'viewBox="-30 -40 180 250"'), (1080 - wide) / 2, 300, wide, tall);
  g.fillStyle = '#031f42'; g.textAlign = 'center';
  g.font = '800 84px Inter, system-ui, sans-serif';
  g.fillText(n ? `${n} TOEFL ${n === 1 ? 'task' : 'tasks'} today` : 'TOEFL practice', 540, 1230);
  g.font = '600 46px Inter, system-ui, sans-serif';
  g.fillText('Free tasks for the 2026 exam', 540, 1310);
  g.font = '800 58px Inter, system-ui, sans-serif';
  g.fillText('6climb.com', 540, 1440);
  return new Promise((ok) => { c.toBlob((b) => ok(new File([b], '6climb-story.png', { type: 'image/png' })), 'image/png'); });
}

async function storyDialog(done) {
  track('skin_story_opened');
  const file = await storyPicture();
  const url = URL.createObjectURL(file);
  const sheet = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] });
  const dlg = document.createElement('dialog');
  dlg.className = 'dialog story-dialog';
  mount(dlg, html`<img src="${url}" alt="Your balloon in the sky" width="180" height="320">
    <div><h2>Open three balloons</h2><ol><li>${sheet ? 'Send this picture to your Instagram story.' : 'Save the picture and post it in your Instagram story.'}</li><li>Tag @6climb.toefl on it.</li></ol>
    ${sheet ? html`<button class="btn btn-primary js-send" type="button">Share to story</button>` : html`<a class="btn btn-primary js-save" href="${url}" download="6climb-story.png">Save the picture</a><button class="btn btn-ghost js-posted" type="button" hidden>I posted it</button>`}
    <button class="btn btn-ghost js-close" type="button">Later</button></div>`);
  document.body.append(dlg);
  // ponytail: we take the learner's word. Instagram gives no way to check a story from a site.
  const got = () => { openStory(); track('skin_story_done'); dlg.close(); done(); };
  on(dlg, 'click', '.js-send', () => navigator.share({ files: [file] }).then(got, () => {})); // closed the sheet: nothing happens
  on(dlg, 'click', '.js-save', () => { $('.js-posted', dlg).hidden = false; });
  on(dlg, 'click', '.js-posted', got);
  on(dlg, 'click', '.js-close', () => dlg.close());
  dlg.addEventListener('close', () => { dlg.remove(); URL.revokeObjectURL(url); });
  dlg.showModal();
}

function draw(outlet, data, error) {
  const me = joined();
  const top = data?.top || [];
  const mine = data?.me;
  const span = data?.span === 'week' ? 'Last 7 days' : 'Last 24 hours';
  const status = !me || !data ? '' : !mine ? 'Finish one task and your balloon goes up.'
    : mine.place === 1 ? 'You are the highest. Keep going.'
      : `${mine.next ? `${mine.next + 1} more tasks` : 'One more task'} and you pass ${mine.over}.`;
  mount(outlet, html`
    <section class="page board">
      <header class="head board-head"><h1>Leaders</h1><p class="muted">${data ? span : ''}</p></header>
      <div class="sky">${raw(CLOUDS)}<ol>${SKY.map((_, i) => flyer(top[i], i, !data))}</ol></div>
      <p class="small muted board-key">The number is finished tasks. ${upChip(0.4)} is how much the practice score went up.${data?.span === 'week' ? ' Few people practised today, so this is the whole week.' : ''}</p>
      ${error ? html`<p class="notice" role="alert">${error}</p>` : ''}
      ${top.length > 6 ? html`<ol class="card board-list" start="7">${top.slice(6).map((p, i) => html`<li class="${p.me ? 'is-me' : ''}"><b>${i + 7}</b>${raw(balloon(p.skin))}<span>${p.me ? 'You' : p.name}</span>${upChip(p.up)}<small>${tasks(p.points)}</small></li>`)}</ol>` : ''}
      ${me ? html`<div class="board-end"><p class="board-me" role="status">${status}</p><a class="btn btn-primary" href="#/practice">Do a task</a></div>`
        : html`<form class="card board-join js-join"><h2>Send up your balloon</h2>
          <p>You have finished ${tasks(recent(1).length)} in the last 24 hours. Choose a name: everyone will see it, so do not use your full name.</p>
          <div class="row gap-s"><label class="field"><span class="sr-only">Name on the board</span><input name="name" required minlength="2" maxlength="20" autocomplete="nickname" placeholder="Nickname"></label>
          <button class="btn btn-primary" type="submit">Join</button></div></form>`}
      ${shelf()}
      <p class="small muted">A task, a test section and a lesson count as one each. The board shows only people who joined.${me ? html` <button class="link-btn js-leave" type="button">Leave the board</button>` : ''}</p>
    </section>`);
}

export default async function board(outlet) {
  let data = null;
  const show = async (work) => {
    try { data = await work(); draw(outlet, data); return true; } catch (err) { return err; }
  };
  draw(outlet);
  track('board_shown', { joined: !!joined() });
  const pick = async (id) => {
    wearSkin(id);
    track('skin_picked', { skin: id });
    const mine = data?.top.find((p) => p.me);
    if (mine) mine.skin = id;
    draw(outlet, data);
    $(`[data-skin="${id}"]`, outlet)?.focus({ preventScroll: true });
    if (!joined()) return toast(`${SKINS[id].name} is ready. Join to fly it.`);
    const r = await show(refresh);
    if (r !== true) toast(r.message, 'error');
  };
  on(outlet, 'click', '.js-skin', (e, btn) => {
    const id = btn.dataset.skin;
    if (skinOpen(id)) return pick(id);
    if (SKINS[id].kind === 'story') return storyDialog(() => pick(id)).catch(() => toast('The picture did not open. Try again.', 'error'));
    track('skin_locked', { skin: id });
    location.hash = '#/pro?from=balloon';
  });
  on(outlet, 'submit', '.js-join', async (e, form) => {
    e.preventDefault();
    const btn = $('button', form); btn.disabled = true;
    const r = await show(() => join(form.elements.name.value.trim()));
    if (r === true) track('board_joined', { points: recent(1).length }); else { toast(r.message, 'error'); if (joined()) draw(outlet, null, r.message); else btn.disabled = false; }
  });
  on(outlet, 'click', '.js-leave', async () => { const r = await show(leave); if (r !== true) toast(r.message, 'error'); });
  const r = await show(refresh);
  if (r !== true && outlet.querySelector('.board')) draw(outlet, null, r.message);
}
