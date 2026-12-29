import { html } from '../core/ui.js';

const LETTERS = 'ABCD';
// ITP: "The planet Saturn [[have]] ..." with the four parts underlined and lettered.
export const marked = (sentence) => {
  let k = 0;
  return html`${sentence.split(/\[\[(.+?)\]\]/).map((p, i) => (i % 2 ? html`<span class="itp-part"><u>${p}</u><b>${LETTERS[k++]}</b></span>` : p))}`;
};
