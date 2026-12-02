// "Found a mistake or have a tip?" — sent as a PostHog `feedback` event
// (readable in PostHog → Activity). ponytail: no backend; add an email or
// Telegram forward when volume makes PostHog inconvenient.
import { html, mount, $, toast } from '../core/ui.js';
import { send } from '../core/track.js';

export default function feedback(outlet, params, query) {
  const where = query.task ? `${query.task}${query.set ? ` · ${query.set}` : ''}` : '';
  mount(outlet, html`
    <section class="page narrow">
      <header class="page-head">
        <h1>Found a mistake or have a tip?</h1>
        <p class="lead">A wrong answer key, a typo, a confusing explanation, or an idea for 6climb — write it here. We read every message.</p>
      </header>
      <form class="card js-fb" autocomplete="off">
        <fieldset class="row gap-s wrap">
          <legend class="small muted">What is it about?</legend>
          <label class="check"><input type="radio" name="kind" value="mistake" ${query.task ? 'checked' : ''}> A mistake in a task</label>
          <label class="check"><input type="radio" name="kind" value="tip" ${query.task ? '' : 'checked'}> A tip or idea</label>
          <label class="check"><input type="radio" name="kind" value="bug"> Something is broken</label>
        </fieldset>
        ${where ? html`<p class="small muted">Task: <code>${where}</code></p>` : ''}
        <label class="field"><span>Your message</span>
          <textarea name="text" rows="6" maxlength="2000" required placeholder="Question 3: the key says B, but C is correct because…"></textarea></label>
        <label class="field"><span>Contact for a reply (optional)</span>
          <input name="contact" type="text" maxlength="120" placeholder="Telegram @name or email"></label>
        <button class="btn btn-primary" type="submit">Send</button>
        <p class="small muted">Or write to <a href="mailto:hello@6climb.com">hello@6climb.com</a>.</p>
      </form>
    </section>`);

  $('.js-fb', outlet).addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const text = String(f.get('text')).trim();
    if (text.length < 5) return toast('Please write a few words.', 'error');
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    const ok = await send('feedback', { kind: f.get('kind'), text, contact: String(f.get('contact')).trim(), where });
    btn.disabled = false;
    // Keep the text if it did not arrive, so nothing typed is lost.
    if (!ok) return toast('Could not send. Please email it to hello@6climb.com instead.', 'error');
    mount(outlet, html`<section class="page narrow"><div class="card"><h1>Thank you!</h1><p>Your message is on its way. If you left a contact, we will reply there.</p><p><a class="btn btn-ghost" href="#/">Back to the dashboard</a></p></div></section>`);
  });
}
