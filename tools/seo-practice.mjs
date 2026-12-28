// "Practice questions with answers" for the English task guides: one free set per task, printed from the same bank
// the app uses, with the same recordings. The button on the guide opens the OTHER free set, so nothing is spoiled.
// Not here: Write an Email already has four full samples on its page.
import { BANK } from '../content/index.js';
import { makeCTest } from '../src/tasks/reading.js';
import { clipKey } from '../src/core/audio.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const SHOWN = {
  reading_ctw: 'ctw-ets-astronomy', reading_daily: 'daily-cafe-menu', reading_academic: 'acad-octopus',
  listening_response: 'resp-work-2', listening_conversation: 'conv-study-abroad', listening_announcement: 'ann-fire-drill',
  listening_academic: 'talk-supply-demand-housing', writing_sentence: 'bas-etsx-2', writing_discussion: 'ad-four-day-week',
  speaking_repeat: 'lr-lab', speaking_interview: 'iv-work-life',
};
// The free set the guide's buttons open. Email and Academic Discussion have nothing free printed: they open as before.
export const nextSet = (id) => (SHOWN[id] && id !== 'writing_discussion' ? BANK[id].slice(0, 2).find((s) => s.id !== SHOWN[id]).id : '');

const answer = (body, label = 'Show the answer') => `<details class="ans"><summary>${label}</summary>${body}</details>`;
const player = (label, clips) => `<audio controls preload="none" aria-label="${esc(label)}" src="/audio/${clips[0]}.mp3"${clips.length > 1 ? ` data-clips="${clips.join(' ')}"` : ''}></audio>`;
// The bank keeps the right option first in some sets and the app shuffles it. On a page the order is fixed, so turn it.
const turn = (q, i) => {
  const by = q.answer === 0 ? [2, 0, 3, 1, 3, 2][i % 6] : 0;
  const n = q.choices.length;
  return { ...q, choices: q.choices.map((_, k) => q.choices[(k - by + n) % n]), answer: (q.answer + by) % n };
};
const ask = (q, i, top = '') => {
  const t = turn(q, i);
  return `<div class="q">${top || `<p><b>${i + 1}. ${esc(q.q)}</b></p>`}<ol type="A">${t.choices.map((c) => `<li>${esc(c)}</li>`).join('')}</ol>${answer(`<p class="why"><b>${'ABCD'[t.answer]}. ${esc(t.choices[t.answer])}</b><br>${esc(q.explanation)}</p>`)}</div>`;
};
const paras = (s) => esc(s).replace(/\n\n/g, '<br><br>').replace(/\n/g, '<br>');
const lines = (s) => s.lines.map((l) => (s.lines.length > 1 ? `<b>${esc(l.speaker)}:</b> ` : '') + esc(l.text)).join('<br>');
const heard = (s) => `<p>${esc(s.context)}</p>
${player(s.title, s.lines.map((l) => clipKey(s.roles[l.speaker], l.text)))}
${s.questions.map((q, i) => ask(q, i)).join('\n')}
${answer(`<p class="passage">${lines(s)}</p>`, 'Read the transcript')}`;

// The finished sentence: tiles in order, with the words the test already gives.
const sentence = (q) => [q.prefix, ...q.tiles.flatMap((t, i) => [q.given?.[i], t]), q.given?.[q.tiles.length], q.suffix].filter(Boolean).join(' ').replace(/ ([?.!,])/g, '$1');
// What the test prints around the gaps: “I ___ ___ on Sunday.”
const frame = (q) => [q.prefix, ...q.tiles.flatMap((t, i) => [q.given?.[i], '____']), q.given?.[q.tiles.length], q.suffix].filter(Boolean).join(' ').replace(/ ([?.!,])/g, '$1');
const mixed = (q, i) => [...q.tiles, ...(q.distractor ? [q.distractor] : [])].map((t, k) => [clipKey(String(i), t + k), t]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);

const RENDER = {
  reading_ctw(s) {
    const { parts, blanks } = makeCTest(s.text);
    return `<p>Write down the missing letters. One line is one letter.</p>
<p class="passage">${parts.map((p) => (p.blank == null ? esc(p.t) : `${p.prefix}<u>${'_'.repeat(p.missing.length)}</u>`)).join('')}</p>
${answer(`<p class="why">${blanks.map((b, i) => `${i + 1}. <b>${b.word}</b>`).join(', ')}.</p>`, 'Show the 10 answers')}`;
  },
  reading_daily: (s) => `<p class="passage"><b>${esc(s.title || s.meta.subject)}</b><br><br>${paras(s.text)}</p>\n${s.questions.map((q, i) => ask(q, i)).join('\n')}`,
  reading_academic: (s) => `<p class="passage"><b>${esc(s.title)}</b><br><br>${paras(s.text)}</p>\n${s.questions.map((q, i) => ask(q, i)).join('\n')}`,
  listening_response: (s) => `<p>Play the line once, then choose the reply that fits best. On the test the line is not printed.</p>
${s.items.map((q, i) => ask({ ...q, explanation: `The line: “${q.prompt}” ${q.explanation}` }, i, `<p><b>${i + 1}.</b></p>${player(`Line ${i + 1}`, [clipKey(q.speaker, q.prompt)])}`)).join('\n')}`,
  listening_conversation: heard,
  listening_announcement: heard,
  listening_academic: heard,
  writing_sentence: (s) => `<p>Put the words into the gaps to make the reply. One gap is one tile. Some items have one extra tile.</p>
${s.items.map((q, i) => `<div class="q"><p><b>${i + 1}. ${esc(q.context.text)}</b></p><p>${esc(frame(q))}</p><p>${mixed(q, i).map((t) => `<span class="tile">${esc(t)}</span>`).join(' ')}</p>${answer(`<p class="why"><b>${esc(sentence(q))}</b><br>${esc(q.note)}${q.distractor ? ` Extra tile: <i>${esc(q.distractor)}</i>.` : ''}</p>`)}</div>`).join('\n')}`,
  writing_discussion: (s) => `<p>Set a timer for 10 minutes and write at least 100 words before you open the sample.</p>
<p class="passage"><b>Professor:</b> ${esc(s.professor.text)}<br>${s.students.map((x) => `<b>${esc(x.name)}:</b> ${esc(x.text)}`).join('<br>')}</p>
${answer(`<p class="passage model">${esc(s.model.text)}</p><p class="why">${esc(s.model.notes)}</p>`, 'Read a sample answer')}`,
  speaking_repeat: (s) => `<p>${esc(s.intro)} Play each sentence once, repeat it aloud, then check the text.</p>
<ol class="say">${s.sentences.map((x, i) => `<li>${player(`Sentence ${i + 1}`, [clipKey('AB'[i % 2], x)])}${answer(`<p class="why">${esc(x)}</p>`, 'Show the sentence')}</li>`).join('')}</ol>`,
  speaking_interview: (s) => `<p>${esc(s.intro)} Play a question, then speak for 45 seconds without preparing.</p>
<ol class="say">${s.questions.map((x, i) => `<li>${player(`Question ${i + 1}`, [clipKey('B', x)])}${answer(`<p class="why">${esc(x)}</p>`, 'Show the question')}</li>`).join('')}</ol>`,
};

const STYLE = `<style>.ans{margin:.6rem 0 0}.ans summary{cursor:pointer;color:var(--blue);font-weight:700;min-height:32px;padding:.2rem 0}main audio{display:block;width:100%;max-width:420px;margin:.4rem 0}.say li{margin:0 0 1rem}</style>`;
// Plays the lines of a dialogue one after another in one player.
const SCRIPT = `<script>document.querySelectorAll('audio[data-clips]').forEach((a)=>{const c=a.dataset.clips.split(' ');let i=0;a.addEventListener('ended',()=>{i=(i+1)%c.length;a.src='/audio/'+c[i]+'.mp3';if(i)a.play()})})</script>`;

export function practice(t) {
  if (!SHOWN[t.id]) return '';
  const set = BANK[t.id].find((s) => s.id === SHOWN[t.id]);
  const html = RENDER[t.id](set);
  return `<h2 id="practice">Free ${t.name} practice ${t.section === 'speaking' ? 'with audio' : 'questions with answers'}</h2>
<p class="small">Written by 6climb in the 2026 format. These are not ETS questions.</p>
${STYLE}
${html}${html.includes('data-clips') ? `\n${SCRIPT}` : ''}`;
}
