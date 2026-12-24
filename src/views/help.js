// Help chat (#/help, old #/feedback): the AI assistant answers at once; bugs,
// task mistakes and payment questions wait for a person, whose reply lands here.
// The thread is tied to this browser (localStorage), no sign-in needed.
import { html, mount, $, toast } from '../core/ui.js';
import { track } from '../core/track.js';

const KEY = '6climb-help-thread';
const SEEN = '6climb-help-seen';
export const threadId = () => localStorage.getItem(KEY);

// Called once on app start: a dot on "Help" when the team replied since the last visit.
export async function checkReplies() {
  const id = threadId();
  if (!id) return false;
  try {
    const { messages = [] } = await (await fetch(`/api/support?thread=${id}`)).json();
    const last = messages.filter((m) => m.role === 'admin').pop();
    return !!last && last.id > Number(localStorage.getItem(SEEN) || 0);
  } catch { return false; }
}

const who = { user: 'You', ai: '6climb assistant', admin: '6climb team' };

export default function help(outlet, params, query) {
  const where = query.task ? `${query.task}${query.set ? ` · ${query.set}` : ''}` : '';
  let messages = [];

  mount(outlet, html`
    <section class="page narrow">
      <header class="page-head">
        <h1>Help</h1>
        <p class="lead">Ask anything about 6climb, or report a mistake or a bug. The assistant answers right away; if it needs a person, the 6climb team replies here in this chat.</p>
      </header>
      <div class="card chat">
        <ol class="chat-log js-log" aria-live="polite"></ol>
        <form class="chat-form js-form" autocomplete="off">
          ${where ? html`<p class="small muted">About task: <code>${where}</code></p>` : ''}
          <label class="field"><span class="sr-only">Your message</span>
            <textarea name="text" rows="3" maxlength="2000" required placeholder="${where ? 'Question 3: the key says B, but C is correct because…' : 'Write your question or problem…'}"></textarea></label>
          <button class="btn btn-primary" type="submit">Send</button>
        </form>
      </div>
    </section>`);

  const log = $('.js-log', outlet);
  const draw = (pending) => {
    mount(log, html`${messages.length || pending ? '' : html`<li class="small muted">No messages yet.</li>`}
      ${messages.map((m) => html`<li class="msg msg-${m.role}"><span class="small muted">${who[m.role]}</span><p>${m.text}</p></li>`)}
      ${pending ? html`<li class="msg msg-ai"><span class="small muted">${who.ai}</span><p class="muted">Typing…</p></li>` : ''}`);
    log.scrollTop = log.scrollHeight;
    const admin = messages.filter((m) => m.role === 'admin').pop();
    if (admin) { localStorage.setItem(SEEN, admin.id); document.querySelectorAll('.has-dot').forEach((el) => el.classList.remove('has-dot')); }
  };

  const id = threadId();
  if (id) fetch(`/api/support?thread=${id}`).then((r) => r.json()).then((j) => { messages = j.messages || []; draw(); }, () => draw());
  else draw();

  $('.js-form', outlet).addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = e.target.elements.text;
    const text = box.value.trim();
    if (text.length < 2) return;
    let thread = threadId();
    if (!thread) { thread = crypto.randomUUID(); localStorage.setItem(KEY, thread); }
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    messages = [...messages, { role: 'user', text }];
    box.value = '';
    draw(true);
    try {
      const r = await fetch('/api/support', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ thread, text, where }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      messages = j.messages;
      track('help_message', { where });
    } catch (err) {
      messages = messages.slice(0, -1);
      box.value = text; // nothing typed is lost
      toast(err.message || 'Could not send. Please try again.', 'error');
    }
    btn.disabled = false;
    draw();
  });
}
