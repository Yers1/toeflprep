// Hidden page #/admin: read every help chat and reply as "6climb team".
// The key (PRO_SECRET) is asked once and kept in this browser only.
import { html, mount, $, toast, fmtDateTime } from '../core/ui.js';

const KEY = '6climb-admin-key';
const who = { user: 'User', ai: 'AI', admin: 'You' };

async function api(path, opts = {}) {
  const r = await fetch(`/api/support${path}`, { ...opts, headers: { 'content-type': 'application/json', 'x-admin-key': localStorage.getItem(KEY) || '', ...opts.headers } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 403) localStorage.removeItem(KEY);
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return j;
}

export default async function admin(outlet, params, query) {
  if (!localStorage.getItem(KEY)) {
    mount(outlet, html`<section class="page narrow"><form class="card js-key"><label class="field"><span>Admin key</span><input name="k" type="password" required></label><button class="btn btn-primary">Open</button></form></section>`);
    $('.js-key', outlet).addEventListener('submit', (e) => { e.preventDefault(); localStorage.setItem(KEY, e.target.elements.k.value.trim()); admin(outlet, params, query); });
    return;
  }

  if (query.t) {
    const draw = (messages) => mount(outlet, html`
      <section class="page narrow">
        <p><a href="#/admin">← All chats</a></p>
        <div class="card chat">
          <ol class="chat-log">${messages.map((m) => html`<li class="msg msg-${m.role === 'admin' ? 'user' : m.role === 'user' ? 'admin' : 'ai'}"><span class="small muted">${who[m.role]} · ${fmtDateTime(new Date(m.created_at).getTime())}</span><p>${m.text}</p></li>`)}</ol>
          <form class="chat-form js-reply"><textarea name="text" rows="3" required placeholder="Reply as 6climb team…"></textarea><button class="btn btn-primary">Send</button></form>
        </div>
      </section>`);
    const bind = (messages) => {
      draw(messages);
      $('.js-reply', outlet).addEventListener('submit', async (e) => {
        e.preventDefault();
        try { bind((await api('', { method: 'POST', body: JSON.stringify({ admin: true, thread: query.t, text: e.target.elements.text.value }) })).messages); toast('Sent'); }
        catch (err) { toast(err.message, 'error'); }
      });
    };
    try { bind((await api(`?admin=1&thread=${encodeURIComponent(query.t)}`)).messages); } catch (err) { toast(err.message, 'error'); }
    return;
  }

  try {
    const { threads } = await api('?admin=1');
    threads.sort((a, b) => (b.waiting - a.waiting) || (a.last < b.last ? 1 : -1));
    mount(outlet, html`
      <section class="page">
        <header class="page-head"><h1>Help chats</h1><p class="lead">${threads.filter((t) => t.waiting).length} waiting for you · ${threads.length} total</p></header>
        <div class="card"><ul class="admin-list">${threads.map((t) => html`
          <li><a href="#/admin?t=${t.thread}">${t.waiting ? html`<strong>● waiting</strong> ` : ''}${fmtDateTime(new Date(t.last).getTime())} · ${t.count} msgs${t.where ? ` · ${t.where}` : ''}</a>
            <p class="small muted">${t.preview.slice(0, 140)}</p></li>`)}</ul></div>
      </section>`);
  } catch (err) { toast(err.message, 'error'); }
}
