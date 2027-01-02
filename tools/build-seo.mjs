// Builds the public, indexable guide pages (toefl-2026/*.html) and sitemap.xml.
// The app lives behind /app#/… which Google cannot index, so each TOEFL 2026 task
// gets one static page: format, scoring, an original example, tips, and a link
// straight into that task's practice. Run: node tools/build-seo.mjs
// Facts come from docs/RESEARCH.md (ETS sources listed there).

import { writeFileSync, mkdirSync } from 'node:fs';
import { OFFICIAL_TESTS } from '../src/data/official.js';
import xWriting from '../content/bank/extra_writing.js';
import { TEST_PAGES } from './test-pages.mjs';
import { ITP_SETS, itpSet } from '../src/core/itp.js';
import { practice, nextSet } from './seo-practice.mjs';
import { sectionMinutes } from '../src/core/testmodel.js';
import { TESTS } from '../content/index.js';

const SITE = 'https://6climb.com';
const PUBLISHED = '2026-12-06';
// Change by hand, only after the guides' text changes and the facts are checked against ETS again.
const UPDATED = '2026-12-06';
const NEW_PATTERN = '2026-12-22'; // the format hub and Write an Email
const RETITLED = '2026-12-27'; // the 12 English task guides and the score scale: titles and questions from Google suggestions
const PRACTICE_SETS = '2026-12-28'; // practice questions with answers on 11 task guides, Reading and Listening practice tests, pricing.md
const PT_UPDATED = '2027-01-02'; // the free practice test page: set to the release day
const CHECKER = '2026-12-23'; // the email checker, the ETS answer sheet and two retitled guides
const SECTION_PAGES = '2026-12-25'; // Speaking practice and the Writing practice test
const RU_UPDATED = '2026-12-16'; // both landing pages and the Russian guides
const RU_TASKS = '2026-12-21'; // the 12 Russian task guides
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const bdi = (lang) => (a) => (lang === 'ar' ? `<bdi>${a}</bdi>` : a); // English links in an Arabic line run right to left
// 27 Aralık 2026: a date with hyphens turns over in an Arabic line. The other languages keep 2026-12-27
const day = (iso, lang) => (/^(ar|tr)$/.test(lang) ? new Date(iso).toLocaleDateString(`${lang}-u-nu-latn`, { dateStyle: 'long', timeZone: 'UTC' }) : iso);
const text = (h) => h.replace(/<br>/g, '\n').replace(/<\/(p|li|div|tr)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();

// ETS pages the facts were checked against (opened 2026-12-06).
const ETS = {
  content: 'https://www.ets.org/toefl/test-takers/ibt/about/content.html',
  scores: 'https://www.ets.org/toefl/test-takers/ibt/scores/understand-scores.html',
  writing: 'https://www.ets.org/content/dam/ets-org/pdfs/toefl/writing-rubrics.pdf',
  speaking: 'https://www.ets.org/content/dam/ets-org/pdfs/toefl/speaking-rubrics.pdf',
  scale: 'https://www.ets.org/toefl/institutions/ibt/score-scale-update.html',
  overview: 'https://www.ets.org/pdfs/toefl/toefl-ibt-test-overview.pdf',
  flyer: 'https://www.ets.org/content/dam/ets-org/pdfs/toefl/toefl-ibt-updates-flyer-for-students.pdf', // the old structure
  india: 'https://www.in.ets.org/toefl/test-takers/ibt/register/fees.html', // opened 2026-12-22
  options: 'https://www.ets.org/toefl/test-takers/ibt/about/testing-options.html',
  spec: 'https://www.ets.org/content/dam/ets-org/pdfs/toefl/toefl-ibt-test-specifications-2026.pdf',
};

const SECTIONS = {
  reading: { name: 'Reading', meta: '~30 minutes · ~50 questions · adaptive, 2 modules' },
  listening: { name: 'Listening', meta: '~29 minutes · ~47 questions · adaptive, 2 modules' },
  writing: { name: 'Writing', meta: '~23 minutes · 12 items · 3 task types' },
  speaking: { name: 'Speaking', meta: '~8 minutes · 11 items · no preparation time' },
};

const EMAIL_NOW = '/app#/practice/writing_email?set=em-x-broken-tent';

const rubric = (rows, head = ['Score', 'What it looks like']) => `<table><thead><tr><th>${head[0]}</th><th>${head[1]}</th></tr></thead><tbody>${rows.map(([s, t]) => `<tr><td><b>${s}</b></td><td>${t}</td></tr>`).join('')}</tbody></table>`;
const mcq = (q, opts, right, why, ans = 'Answer') => `<div class="q"><p><b>${q}</b></p><ol type="A">${opts.map((o, i) => `<li${i === right ? ' class="ok"' : ''}>${o}</li>`).join('')}</ol><p class="why"><b>${ans}: ${'ABCD'[right]}.</b> ${why}</p></div>`;

const TASKS = [
  // ── Reading ─────────────────────────────────────────────────────────
  {
    slug: 'complete-the-words', id: 'reading_ctw', section: 'reading', name: 'Complete the Words',
    ask: [['How much time do you get for Complete the Words?', `ETS doesn't publish a separate time for this task. It gives about 30 minutes for the whole Reading section, and the test adapts, so the time can vary.`]],
    desc: 'TOEFL 2026 Complete the Words: a short academic paragraph with the second half of about 10 words missing. Format, how it works, an example with answers and tips.',
    intro: 'Complete the Words is the first Reading task of the new TOEFL iBT. You see a short academic paragraph. The first sentence is complete; after that, about ten words have their second half removed, and you type the missing letters. It checks vocabulary, spelling and grammar in context at the same time.',
    format: [['Text', 'Academic paragraph of 70–100 words'], ['Gaps', 'About 10 words, second half of each word missing'], ['Answer', 'Type the missing letters'], ['Scoring', 'Machine-scored']],
    scoring: '<p>The answers are fixed, so the task is scored automatically. A word counts only if it is spelled correctly and fits the sentence: the right word in the wrong form (<i>walk</i> instead of <i>walks</i>) does not help you.</p>',
    example: `<p class="passage">Honeybees share the location of food through a movement known as the waggle dance. A bee that fi<u>___</u> a rich sou<u>___</u> of nectar ret<u>____</u> to the hi<u>__</u> and wa<u>___</u> in a fig<u>___</u>-eight pat<u>____</u> on the comb. The an<u>___</u> of the cen<u>____</u> run sh<u>___</u> the direction of the flowers relative to the sun.</p>
<p class="why"><b>Answers:</b> finds, source, returns, hive, walks, figure, pattern, angle, central, shows. Notice the grammar clues: <i>a bee that fi___</i> needs a singular present verb (<i>finds</i>), and <i>sh___</i> after the subject <i>the angle</i> must be <i>shows</i>, not <i>show</i>.</p>`,
    tips: [
      'Read the whole complete first sentence carefully: it sets the topic, and the topic narrows down every gap.',
      'Before guessing a word, decide what part of speech the gap needs (noun, verb, adjective) from the words around it.',
      'Check endings: subject–verb agreement (<i>-s</i>), plurals, past tense <i>-ed</i>. Most lost points are a correct word in the wrong form.',
      'Spelling counts. Practise academic words you know by meaning but rarely write: <i>environment, significant, necessary, occurrence</i>.',
      'Do not spend long on one gap. Fill the easy ones first; the finished sentence often reveals the hard word.',
    ],
  },
  {
    slug: 'read-in-daily-life', id: 'reading_daily', section: 'reading', name: 'Read in Daily Life',
    desc: 'TOEFL 2026 Read in Daily Life: short real-world texts like notices, emails, menus and schedules with 2–3 questions each. Format, example question with answer and tips.',
    intro: 'Read in Daily Life uses short, non-academic texts you could meet anywhere: a notice on a door, an email, a menu, a schedule, a social media post. Each text has two or three multiple-choice questions about details, purpose and what you can infer.',
    format: [['Texts', 'Notices, emails, menus, schedules, posts (15–150 words)'], ['Questions', '2–3 per text, multiple choice'], ['Skills', 'Details, purpose, inference'], ['Scoring', 'Machine-scored']],
    scoring: '<p>Each question has one correct answer and is scored automatically. Wrong options usually repeat words from the text but change one detail: a date, a condition, who does what.</p>',
    example: `<p class="passage"><b>LIBRARY NOTICE</b><br>From Monday, March 3, second-floor study rooms can only be booked online. Bookings open 48 hours in advance and last up to two hours. Rooms not claimed within 15 minutes of the start time will be released to other students. Questions? Ask at the front desk.</p>
${mcq('What is the notice mainly about?', ['New library opening hours', 'A change in how study rooms are reserved', 'The location of the front desk', 'An increase in the number of study rooms'], 1, 'The key sentence is that rooms “can only be booked online” from March 3. The other options mention things that appear in the notice or sound plausible, but none of them is what is changing.')}
${mcq('What will most likely happen to a student who arrives 20 minutes after their booking starts?', ['Their booking will be extended', 'They will have to pay a fee', 'The room may be given to someone else', 'They must book again 48 hours later'], 2, 'Rooms not claimed within 15 minutes “will be released to other students”. This is an inference question: the text never mentions 20 minutes, you apply the rule.')}`,
    tips: [
      'Read the question first, then scan the text for the one line that answers it. These texts are short; you rarely need to read them twice.',
      'Watch for small changes in the wrong options: a different day, “must” instead of “can”, the right action done by the wrong person.',
      'For purpose questions (“Why was this email written?”), look at the first and last lines: that is where the writer says what they want.',
      'Learn the vocabulary of everyday texts: <i>refund, deadline, valid, in advance, upon request, subject to availability</i>.',
    ],
  },
  {
    slug: 'read-an-academic-passage', id: 'reading_academic', section: 'reading', name: 'Read an Academic Passage',
    desc: 'TOEFL 2026 Read an Academic Passage: a ~200-word text with 5 questions on main idea, detail, inference, vocabulary and purpose. Format, example and strategy.',
    intro: 'Read an Academic Passage is the closest task to the old TOEFL Reading, but much shorter: about 200 words on a university topic, followed by five questions. The question types cover main idea, details, inference, vocabulary in context and the author’s purpose.',
    format: [['Text', 'Academic passage, about 200 words'], ['Questions', '5, multiple choice'], ['Types', 'Main idea, detail, inference, vocabulary, purpose'], ['Scoring', 'Machine-scored']],
    scoring: '<p>Each question is scored automatically, one point per correct answer. Because Reading is adaptive, how well you do in the first module decides whether the second module is harder (more academic texts) or easier.</p>',
    example: `<p class="passage">Cities are often several degrees warmer than the countryside around them, an effect known as the urban heat island. Dark surfaces such as asphalt and roofs absorb sunlight during the day and release the stored heat slowly at night. At the same time, cities have fewer trees and less open soil, so less water evaporates to cool the air. Some cities now paint roofs white or plant trees along streets; early studies suggest these measures can lower local temperatures, although results vary with climate.</p>
${mcq('According to the passage, why do cities stay warm at night?', ['Traffic produces more heat after dark', 'Dark surfaces release heat they stored during the day', 'Trees trap warm air near the ground', 'Wind is weaker in cities at night'], 1, 'The second sentence says dark surfaces “release the stored heat slowly at night”. Options A and D are not mentioned; C reverses the role of trees.')}
${mcq('What can be inferred about white roofs?', ['They work equally well in every city', 'They are the only proven solution', 'Their effect may depend on the local climate', 'They increase the amount of evaporation'], 2, '“Results vary with climate” tells you the effect is not the same everywhere. Answer A contradicts this, and B is too strong.')}`,
    tips: [
      'Read the first sentence of the passage slowly: in a 200-word text it usually states the main idea.',
      'For vocabulary questions, replace the word with each option and reread the sentence. The answer is the meaning in this context, not the most common meaning.',
      'Be suspicious of extreme options: <i>only, always, never, all</i>. Academic texts hedge (<i>suggest, may, often</i>), and so do correct answers.',
      'For inference questions, the answer must follow from the text, not from your general knowledge about the topic.',
    ],
  },
  // ── Listening ───────────────────────────────────────────────────────
  {
    slug: 'listen-and-choose-a-response', id: 'listening_response', section: 'listening', name: 'Listen and Choose a Response',
    ask: [['Can you hear the audio again in Listen and Choose a Response?', `ETS says recordings are played once, so you can't replay them on the test. You can take notes while you listen.`]],
    desc: 'TOEFL 2026 Listen and Choose a Response: hear one line and pick the most natural reply. How indirect answers work, an example with explanation, and tips.',
    intro: 'In Listen and Choose a Response you hear one short line, a question or a comment, and choose the reply that fits best. It sounds easy, but the correct answer is often indirect, the way people really talk: “I’m on the last chapter” instead of “No, not yet”.',
    format: [['Audio', 'One spoken line, heard once'], ['Answer', 'Choose the most natural reply'], ['Skills', 'Indirect answers, tone, speaker’s intent'], ['Scoring', 'Machine-scored']],
    scoring: '<p>One point per correct answer, scored automatically. The wrong options are designed to sound related: they repeat a word you heard, answer a different question, or use the wrong tense.</p>',
    example: `<p class="passage"><b>You hear:</b> “Have you finished the reading for Thursday’s seminar?”</p>
${mcq('Choose the best response.', ['The seminar room is on the third floor.', 'I’m on the last chapter.', 'Yes, I read it last Thursday.', 'Reading is my favourite subject.'], 1, 'B answers indirectly: the speaker has almost finished. A and D just repeat words from the question (“seminar”, “reading”). C sounds like a yes, but “last Thursday” does not fit a reading <i>for</i> this Thursday.')}`,
    tips: [
      'First decide what kind of line you heard: a yes/no question, a wh- question, a request, a suggestion or a complaint. The reply must match that function.',
      'Be careful with options that repeat a word from the audio. On this task, a repeated word is more often a trap than a clue.',
      'Expect indirect answers. “I have a class until five” can mean “no” to an invitation.',
      'Check tense and time: an answer about the past cannot respond to a question about the future.',
    ],
  },
  {
    slug: 'listen-to-a-conversation', id: 'listening_conversation', section: 'listening', name: 'Listen to a Conversation',
    ask: [['Can you replay the audio in Listen to a Conversation?', `ETS says recordings are played once, so you can't replay them on the test. You can take notes while you listen.`]],
    desc: 'TOEFL 2026 Listen to a Conversation: a short campus or daily-life dialogue with 2 questions. Format, an example transcript with questions, and note-taking tips.',
    intro: 'Listen to a Conversation plays a short dialogue, about ten turns, between two people on campus or in daily life: a student and a professor, two classmates, a customer and an employee. You then answer two questions, usually about why they are talking and what happens next.',
    format: [['Audio', 'Conversation of about 10 turns'], ['Questions', '2, multiple choice'], ['Skills', 'Purpose, key details, speaker attitude'], ['Scoring', 'Machine-scored']],
    scoring: '<p>Each question is worth one point and scored automatically. The first question is often about the main purpose of the conversation; the second about a detail or what a speaker will do.</p>',
    example: `<p class="passage"><b>Student:</b> Hi, I wanted to ask about the lab report. I was sick on Monday, so I missed the experiment.<br><b>Professor:</b> I’m sorry to hear that. Are you feeling better?<br><b>Student:</b> Yes, thanks. Is there any way I can still do it?<br><b>Professor:</b> The equipment is set up until Friday. If you come to the lab on Thursday afternoon, my assistant can supervise you.<br><b>Student:</b> Thursday works. Should I still hand in the report next week?<br><b>Professor:</b> Let’s give you an extra three days. Just mention it at the top of the report.</p>
${mcq('Why does the student talk to the professor?', ['To ask for a higher grade', 'To find a way to do a missed experiment', 'To complain about the lab equipment', 'To change lab partners'], 1, 'The student missed the experiment and asks “Is there any way I can still do it?”')}
${mcq('What will the student most likely do on Thursday?', ['Hand in the report', 'Meet the professor in her office', 'Do the experiment with the assistant', 'Take a make-up exam'], 2, 'The professor says that on Thursday afternoon her assistant can supervise the student in the lab. The report gets three extra days, so A is wrong.')}`,
    tips: [
      'In the first two or three turns, listen for the problem or the request. That is almost always the answer to the purpose question.',
      'Note changes of plan: “Actually…”, “Let’s…”, “Instead…”. Questions often test the final decision, not the first suggestion.',
      'Take very short notes: who, problem, solution, next step. Four words are enough.',
      'Listen to tone: “Well, I guess…” signals doubt; questions about attitude depend on it.',
    ],
  },
  {
    slug: 'listen-to-an-announcement', id: 'listening_announcement', section: 'listening', name: 'Listen to an Announcement',
    ask: [['Can you replay the audio in Listen to an Announcement?', `ETS says recordings are played once, so you can't replay them on the test. You can take notes while you listen.`]],
    desc: 'TOEFL 2026 Listen to an Announcement: a campus or classroom announcement with 2 questions about key information and changes. Example and tips.',
    intro: 'Listen to an Announcement plays one speaker making a campus or classroom announcement: a schedule change, a new rule, an event. You answer two questions about the key information and what listeners need to do.',
    format: [['Audio', 'One speaker, campus or classroom announcement'], ['Questions', '2, multiple choice'], ['Skills', 'Key information, changes, instructions'], ['Scoring', 'Machine-scored']],
    scoring: '<p>One point per question, scored automatically. Announcements usually contain one change and one instruction, and the questions target exactly those.</p>',
    example: `<p class="passage"><b>You hear:</b> “Good morning, everyone. Before we start, a quick change: next week’s guest lecture will not be in this room. Because more people signed up than expected, it’s moving to the main auditorium in the Science Building. The time stays the same, ten a.m. on Wednesday. Please bring your student ID; you’ll need it to enter the building before nine-thirty.”</p>
${mcq('What has changed about the guest lecture?', ['The day', 'The time', 'The location', 'The speaker'], 2, 'It is moving to the main auditorium; the speaker says “the time stays the same”.')}
${mcq('What are students asked to do?', ['Sign up again online', 'Bring their student ID', 'Arrive before nine-thirty', 'Read an article in advance'], 1, '“Please bring your student ID.” The nine-thirty detail is about when the ID is needed, so C is a trap built from a real detail.')}`,
    tips: [
      'Listen for the signal words of a change: <i>instead, no longer, moving to, has been cancelled, will now</i>.',
      'Separate what changes from what stays the same; trap options use the details that did not change.',
      'The instruction usually comes at the end: <i>please…, make sure…, don’t forget…</i>.',
      'Write numbers and times as you hear them. Questions love the difference between the old and the new time.',
    ],
  },
  {
    slug: 'listen-to-an-academic-talk', id: 'listening_academic', section: 'listening', name: 'Listen to an Academic Talk',
    ask: [['Can you replay the audio in Listen to an Academic Talk?', `ETS says recordings are played once, so you can't replay them on the test. You can take notes while you listen.`]],
    desc: 'TOEFL 2026 Listen to an Academic Talk: a short lecture with 4 questions on main idea, examples and organization. Example transcript, questions and tips.',
    intro: 'Listen to an Academic Talk is a short lecture by a professor on a university topic, much shorter than the lectures on the old TOEFL. You answer four questions about the main idea, the examples the speaker uses, how the talk is organized and what can be inferred.',
    format: [['Audio', 'Short academic lecture, one speaker'], ['Questions', '4, multiple choice'], ['Skills', 'Main idea, examples, organization, inference'], ['Scoring', 'Machine-scored']],
    scoring: '<p>Each question is one point, scored automatically. Talks appear more often in the harder second module, so they matter for high scores.</p>',
    example: `<p class="passage"><b>You hear:</b> “Today I want to talk about why some birds migrate at night. You might think flying in the dark is harder, but it has real advantages. First, the air is cooler, so birds lose less water. Second, the air is usually calmer at night. And third, flying at night leaves the daytime free for feeding. Take the warblers we saw in last week’s video: they fly all night and spend the day eating insects to rebuild their energy for the next flight.”</p>
${mcq('What is the talk mainly about?', ['How birds find food', 'The advantages of migrating at night', 'Why warblers eat insects', 'How weather affects bird songs'], 1, 'The speaker introduces the topic in the first sentence and then lists three advantages.')}
${mcq('Why does the professor mention warblers?', ['To give an example of the third advantage', 'To compare day and night migration', 'To introduce a new topic', 'To correct a mistake in the video'], 0, 'The warblers fly at night and use the day for feeding, which illustrates the third point. Questions about <i>why</i> an example is mentioned are common.')}`,
    tips: [
      'The topic is almost always stated in the first one or two sentences. Do not miss the start while looking at the screen.',
      'Listen for structure words: <i>first, second, another reason, for example, take…, in contrast</i>. Organization questions are built on them.',
      'When the speaker gives an example, ask yourself which point it supports. That is exactly what the “why does the professor mention…” question asks.',
      'Notes: the topic, then the numbered points, then the example next to its point.',
    ],
  },
  // ── Writing ─────────────────────────────────────────────────────────
  {
    slug: 'build-a-sentence', id: 'writing_sentence', section: 'writing', name: 'Build a Sentence',
    ask: [['What is the time limit for Build a Sentence?', `ETS gives a time for the whole Writing section, about 23 minutes, and not for this task alone. The email takes 7 minutes and the discussion post 10, so about 6 minutes are left for the 10 sentences.`]],
    desc: 'TOEFL 2026 Build a Sentence: put word tiles in order to answer a short message. 10 items in about 6 minutes. Format, worked examples, the grammar it tests and tips.',
    intro: 'Build a Sentence is the first Writing task. Someone writes you a short message, and you answer it by putting word tiles in the right order. Some items contain an extra tile that does not belong. It mostly tests word order: questions, embedded questions (“Do you know where…”), negatives and tenses.',
    format: [['Items', '10'], ['Time', 'About 6 minutes for all 10 (an estimate: ETS gives only the section total)'], ['Answer', 'Drag word tiles into order; some items have an extra tile'], ['Scoring', 'Machine-scored, right or wrong per item']],
    scoring: '<p>Each item is scored automatically. Prep sources report no partial credit: one tile in the wrong place and the item is wrong. That makes accuracy more important than speed; 10 items in about six minutes leaves roughly 35 seconds each.</p>',
    example: `<div class="q"><p><b>Message:</b> “The team meeting has been moved to tomorrow.”</p><p>Tiles: <span class="tile">can</span> <span class="tile">you</span> <span class="tile">tell me</span> <span class="tile">where</span> <span class="tile">it</span> <span class="tile">will be</span> <span class="tile">is</span></p><p class="why"><b>Answer:</b> “Can you tell me where it will be?” The extra tile is <i>is</i>. After <i>tell me where</i> the word order is a statement (<i>it will be</i>), not a question (<i>will it be</i>). This embedded-question pattern is the most common trap in the task.</p></div>
<div class="q"><p><b>Message:</b> “Did you find the book you needed?”</p><p>Tiles: <span class="tile">the library</span> <span class="tile">had</span> <span class="tile">already</span> <span class="tile">lent</span> <span class="tile">it</span> <span class="tile">out</span></p><p class="why"><b>Answer:</b> “No, the library had already lent it out.” Note the position of <i>already</i> (between <i>had</i> and the past participle) and the pronoun inside the phrasal verb: <i>lent it out</i>, never <i>lent out it</i>.</p></div>`,
    tips: [
      'Read the message first: your sentence must answer it, and the tense of the message usually tells you the tense of the answer.',
      'Embedded questions use statement order: <i>Do you know where <b>the station is</b>?</i>, not <i>where is the station</i>. This one rule decides many items.',
      'Look for the extra tile before you start. It is usually a second auxiliary (<i>is</i> / <i>does</i>) or a word in the wrong form.',
      'Know where adverbs go: <i>already, never, still, just</i> sit between the auxiliary and the main verb.',
      'Pronouns go inside phrasal verbs: <i>turn it off, pick her up</i>.',
    ],
  },
  {
    slug: 'write-an-email', id: 'writing_email', section: 'writing', name: 'Write an Email',
    ask: [['How many words should a TOEFL email have?', `The ETS practice test gives no word count. It asks you to write as much as you can in complete sentences. Cover all three points first, then add detail.`]],
    title: 'TOEFL 2026 Write an Email: 4 Samples, Template & Tips | 6climb',
    desc: 'Four TOEFL 2026 Write an Email samples with notes, a simple template, the scoring criteria in plain words and free practice. 7 minutes, three points, scored 0–5.',
    intro: 'In Write an Email you get a short situation from university or daily life and three points your email must cover: explain something, ask for something, suggest something. You have 7 minutes. The email is scored on a 0–5 scale for how well it achieves its purpose, its language and its tone.',
    format: [['Items', '1 email'], ['Time', '7 minutes'], ['Task', 'A situation plus 3 points you must cover'], ['Scoring', '0–5 by the ETS rubric']],
    scoring: `<p>The ETS scoring guide looks at four things: <b>elaboration</b> (all three points covered and developed, not just mentioned), <b>syntax and word choice</b> (varied sentences, precise vocabulary), <b>social conventions</b> (polite, right register, clear order of requests) and <b>accuracy</b> (grammar and vocabulary errors). In short:</p>
${rubric([['5', 'Fully successful: clear, effective, consistent control of language, almost no errors beyond small typos'], ['4', 'Generally successful: adequate detail, some sentence variety, mostly appropriate tone, few errors'], ['3', 'Partly successful: the task is mostly done but parts are unclear; moderate range; noticeable errors in structure or tone'], ['2', 'Mostly unsuccessful: few or irrelevant details, limited sentences, errors pile up'], ['1', 'Unsuccessful: telegraphic, frequent serious errors, language mostly copied from the prompt'], ['0', 'Blank, off-topic, not in English or copied']])}<p class="small">Paraphrased from the <a href="${ETS.writing}">ETS Writing Scoring Guide (PDF)</a>.</p>`,
    example: `<p class="passage"><b>Situation:</b> You recently joined your university’s hiking club. The next trip is on the same day as one of your exams. Write to the organizer, Dana. In your email: explain your situation; ask about other trips this month; offer to help the club in some way.</p>
<p class="passage model">Hi Dana,<br><br>I joined the hiking club two weeks ago and was really looking forward to Saturday’s trip to Pine Ridge. Unfortunately, I’ve just found out that my statistics exam was moved to that morning, so I won’t be able to come.<br><br>Are there any other trips planned for this month? I’m free most weekends after the 15th, and I’d be happy to join a shorter hike if there is one.<br><br>Also, I know the club is new, so if you need help with anything, for example making posters or organizing the sign-up list, just let me know. I enjoy that kind of work.<br><br>Thanks for understanding,<br>Aliya</p>
<p class="why">Why this works: every point is covered and developed with a detail (the exam moved, free after the 15th, posters and sign-up list); the tone is friendly but polite; sentences vary. It is about 120 words, which fits comfortably in 7 minutes.</p>`,
    more: `<h2>A simple template</h2>
<ol><li>Greeting that fits the reader: <i>Dear Professor Lin,</i> or <i>Hi Leo,</i></li><li>One or two sentences: who you are, if they may not know, and why you are writing.</li><li>Point 1 with one concrete detail.</li><li>Point 2 with one concrete detail.</li><li>Point 3 with one concrete detail.</li><li>A short closing line and your name.</li></ol>
<p>Learn the order, not ready-made sentences. The three points change every time, and most of the email has to answer them.</p>
<h2>Sample 2: formal, to a professor</h2>
<p class="passage"><b>Situation:</b> Your laptop broke two days before your biology report is due. Write to Professor Lin. Explain what happened, ask for more time, and offer a way to show the work you have done.</p>
<p class="passage model">Dear Professor Lin,<br><br>I am in your Tuesday biology lab, and I am writing about the report due this Friday. My laptop stopped working last night, and the repair shop needs until Saturday to recover my files.<br><br>Could I submit the report on Monday instead? I have only the last section left to write, so Sunday would be enough to finish it.<br><br>In the meantime, I could show you my handwritten lab notes and the graphs I printed last week. I can bring them to your office hours on Thursday.<br><br>Thank you for considering my request.<br><br>Sincerely,<br>Maya Torres</p>
<p class="why"><b>Why it works:</b> the request comes after the reason, and it names an exact day. <i>Could I</i> is more polite than <i>Can I</i>, which suits a professor.</p>
<h2>Sample 3: formal, to an office</h2>
<p class="passage"><b>Situation:</b> The heater in your dorm room has been broken for a week, and nobody has answered your first report. Write to the housing office. Describe the problem, explain how it affects you, and ask when it will be fixed.</p>
<p class="passage model">Hello,<br><br>My name is Omar Haddad, and I live in room 214 of Maple Hall. The heater in my room stopped working last Monday. I reported it through the online form the next day, but nobody has come yet.<br><br>The room gets very cold at night, so I study in the library until it closes and sleep in a sweater. My roommate has already caught a cold.<br><br>Could you tell me when someone will be able to repair it? I am in my room every day after 3 p.m. If it takes longer than two days, could we borrow a portable heater?<br><br>Thank you for your help.<br><br>Best regards,<br>Omar Haddad</p>
<p class="why"><b>Why it works:</b> it is firm but not angry. Look at the word order: <i>when someone will be able</i>, not <i>when will someone be able</i>. A question inside another question keeps normal word order.</p>
<h2>Sample 4: informal, to a classmate</h2>
<p class="passage"><b>Situation:</b> Your classmate Leo invited you to a study group, but you work at that time. Write to Leo. Thank him, explain the problem, and suggest another time.</p>
<p class="passage model">Hi Leo,<br><br>Thanks for inviting me to the economics study group! I’d love to join before the midterm, because I still find the chapter on inflation confusing.<br><br>The only problem is the time. I work at the campus café on Wednesdays until 7, so I’d miss most of the meeting.<br><br>How about Thursday at 5 instead? There are still a few free study rooms in the library that day. If Thursday doesn’t work for everyone, I could also do Sunday afternoon. I can bring my notes from the last two lectures, too.<br><br>Let me know what the group thinks!<br><br>See you in class,<br>Nina</p>
<p class="why"><b>Why it works:</b> contractions and <i>How about…?</i> sound natural with a friend. The email offers two times, so Leo can choose without writing back twice.</p>
<p><a class="btn" href="${EMAIL_NOW}">Write your own email now: 7 minutes, no signup</a></p>
<p>Already have a text? Paste it into the <a href="/toefl-2026/email-checker">email checker</a>.</p>`,
    tips: [
      'Cover all three points, each in its own short paragraph. A missing or one-word point is the fastest way to lose a full band.',
      'Develop each point with one concrete detail: a date, a reason, an example. “I can help” is weaker than “I can make posters”.',
      'Match the register to the reader: a professor needs “Dear Professor Kim” and indirect requests (<i>Would it be possible…</i>); a friend does not.',
      'Do not copy sentences from the prompt; rephrase them. Copied language is explicitly marked down.',
      'Leave one minute to reread for agreement, articles and missing <i>be</i>: these are the errors raters notice first.',
    ],
  },
  {
    slug: 'academic-discussion', id: 'writing_discussion', section: 'writing', name: 'Academic Discussion',
    title: 'TOEFL Academic Discussion 2026: Sample Answer & Practice | 6climb',
    ask: [['How many words should an Academic Discussion post have?', `ETS says an effective response has at least 100 words. You have 10 minutes to write it.`]],
    desc: 'TOEFL 2026 Writing for an Academic Discussion: 10 minutes, 100+ words, scored 0–5. The scoring criteria explained, a model answer and a simple structure.',
    intro: 'Writing for an Academic Discussion shows you an online class discussion: a professor asks a question and two students reply. You write your own post in 10 minutes, giving your opinion and supporting it. ETS recommends at least 100 words.',
    format: [['Items', '1 post'], ['Time', '10 minutes'], ['Length', '100+ words recommended'], ['Scoring', '0–5 by the ETS rubric']],
    scoring: `<p>The ETS guide scores three things: <b>relevance and elaboration</b> (a clear contribution to the discussion, supported by explanations, examples or details), <b>variety of sentences and precise vocabulary</b>, and <b>accuracy</b>.</p>
${rubric([['5', 'Relevant, very clear contribution; well-developed explanations and examples; varied sentences, precise words; almost no errors'], ['4', 'Relevant and easy to follow; adequate development; few errors'], ['3', 'Mostly relevant; part of the explanation or example is missing or unclear; noticeable errors'], ['2', 'An attempt, but ideas are poorly developed or only partly relevant; limited range; many errors'], ['1', 'Words and phrases without connected ideas; mostly copied from the prompt'], ['0', 'Blank, off-topic or copied']])}<p class="small">Paraphrased from the <a href="${ETS.writing}">ETS Writing Scoring Guide (PDF)</a>.</p>`,
    example: `<p class="passage"><b>Professor:</b> Some cities have made public transport free for everyone. Is this a good use of public money? Why or why not?<br><b>Kenji:</b> Yes. If buses are free, more people will leave their cars at home, and traffic and pollution will go down.<br><b>Amara:</b> I disagree. The money would be better spent on more frequent buses, because people care more about reliability than price.</p>
<p class="passage model">I mostly agree with Amara, but for a different reason. Free transport sounds attractive, but the people who benefit most are often those who could already afford a ticket. In my city, students and pensioners already travel at a discount, so making buses free would mainly help commuters with good salaries. A better use of the same money would be targeted support: cheaper monthly passes for low-income families and new routes to the suburbs, where there is no bus at all. Kenji is right that fewer cars would reduce pollution, but drivers switch to buses when the service is fast and convenient, not just when it is cheap. So I think the city should invest in quality first.</p>
<p class="why">Why this works: a clear position in the first sentence, a new argument the other students did not make (who actually benefits), a concrete example from the writer’s city, and a short reply to the other student. About 130 words.</p>`,
    tips: [
      'State your position in the first sentence. Raters should not have to search for it.',
      'Add something new. Repeating Kenji’s or Amara’s point in other words is the most common reason for a 3.',
      'Support one main reason with a specific example (your city, your school, a statistic you know is real) rather than listing three thin reasons.',
      'Mention one of the students briefly (<i>Kenji is right that…, but…</i>) to show you are taking part in the discussion.',
      'Aim for 110–150 words. Longer is not better if accuracy drops.',
    ],
  },
  // ── Speaking ────────────────────────────────────────────────────────
  {
    slug: 'listen-and-repeat', id: 'speaking_repeat', section: 'speaking', name: 'Listen and Repeat',
    ask: [['What is the rubric for Listen and Repeat?', `Each of the 7 sentences is scored from 0 to 5. ETS looks at how accurately and how clearly you repeat the sentence.`]],
    title: 'TOEFL 2026 Listen and Repeat Practice: Free Audio, Scoring & Tips | 6climb',
    desc: 'TOEFL 2026 Listen and Repeat: hear 7 sentences and repeat each one exactly, no preparation time. How it is scored 0–5, examples and tips to remember long sentences.',
    intro: 'Listen and Repeat is the first Speaking task. You are in one setting, for example a campus library, and hear seven sentences, one at a time, that get gradually longer. After each one you repeat it as exactly as you can. There is no preparation time.',
    format: [['Items', '7 sentences, one setting'], ['Preparation', 'None'], ['Answer time', 'About 8–12 seconds, longer for longer sentences'], ['Scoring', '0–5 per sentence']],
    scoring: `<p>There is one criterion: how accurately and intelligibly you repeat the sentence.</p>
${rubric([['5', 'Exact repetition, fully intelligible'], ['4', 'Meaning kept with small differences: one or two function words, a close synonym for one content word, a tense or plural ending, two words swapped'], ['3', 'Most of the sentence and most content words are there, but the meaning changes; some parts hard to understand'], ['2', 'A large part is missing; a fragment rather than a sentence'], ['1', 'A few words, or mostly unintelligible'], ['0', 'No response, not English, or “I don’t know”']])}<p class="small">Paraphrased from the <a href="${ETS.speaking}">ETS Speaking Scoring Guide (PDF)</a>.</p>`,
    example: `<p class="passage"><b>Setting: the campus library</b><br>1. “The library opens at eight.”<br>4. “You can borrow up to ten books at a time.”<br>7. “If you need help finding a journal article, ask at the information desk on the second floor.”</p>
<p class="why">On sentence 7, saying “If you need help finding an article, ask at the information desk on the second floor” keeps the meaning with one small change and would likely score 4. Saying “Ask at the desk on the second floor” loses half the sentence and would score 2 at most.</p>`,
    tips: [
      'Listen for meaning, not for individual words. A sentence you understand is far easier to repeat than a string of sounds.',
      'Start speaking right away. Waiting makes the end of the sentence fade from memory.',
      'Keep the structure even if you lose a word: a complete sentence with one synonym scores higher than a perfect first half.',
      'Do not drop small words and endings: <i>the, to, -s, -ed</i>. Changing them still costs points.',
      'Practise by shadowing: play a sentence, pause, repeat, compare. Ten minutes a day helps more than a long session once a week.',
    ],
  },
  {
    slug: 'take-an-interview', id: 'speaking_interview', section: 'speaking', name: 'Take an Interview',
    ask: [['How long do you have to answer in Take an Interview?', `You have 45 seconds for each of the 4 questions, and no preparation time.`]],
    title: 'TOEFL 2026 Take an Interview: Practice Questions, Sample Answer & Tips | 6climb',
    desc: 'TOEFL 2026 Take an Interview: 4 questions on one topic, 45 seconds each, no preparation. The four scoring criteria, a sample answer structure and tips.',
    intro: 'In Take an Interview an interviewer asks you four questions on one topic. The questions move from personal (“How do you usually study?”) to more abstract (“Should schools ban phones?”). You answer each one for 45 seconds with no preparation time.',
    format: [['Items', '4 questions on one topic'], ['Preparation', 'None'], ['Answer time', '45 seconds each'], ['Scoring', '0–5 per answer']],
    scoring: `<p>Answers are scored on four things: <b>topic development</b> (on topic, developed, ideas connected), <b>fluency</b> (natural pace; frequent or long pauses and fillers lower the score), <b>intelligibility</b> (pronunciation, rhythm and intonation carry the meaning) and <b>language use</b> (range and accuracy of grammar and vocabulary).</p>
${rubric([['5', 'Fully answers, clear and fluent; well developed; natural pace; easy to understand; accurate grammar and vocabulary'], ['4', 'Answers clearly enough; developed but may lack connections; small pauses; some words need effort to understand'], ['3', 'Answers in a limited way; choppy pace, many “uh/um”; sometimes hard to understand; limited vocabulary'], ['2', 'Weak link to the question, little development or repeats the question; often hard to understand'], ['1', 'Only loosely related; isolated words; mostly unintelligible'], ['0', 'No response, not English, or “I don’t know”']])}<p class="small">Paraphrased from the <a href="${ETS.speaking}">ETS Speaking Scoring Guide (PDF)</a>.</p>`,
    example: `<p class="passage"><b>Topic: technology and studying</b><br>1. How do you usually use your phone when you study?<br>2. Do you prefer reading on paper or on a screen? Why?<br>3. What is one way technology has changed how students learn?<br>4. Some people think schools should ban phones completely. Do you agree?</p>
<p class="passage model"><b>A 45-second answer to question 4:</b> “I don’t agree with a complete ban. Phones can be a distraction, that’s true, but they’re also a tool. For example, in my English class we use a dictionary app and record our speaking practice on our phones. I think a better rule is that phones stay in bags during lessons unless the teacher asks for them. That way students learn to control their phone use instead of just losing access to it, which is more useful for university, where nobody will take your phone away.”</p>`,
    tips: [
      'Use a simple frame: answer in one sentence, give one reason, add one specific example, close with one sentence. It fills 45 seconds naturally.',
      'Answer the question asked. On the abstract questions, a clear opinion beats a balanced but vague answer.',
      'Replace “uh/um” with short linking phrases: <i>For example…, The main reason is…, That’s why…</i>',
      'If you finish early, add a second detail rather than stopping: silence at the end costs fluency.',
      'Record yourself and listen once. Most people find their two or three repeated grammar errors in the first recording.',
    ],
  },
];

// Score scale (docs/RESEARCH.md §4, from the ETS score scale update).
const BANDS = [
  ['6', 'C2', '29–30', '28–30', '28–30', '29–30', '114+'],
  ['5.5', 'C1', '27–28', '26–27', '27', '27–28', '107+'],
  ['5', 'C1', '24–26', '22–25', '25–26', '24–26', '95+'],
  ['4.5', 'B2', '22–23', '20–21', '23–24', '21–23', '86+'],
  ['4', 'B2', '18–21', '17–19', '20–22', '17–20', '72+'],
  ['3.5', 'B1', '12–17', '13–16', '18–19', '15–16', '58+'],
  ['3', 'B1', '6–11', '9–12', '16–17', '13–14', '44+'],
  ['2.5', 'A2', '4–5', '6–8', '13–15', '11–12', '34+'],
  ['2', 'A2', '3', '4–5', '10–12', '7–10', '24+'],
  ['1.5', 'A1', '2', '2–3', '5–9', '3–6', '12+'],
  ['1', 'A1', '0–1', '0–1', '0–4', '0–2', '0+'],
];

// ── template ──────────────────────────────────────────────────────────
const CSS = `:root{--bg:#f5f7fb;--card:#fff;--ink:#031f42;--text:#3a4a63;--muted:#556377;--line:#e3e8f1;--blue:#1f5fb0;--soft:#dbe7f8;--mint:#00e2c5;--mint-ink:#00695a;--ok:#e3f8f2}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:400 1.0625rem/1.65 Manrope,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--blue);text-underline-offset:.2em}h1,h2,h3{color:var(--ink);line-height:1.2;text-wrap:balance}h1{font-size:clamp(1.9rem,1.3rem + 2.4vw,2.8rem);letter-spacing:-.03em;margin:.3rem 0 1rem}h2{font-size:1.45rem;letter-spacing:-.02em;margin:2.4rem 0 .8rem}
html{scroll-padding-top:84px}.top{position:sticky;top:0;z-index:5;padding:10px 0;pointer-events:none}.row{width:min(828px,100% - 32px);margin:0 auto;padding:5px;padding-inline-start:20px;display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid var(--line);border-radius:32px;background:var(--card);pointer-events:auto;box-shadow:0 14px 34px -18px rgba(0,0,0,.35)}.logo,.row nav{display:flex;align-items:center;min-height:48px}.logo{gap:8px;font-weight:800;color:var(--ink);text-decoration:none;font-size:1.15rem;letter-spacing:-.03em}.row nav{font-size:.95rem;font-weight:600}.row nav a{color:var(--text);text-decoration:none;line-height:40px;padding:0 1rem;border-radius:20px}.row nav a:hover,.row nav .btn{color:var(--ink)}.row nav .btn{line-height:48px;border-radius:24px;padding:0 1.3rem}
.btn{display:inline-block;background:var(--mint);color:var(--ink);font-weight:800;text-decoration:none;padding:.7rem 1.2rem;border-radius:12px}.btn:hover{filter:brightness(.95)}
main{max-width:860px;margin:0 auto;padding:24px 16px 64px}.crumbs{font-size:.88rem;color:var(--muted)}.crumbs a{color:var(--muted)}.lead{font-size:1.15rem;color:var(--ink)}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:.95rem;margin:.6rem 0}th,td{text-align:start;padding:.55rem .8rem;border-bottom:1px solid var(--line);vertical-align:top}th{background:var(--soft);color:var(--ink)}.wide{overflow-x:auto}
.passage{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:1rem 1.2rem;margin:.8rem 0}.passage u{text-decoration:none;letter-spacing:.1em;color:var(--blue)}.model{background:var(--ok);border-color:#bfeee2}
.q{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:1rem 1.2rem;margin:.8rem 0}.q ol{margin:.4rem 0}.q li.ok{font-weight:700;color:var(--mint-ink)}.why{color:var(--text);font-size:.97rem;margin:.5rem 0 0}
.tile{display:inline-block;border:1px solid var(--line);background:var(--soft);border-radius:8px;padding:.05rem .5rem;margin:.1rem;font-weight:600;color:var(--ink)}
.cta{background:var(--ink);color:#fff;border-radius:16px;padding:1.4rem 1.5rem;margin:2.4rem 0;display:flex;flex-wrap:wrap;align-items:center;gap:16px;justify-content:space-between}.cta p{margin:0;max-width:34rem}.cta b{color:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;padding:0;list-style:none}.grid a{display:block;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:.8rem 1rem;text-decoration:none;color:var(--ink);font-weight:700}.grid a span{display:block;font-weight:400;color:var(--muted);font-size:.88rem}
.small{font-size:.88rem;color:var(--muted)}.calc{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1.2rem}.calc label{display:inline-flex;flex-direction:column;margin:0 12px 12px 0;font-weight:700;color:var(--ink);font-size:.92rem}.calc select,.calc input{font:inherit;padding:.4rem .6rem;border:1px solid var(--line);border-radius:8px;margin-top:4px}.out{font-size:1.2rem;color:var(--ink);margin-top:.4rem}
footer{max-width:860px;margin:0 auto;padding:0 16px 32px;display:grid;gap:12px;font-size:.92rem}footer>div{border-radius:26px;padding:1.5rem 1.6rem}.contact{background:var(--mint);color:var(--ink);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem 2rem}.contact p{margin:0;font-weight:700}.contact p a{display:block;color:inherit;font-size:1.35rem;font-weight:800;letter-spacing:-.03em}.contact div{display:flex;flex-wrap:wrap;gap:.45rem}.contact div a{background:var(--ink);color:#fff;text-decoration:none;font-weight:700;font-size:.88rem;line-height:40px;padding:0 1rem;border-radius:20px}.guides{background:var(--card);display:grid;grid-template-columns:repeat(auto-fit,minmax(8.3rem,1fr));gap:1.2rem 1rem}.guides b{color:var(--ink)}.guides a{display:block;color:var(--text);text-decoration:none;padding:.22rem 0;line-height:1.35}.guides a:hover{color:var(--blue);text-decoration:underline}.legal{margin:0;padding:.4rem 1.6rem 0;font-size:.82rem;color:var(--muted)}.legal a{color:var(--muted)}
[dir=rtl] :is(h1,h2){letter-spacing:0}
@media (max-width:640px){.row nav a.hide{display:none}.cta{padding:1.2rem}}`;

const LOGO = '<svg viewBox="12.65 1.70 248.05 108.85" width="91" height="40" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M56 2.1L59.7 2.7L63.4 4L66.6 5.8L69.8 8.2L72.4 10.9L74.8 14.5L76.3 17.8L77.3 21.2L77.4 21.9L77.1 22.5L76.5 22.9L61.1 27.2L60.5 27L60.1 26.5L59.3 24L58.6 22.6L57.7 21.5L56.8 20.9L55.5 20.3L54.2 20L49.5 20.1L47.8 20.5L46.2 21L44.9 21.7L43.8 22.5L41.7 24.6L40.1 27.2L39.5 29L31.6 58.3L31 61.3L31 64.2L31.5 67.2L32.6 70.2L34 72.8L35.5 74.5L37.7 76.6L39.5 77.8L42.2 78.9L44.5 79.7L45 80.1L45.2 84.5L45.7 86.8L46.3 89.2L47.7 92.7L48.7 94.3L50.3 96.7L50.5 97.2L50.2 97.8L49.6 98L44 97.8L40.2 97.2L36.6 96.2L31.6 94L29 92.5L25.5 89.9L22.7 87.3L20.3 84.6L18 81.2L16.7 78.9L15.3 75.8L14.2 72.4L13.5 69.4L13 65.4L12.9 61.5L13.2 58.5L14.2 53.5L22.6 22.4L23.9 19.4L24.8 17.5L26.2 15.2L27.8 13.1L30.7 9.9L33.6 7.6L36.3 5.8L40.2 4.1L44.4 2.7L48 2.1L50.5 2zM257.7 48.5L260.4 87.6L260.3 89.7L260 91.2L259.4 92.9L258.3 94.8L257 96.4L256.1 97.2L254.3 98.5L252.4 99.4L250.6 99.9L104.2 110.2L98.9 110.2L94.6 109.8L90.7 109L62.5 101.3L60 100.3L56.5 98L55 96.8L52.9 94.5L51.4 92.3L49.7 88.7L48.9 86L48.5 82.7L48.6 79.1L49.3 75.6L50.2 73L51.1 71.3L53.2 68.2L55.8 65.5L57.6 64.2L59.3 63.1L60.6 62.7L61.6 62.7L62.5 63L63.4 63.9L63.8 65.2L63.8 66.5L63.5 67.2L62 69.1L61.2 71.3L59.5 73.2L58.3 74.9L57.1 77.4L56.6 79.6L56.5 82.4L56.7 83.7L57.1 85.5L58.3 88.1L59.9 90.3L62.1 92.2L64.5 93.5L66.8 94.2L68.5 94.5L70.4 94.5L72.7 94.1L75.2 93.2L77.6 91.7L79.1 90.3L80.1 89L82.9 84.6L84.1 81.8L85.1 79L86 75L86.4 71.8L86.2 70.1L85.8 69L84.5 67.2L84.1 66.3L84.1 65.3L84.6 63.3L84.6 61.2L84.2 58.3L83.3 55.2L83.3 54.2L83.4 53.6L83.9 52.9L84.6 52.3L87.1 51.2L91.2 49.8L95.4 48.8L99.9 48.3L244.8 38.1L247.1 38.2L249.2 38.6L251.6 39.6L253.4 40.9L255.1 42.5L256.1 44L257 46zM214.1 46.7L217.1 90.1L217.6 90.2L227.3 89.4L227.4 89.2L227 84.4L227.2 84.1L227.4 84.2L228.7 86.1L230.2 87.5L231.8 88.4L234.1 89.2L236.2 89.3L238.6 89.1L240.4 88.6L241.9 87.9L243.1 87.1L245.2 85.2L247 82.6L248.3 79.2L248.8 75.8L248.8 71.7L248.3 67.6L247.6 65.2L247 63.5L245.3 60.7L243.4 58.6L242 57.6L240.8 56.9L237.9 55.9L236.4 55.7L234.6 55.7L232.8 56L231.4 56.4L229.2 57.6L227.4 59.5L226.6 60.8L225.9 62.2L225.7 62.4L224.4 46zM153.6 48L151.6 48.5L150.5 49.1L149.6 49.9L149 50.8L148.6 51.6L148.4 52.5L148.4 53.5L148.9 55.2L149.4 56L150.2 56.8L152 57.8L154 58L155.9 57.6L156.9 57.1L157.7 56.3L158.4 55.5L158.9 54.5L159.1 52.8L158.7 50.9L157.6 49.5L156.9 48.9L155.7 48.3zM145.1 51.5L135.1 52.2L134.9 52.3L137.9 95.3L138.1 95.7L148.2 95L148.4 94.8L145.4 51.9zM210.5 62.2L209.5 61L208.6 60.1L207.3 59.3L206.1 58.8L203.4 58.1L200.5 58.1L198 58.7L196.6 59.3L195.1 60.3L193.3 62L192.4 63.5L191.9 65.1L191.6 65.2L190.8 63.5L189.8 62.2L188.7 61.2L187.7 60.5L186.1 59.8L183.7 59.4L181.4 59.5L178.6 60.2L176.5 61.5L174.9 63.2L173.9 64.9L173.4 66.3L173.1 66.5L173 66.3L172.5 60.5L162.8 61.2L165.1 93.7L166.1 93.8L175.4 93L174 73.4L174.1 72.3L174.5 70.8L175.5 69.4L176.9 68.5L178.3 68.2L179.6 68.2L181.2 68.9L182.2 69.9L182.9 71.3L183.2 73.2L184.5 92.4L194.4 91.7L193.1 71L193.6 69.3L194.6 67.9L195.8 67.2L197.5 66.8L199.1 67L200.4 67.7L201.4 68.8L202 70.2L202.3 72.1L203.6 91.1L213.9 90.4L212.4 67.9L211.8 64.8zM159.5 61.4L149.6 62.1L149.2 62.2L151.4 94.1L151.6 94.8L161.8 94.1L161.9 93.9L159.7 62.2zM123.8 64.5L120.6 63.9L117.3 63.9L113.7 64.5L110.8 65.5L108.6 66.8L107.1 67.9L106 69L104.4 71.2L103.1 74L102.2 77.6L102.1 81.2L102.4 84.2L103.3 87.6L104.6 90.5L106.5 93L108.9 95L111.8 96.6L114.1 97.2L117.3 97.7L120.9 97.5L123 97.2L125.1 96.6L127.7 95.4L129.9 93.7L131 92.6L131.9 91.2L133.1 88.8L133.8 86.1L134 83.3L133.9 83.2L124.4 83.8L123.8 86.3L123.4 87.2L122.8 88.1L121.2 89.2L120.3 89.5L119.1 89.7L117.1 89.4L115.8 88.7L114.6 87.4L113.5 85.3L112.9 83.2L112.7 81.1L112.6 79.2L112.9 76.8L113.4 75.2L114.1 74.1L114.8 73.2L116.2 72.3L117.6 71.9L118.9 71.8L120.2 72.1L120.9 72.4L121.8 73L122.7 74L123.9 76.8L133.1 76.2L133.4 76L133 73.3L132.3 71.6L131.4 69.9L130.5 68.7L129.4 67.6L127.4 66L125.4 65zM231.5 64.1L233 64.1L234.1 64.5L235.3 65.2L236.1 66.2L237.1 67.7L237.6 69.1L238 70.9L238.2 73.1L238.1 74.9L237.9 76.3L237.6 77.6L236.8 79.2L235.9 80.2L235 80.8L233.7 81.3L232.4 81.5L231.1 81.3L229.9 80.9L228.9 80.2L228 79.2L227.2 77.8L226.6 76.2L226.3 74.6L226.1 72.4L226.1 70.6L226.4 68.9L226.9 67.6L227.5 66.3L228.4 65.3L229.1 64.8L230.2 64.3zM82.2 71.9L82.7 72.8L82.7 74.1L82.3 76.6L81.1 80.3L79.8 83.1L78.8 84.8L77 87.4L75.6 88.9L73.9 90L72.3 90.7L70.3 91.1L68.7 91.1L66.8 90.7L65 90L63.5 89L62 87.5L61 86L60.3 84.2L59.9 82.3L60 79.8L60.6 78.4L62.3 76.8L63.6 75.1L64.2 73.9L64.8 71.9L65.5 71.2L66.4 70.7L67.4 70.6L71.1 72.2L73.4 72.6L75.3 72.6L76.4 72.4L79.9 71.1L81.1 71.1z"/><path fill="#00c9ae" fill-rule="evenodd" d="M40.5 38.7L40.8 38.3L41.3 38.2L46.3 37.5L51.8 37.4L56.6 37.8L60 38.5L63.7 39.6L67.1 41.1L70.4 43.1L73.5 45.7L76.1 48.6L77.7 51L79.4 54.7L80.5 57.6L81.2 61.2L81.2 62.8L81 64L80.6 65.1L79.9 66.2L79.1 67.2L77.9 68.1L77 68.6L75.4 69.1L74 69.2L72.6 69.1L71.5 68.8L70.2 68.2L68.8 67.1L67.5 65.3L67 63.9L66.2 60.8L65.7 59.4L64.6 57.6L63.8 56.6L62.4 55.3L61 54.4L57.8 53L55.7 52.4L53.2 52L49 51.9L43.8 52.5L38 54L37.1 53.8L36.7 53.3L36.7 52.6z"/></svg>';

const TEST = { en: '/toefl-2026/practice-test', ru: '/ru/toefl-2026/practice-test', ar: '/ar/toefl-2026/practice-test', tr: '/tr/toefl-2026/practice-test' };
const SCALE = { en: '/toefl-2026/score-scale', ru: '/ru/toefl-2026/score-scale' };
const taskLinks = (lang) => ['reading', 'listening', 'writing', 'speaking'].map((s) => `<div><b>${s[0].toUpperCase()}${s.slice(1)}</b>${TASKS.filter((t) => t.section === s).map((t) => `<a href="${lang === 'ru' ? '/ru' : ''}/toefl-2026/${t.slug}">${t.name}</a>`).join('')}</div>`).join('\n');

const ORG = { '@type': 'Organization', '@id': `${SITE}/#org`, name: '6climb', url: `${SITE}/`, sameAs: ['https://www.tiktok.com/@6climb', 'https://www.instagram.com/6climb.toefl/', 'https://www.youtube.com/@6climb', 'https://t.me/sixclimb'] };

const RU_LINK = '<a href="/ru" hreflang="ru" lang="ru">На русском</a>';
const EN_LINK = '<a href="/" hreflang="en" lang="en">In English</a>';
const MORE = `<a href="${TEST.ar}" hreflang="ar" lang="ar">العربية</a><a href="${TEST.tr}" hreflang="tr" lang="tr">Türkçe</a>`;
const UI = {
  en: { updated: 'Updated', checked: 'Facts checked against official ETS pages (sources at the end)', faq: 'Frequently asked questions', sources: 'Sources', nav: '<a class="hide" href="/toefl-2026">TOEFL 2026 format</a><a class="hide" href="/toefl-2026/score-scale">Score scale</a><a class="btn" href="/app">Practice free</a>', home: '/', format: 'Test format', scale: 'Score scale', test: 'Free practice test', ask: 'Question, mistake or idea?', form: 'Feedback form', other: RU_LINK + MORE, privacy: 'Privacy', legal: '6climb is an independent practice tool, not affiliated with or endorsed by ETS. TOEFL and TOEFL iBT are registered trademarks of ETS. Last updated' },
  ru: { updated: 'Обновлено', checked: 'факты сверены с документами ETS, ссылки в конце', faq: 'Частые вопросы', sources: 'Источники', nav: '<a class="hide" href="/ru/toefl-2026">Формат TOEFL 2026</a><a class="hide" href="/ru/toefl-2026/score-scale">Баллы</a><a class="btn" href="/app">Начать бесплатно</a>', home: '/ru', format: 'Формат теста', scale: 'Калькулятор баллов', test: 'Пробный тест', ask: 'Вопрос, ошибка или идея?', form: 'Форма на сайте', other: EN_LINK + MORE, privacy: 'Privacy', legal: '6climb — независимый тренажёр, не связан с ETS и не одобрен ETS. TOEFL и TOEFL iBT — зарегистрированные товарные знаки ETS. Обновлено' },
  ar: { updated: 'آخر تحديث:', checked: 'راجعنا المعلومات على وثائق ETS الرسمية (الروابط في نهاية الصفحة)', faq: 'أسئلة شائعة', sources: 'المصادر', nav: '<a class="btn" href="/app?from=ar-practice-test">ابدأ مجانًا</a>', home: '/', format: 'نظام الاختبار (بالإنجليزية)', scale: 'حاسبة الدرجات (بالإنجليزية)', test: 'اختبار تجريبي', ask: 'هل لديك سؤال أو اقتراح، أو وجدت خطأ؟', form: 'نموذج التواصل', other: EN_LINK + RU_LINK + MORE, privacy: 'الخصوصية', legal: '6climb أداة تدريب مستقلة، غير تابعة لـ ETS ولا معتمدة منها. TOEFL وTOEFL iBT علامتان تجاريتان مسجلتان لـ ETS. آخر تحديث:' },
  tr: { updated: 'Son güncelleme:', checked: 'bilgiler resmî ETS belgeleriyle karşılaştırıldı, bağlantılar sayfanın sonunda', faq: 'Sık sorulan sorular', sources: 'Kaynaklar', nav: '<a class="btn" href="/app?from=tr-practice-test">Ücretsiz başla</a>', home: '/', format: 'Sınav formatı (İngilizce)', scale: 'Puan hesaplayıcı (İngilizce)', test: 'Deneme sınavı', ask: 'Sorun, önerin ya da bulduğun bir hata mı var?', form: 'İletişim formu', other: EN_LINK + RU_LINK + MORE, privacy: 'Gizlilik', legal: '6climb bağımsız bir çalışma aracıdır; ETS ile bağlantılı değildir ve ETS tarafından onaylanmamıştır. TOEFL ve TOEFL iBT, ETS’nin tescilli ticari markalarıdır. Son güncelleme:' },
};

// alt: { en, ru } paths of the same guide in both languages.
function page({ path, title, desc, crumbs, body, slug, faq = [], sources = [ETS.content, ETS.scores], lang = 'en', published = PUBLISHED, updated = UPDATED, alt, checked }) {
  const ui = checked ? { ...UI[lang], checked } : UI[lang];
  const url = SITE + path;
  const graph = [
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) },
    { '@type': 'Article', headline: title.replace(/ \| 6climb$/, ''), description: desc, url, mainEntityOfPage: url, inLanguage: lang, datePublished: `${published}T12:00:00+05:00`, dateModified: `${updated}T12:00:00+05:00`, image: `${SITE}/assets/landing/${lang === 'ru' ? 'og-share-ru' : 'og-share'}.png`, author: ORG, publisher: ORG, about: { '@type': 'Thing', name: path.startsWith('/toefl-itp') ? 'TOEFL ITP' : 'TOEFL iBT' }, citation: sources },
  ];
  if (faq.length) graph.push({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: text(a) } })) });
  const ld = { '@context': 'https://schema.org', '@graph': graph };
  const faqHtml = faq.length ? `<h2>${ui.faq}</h2>\n${faq.map(([q, a]) => `<h3>${q}</h3>\n<p>${a}</p>`).join('\n')}` : '';
  const srcHtml = sources.map((u) => `<a href="${u}">${u.replace('https://www.ets.org', 'ets.org').replace(/\.html$/, '')}</a>`).map(bdi(lang)).join(' · ');
  return `<!doctype html>
<html lang="${lang}"${lang === 'ar' ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">${alt ? `
${Object.entries(alt).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${p}">`).join('\n')}` : ''}
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/assets/landing/${lang === 'ru' ? 'og-share-ru' : 'og-share'}.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="top"><div class="row"><a class="logo" href="${ui.home}" aria-label="6climb">${LOGO}</a><nav>${ui.nav}</nav></div></header>
<main>
<p class="crumbs">${crumbs.map(([n, p], i) => (i < crumbs.length - 1 ? `<a href="${p}">${n}</a>` : n)).join(' › ')}</p>
${body.replace('</h1>', `</h1>
<p class="small">${ui.updated} <time datetime="${updated}">${day(updated, lang)}</time> · ${ui.checked}</p>`)}
${faqHtml}
<p class="small"><b>${ui.sources}:</b> ${srcHtml}</p>
</main>
<footer>
<div class="contact"><p>${ui.ask} <a href="mailto:hello@6climb.com">hello@6climb.com</a></p>
<div><a href="/app#/feedback">${ui.form}</a><a href="https://t.me/sixclimb">Telegram</a><a href="https://www.instagram.com/6climb.toefl/">Instagram</a><a href="https://www.tiktok.com/@6climb">TikTok</a><a href="https://www.youtube.com/@6climb">YouTube</a></div></div>
<div class="guides"><div><b>TOEFL 2026</b><a href="${lang === 'ru' ? '/ru' : ''}/toefl-2026">${ui.format}</a><a href="${TEST[lang]}">${ui.test}</a>${lang === 'en' ? `<a href="/toefl-itp/practice-test">TOEFL ITP practice test</a>` : lang === 'ru' ? `<a href="/ru/toefl-itp/practice-test">Пробный TOEFL ITP</a>` : ''}<a href="${SCALE[lang] || SCALE.en}">${ui.scale}</a>${ui.other}</div>
${taskLinks(lang)}</div>
<p class="legal">${ui.legal} ${day(updated, lang)}. <a href="/privacy">${ui.privacy}</a></p>
</footer>
<script type="module">import { track } from '/src/core/track.js'; track('$pageview', { route: 'guide:${slug}' });</script>
</body>
</html>
`;
}

const cta = (t) => `<div class="cta"><p><b>Practise ${t ? t.name : 'every task'} now, free.</b> ${t ? `Free ${t.name} sets in the real test format` : 'Free sets of all 12 task types and a full adaptive mock test'}${t && t.section === 'writing' && t.id !== 'writing_sentence' ? ', with AI feedback by the ETS criteria (3 free checks a week)' : ''}${t && t.section === 'speaking' ? ', recorded in your browser' : ''}. No signup.</p><a class="btn" href="/app${t ? `#/practice/${t.id}${nextSet(t.id) && `?set=${nextSet(t.id)}`}` : ''}">Start practising</a></div>`;

mkdirSync('toefl-2026', { recursive: true });
const HUB = ['TOEFL 2026', '/toefl-2026'];
const SECTION_TEST = { reading: '/toefl-2026/reading-practice-test', listening: '/toefl-2026/listening-practice-test', writing: '/toefl-2026/writing-practice-test', speaking: '/toefl-2026/speaking-practice' };
const out = [];

for (const t of TASKS) {
  const sec = SECTIONS[t.section];
  const siblings = TASKS.filter((x) => x !== t);
  const body = `<h1>TOEFL 2026 ${t.name}: practice, example and tips</h1>
<p class="lead">${t.intro}</p>
<p><a class="btn" href="/app?from=${t.slug}#/practice/${t.id}${nextSet(t.id) && `?set=${nextSet(t.id)}`}">Start free ${t.name} practice</a></p>
<p class="small"><a href="/ru/toefl-2026/${t.slug}" hreflang="ru" lang="ru">Этот гайд на русском</a></p>
<h2>Format</h2>
<table><tbody><tr><th>Section</th><td>${sec.name} (${sec.meta})</td></tr>${t.format.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>
<h2>How ${t.name} is scored</h2>
${t.scoring}
<h2>Example</h2>
<p class="small">An original practice item in the style of the real task, not an ETS question.</p>
${t.example}${t.more ? `\n${t.more}` : ''}
${practice(t)}
<h2>Tips</h2>
<ul>${t.tips.map((x) => `<li>${x}</li>`).join('')}</ul>
${cta(t)}
<h2>Other TOEFL 2026 tasks</h2>
<ul class="grid">${siblings.filter((x) => x.section === t.section).concat(siblings.filter((x) => x.section !== t.section)).slice(0, 6).map((x) => `<li><a href="/toefl-2026/${x.slug}">${x.name}<span>${SECTIONS[x.section].name}</span></a></li>`).join('')}${SECTION_TEST[t.section] ? `<li><a href="${SECTION_TEST[t.section]}">${SECTIONS[t.section].name} ${t.section === 'speaking' ? 'practice' : 'practice test'}<span>The whole section, free</span></a></li>` : ''}<li><a href="/toefl-2026/score-scale">Score scale 1–6<span>Bands, CEFR, old 0–120</span></a></li><li><a href="/toefl-2026/practice-test">Free practice test<span>Full, adaptive, scored 1–6</span></a></li></ul>`;
  const path = `/toefl-2026/${t.slug}`;
  // Short question-and-answer pairs that AI assistants and search can quote whole. Only facts already on the page.
  const faq = [
    [`What is ${t.name} on the TOEFL iBT 2026?`, t.intro],
    [`What is the format of ${t.name}?`, `${t.name} is part of the ${sec.name} section (${sec.meta}). ${t.format.map(([k, v]) => `${k}: ${v}`).join('. ')}.`],
    ...(t.ask || []),
    [`How is ${t.name} scored?`, (t.scoring.match(/<p>(.*?)<\/p>/s) || [, t.scoring])[1].replace(/\s*In short:\s*$/, '').replace(/:\s*$/, '.')],
    [`Where can I practice ${t.name} for free?`, `${practice(t) ? 'On this page, with answers, and in the' : 'In the'} 6climb app: 2 free ${t.name} sets, no signup. <a href="/app#/practice/${t.id}">Start practising</a>. ETS also has free practice tests on its site.`],
  ];
  writeFileSync(`toefl-2026/${t.slug}.html`, page({ path, slug: t.slug, updated: practice(t) ? PRACTICE_SETS : RETITLED, title: t.title || `Free TOEFL ${t.name} Practice 2026: Example & Tips | 6climb`, desc: /practice/.test(t.desc) ? t.desc : t.desc.replace(/^TOEFL 2026 [^:]+:/, `Free TOEFL ${t.name} practice, no signup:`), crumbs: [['6climb', '/'], HUB, [t.name, path]], body, faq, alt: { en: path, ru: `/ru${path}` }, sources: [ETS.content, ETS.spec, ...(t.section === 'writing' && t.id !== 'writing_sentence' ? [ETS.writing] : []), ...(t.section === 'speaking' ? [ETS.speaking] : [])] }));
  out.push(path);
}

// Guides that exist in both languages.
const FORMAT = { en: '/toefl-2026', ru: '/ru/toefl-2026' };

// Hub. Every answer here was checked against the ETS pages in ETS (2026-12-06).
const HUB_FAQ = [
  ['What is the new TOEFL pattern in 2026?', 'Four sections and 12 task types, about 90 minutes of timed work. Reading and Listening adapt to your answers. Each section is scored from 1 to 6, and the overall score is the average of the four.'],
  ['When did the new TOEFL iBT format start?', 'On January 21, 2026. Tests taken from that date use the new task types and the 1–6 score scale.'],
  ['How long is the TOEFL iBT in 2026?', 'The four timed sections take about 90 minutes: Reading about 30, Listening about 29, Writing about 23 and Speaking about 8. The ETS test specification puts the total test time at 1 hour 23 minutes to 1 hour 29 minutes, depending on the adaptive modules. ETS says to allow about two hours in total, because directions are not included.'],
  ['What are the 12 task types of the new TOEFL iBT?', 'Reading: Complete the Words, Read in Daily Life, Read an Academic Passage. Listening: Listen and Choose a Response, Listen to a Conversation, Listen to an Announcement, Listen to an Academic Talk. Writing: Build a Sentence, Write an Email, Write for an Academic Discussion. Speaking: Listen and Repeat, Take an Interview.'],
  ['How is the TOEFL iBT scored since 2026?', 'Each of the four sections gets a score from 1 to 6 in half-point steps, aligned to CEFR levels. The overall score is the average of the four, rounded to the nearest half band: an average of 5.25 becomes 5.5. See the <a href="/toefl-2026/score-scale">score scale and calculator</a>.'],
  ['Do score reports still show a 0–120 score?', 'Yes, for a two-year transition period after January 2026 score reports also show a comparable overall score on the old 0–120 scale.'],
  ['What is a passing TOEFL score?', 'There is none. ETS sets no passing or failing score; each university or program sets its own requirement, so check its admissions page.'],
  ['Is the new TOEFL adaptive?', 'Reading and Listening are. ETS describes them as two-stage adaptive tests: everyone starts with the same first module, and how you do there decides whether the second module is the lower or the upper one. Writing and Speaking are linear: everyone on a form gets the same tasks.'],
  ['How long are TOEFL scores valid and when do they arrive?', 'Scores are valid for two years. They appear in your ETS account three days after the test date.'],
];

// Hub
{
  const bySec = Object.entries(SECTIONS).map(([k, s]) => `<h2>${s.name}</h2><p class="small">${s.meta}</p><ul class="grid">${TASKS.filter((t) => t.section === k).map((t) => `<li><a href="/toefl-2026/${t.slug}">${t.name}<span>${t.format[0][1]}</span></a></li>`).join('')}</ul>`).join('\n');
  const body = `<h1>The new TOEFL iBT 2026: format, tasks and scoring</h1>
<p class="lead">Since January 21, 2026 the TOEFL iBT is shorter (about 90 minutes of timed sections; ETS says to allow about two hours in total), Reading and Listening are adaptive, Writing and Speaking have new tasks, and scores are reported on a 1–6 scale. Here is every part of the test, with a guide and free practice for each of the 12 task types.</p>
<p class="small"><a href="/ru/toefl-2026" hreflang="ru" lang="ru">Этот гайд на русском</a> · <a href="/toefl-2026/practice-test">Free full practice test in this format</a> · <a href="/toefl-2026/reading-practice-test">Reading practice test</a> · <a href="/toefl-2026/listening-practice-test">Listening practice test</a> · <a href="/toefl-2026/writing-practice-test">Writing practice test</a> · <a href="/toefl-2026/speaking-practice">Speaking practice</a></p>
<h2>What changed in 2026</h2>
<table><thead><tr><th></th><th>Before 2026</th><th>From January 21, 2026</th></tr></thead><tbody>
<tr><th>Length</th><td>Just under 2 hours</td><td>About 90 minutes of timed sections (allow about 2 hours with directions)</td></tr>
<tr><th>Score</th><td>0–120 (sections 0–30)</td><td>1–6 in steps of 0.5, linked to CEFR</td></tr>
<tr><th>Reading, Listening</th><td>Fixed (linear)</td><td>Adaptive, 2 modules: module 2 is harder or easier depending on module 1</td></tr>
<tr><th>Writing</th><td>Integrated + Academic Discussion</td><td>Build a Sentence, Write an Email, Academic Discussion</td></tr>
<tr><th>Speaking</th><td>4 tasks with preparation time</td><td>Listen and Repeat, Take an Interview, no preparation</td></tr>
</tbody></table>
<h2>Old pattern vs new pattern: what to stop practising</h2>
<div class="wide"><table><thead><tr><th>Section</th><th>Until January 20, 2026</th><th>Since January 21, 2026</th></tr></thead><tbody>
<tr><th>Reading</th><td>20 questions on long passages, 35 minutes</td><td>Complete the Words, Read in Daily Life, Read an Academic Passage</td></tr>
<tr><th>Listening</th><td>28 questions on lectures and discussions, 36 minutes</td><td>Choose a Response, Conversation, Announcement, Academic Talk</td></tr>
<tr><th>Speaking</th><td>4 tasks, some based on a text and a recording, 16 minutes</td><td>Listen and Repeat, Take an Interview, about 8 minutes</td></tr>
<tr><th>Writing</th><td>Integrated Writing and Academic Discussion, 29 minutes</td><td>Build a Sentence, Write an Email, Academic Discussion, about 23 minutes</td></tr>
</tbody></table></div>
<p>If your book has Integrated Writing, it was written for the old pattern. You can still use its Academic Discussion tasks. For everything else, practise the new task types.</p>
<h2>Preparing in India</h2>
<p>The registration fee on the <a href="${ETS.india}">ETS India site</a> is ₹15,729 (checked December 22, 2026). Many programs still list the old score, such as 90 or 100. ETS matches 90 to 4.5 and 100 to 5 on the new scale, but your university decides which number it looks at, so ask before you book. The <a href="/toefl-2026/score-scale">score scale page</a> has the full table and a calculator.</p>
<p><a class="btn" href="${EMAIL_NOW}">Try one task now: write an email in 7 minutes</a></p>
<p>Want feedback on your writing? Use the free <a href="/toefl-2026/email-checker">TOEFL email checker</a>.</p>
<h2>Sections at a glance</h2>
<table><thead><tr><th>Section</th><th>Tasks</th><th>Items</th><th>Time</th></tr></thead><tbody>
<tr><td>Reading</td><td>Complete the Words, Read in Daily Life, Read an Academic Passage</td><td>~50</td><td>~30 min</td></tr>
<tr><td>Listening</td><td>Listen and Choose a Response, Conversation, Announcement, Academic Talk</td><td>~47</td><td>~29 min</td></tr>
<tr><td>Writing</td><td>Build a Sentence, Write an Email, Academic Discussion</td><td>12</td><td>~23 min</td></tr>
<tr><td>Speaking</td><td>Listen and Repeat, Take an Interview</td><td>11</td><td>~8 min</td></tr>
</tbody></table>
<p>The sections always come in this order: Reading, Listening, Writing, Speaking. Your overall score is the average of the four section scores, rounded to the nearest 0.5. See the <a href="/toefl-2026/score-scale">TOEFL 2026 score scale</a> for what each band means and how it compares to the old 0–120 score.</p>
${bySec}
<p class="small">ETS: “As the test adapts, test time and items may vary.” Times above are ETS’s approximate base times and do not include directions.</p>
${cta(null)}`;
  writeFileSync('toefl-2026/index.html', page({ path: '/toefl-2026', slug: 'hub', updated: PRACTICE_SETS, title: 'TOEFL iBT 2026 New Pattern: Format, Timing & Scoring | 6climb', desc: 'The new TOEFL exam pattern since January 21, 2026: 12 task types, about 90 minutes, adaptive Reading and Listening, scores from 1 to 6. Old vs new, with free practice.', crumbs: [['6climb', '/'], HUB], body, faq: HUB_FAQ, alt: FORMAT, sources: [ETS.content, ETS.scores, ETS.scale, ETS.spec, ETS.flyer, ETS.india, ETS.writing, ETS.speaking] }));
  out.unshift('/toefl-2026');
}

// Score scale + calculator
{
  const opts = ['6', '5.5', '5', '4.5', '4', '3.5', '3', '2.5', '2', '1.5', '1'].map((v) => `<option${v === '4' ? ' selected' : ''}>${v}</option>`).join('');
  const body = `<h1>TOEFL 2026 score scale: bands 1–6, CEFR and the old 0–120 score</h1>
<p class="lead">From January 2026 each TOEFL iBT section is scored from 1 to 6 in steps of 0.5, and the overall score is the average of the four sections, rounded to the nearest 0.5. Each band is linked to a CEFR level. For a transition period, score reports also show a comparable score on the old 0–120 scale.</p>
<p class="small"><a href="/ru/toefl-2026/score-scale" hreflang="ru" lang="ru">Калькулятор на русском</a></p>
<h2>Overall score calculator</h2>
<div class="calc">
<label>Reading<select id="r">${opts}</select></label><label>Listening<select id="l">${opts}</select></label><label>Writing<select id="w">${opts}</select></label><label>Speaking<select id="s">${opts}</select></label>
<p class="out" id="out"></p>
<p class="small">An estimate using the rule above. Your official score comes only from ETS.</p>
</div>
<h2>Band, CEFR and comparable old scores</h2>
<div class="wide"><table><thead><tr><th>Band</th><th>CEFR</th><th>Reading (0–30)</th><th>Listening (0–30)</th><th>Speaking (0–30)</th><th>Writing (0–30)</th><th>Old total (0–120)</th></tr></thead><tbody>
${BANDS.map((b) => `<tr>${b.map((c, i) => `<td>${i < 2 ? `<b>${c}</b>` : c}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>
<p class="small">Comparable scores as published by ETS for tests taken before January 21, 2026 (<a href="${ETS.scores}">ETS: Understanding TOEFL Scores</a>). ETS sets no passing score; each institution sets its own.</p>
<h2>What score do universities ask for?</h2>
<p>Requirements differ by university and program, and many are still converting their old 0–120 requirements. As a rough guide, the most selective universities often ask for about 5–5.5 (around 100–110 on the old scale), and many others for 4–4.5. Always check the exact requirement on the admissions page of each program.</p>
<h2>How to move up half a band</h2>
<ul>
<li><b>Writing:</b> most points are lost on undeveloped ideas and repeated grammar errors. See <a href="/toefl-2026/write-an-email">Write an Email</a> and <a href="/toefl-2026/academic-discussion">Academic Discussion</a>.</li>
<li><b>Speaking:</b> exact repetition and fluent 45-second answers. See <a href="/toefl-2026/listen-and-repeat">Listen and Repeat</a> and <a href="/toefl-2026/take-an-interview">Take an Interview</a>.</li>
<li><b>Reading and Listening:</b> how you do in the first module decides whether the second one is easier or harder, so take the first questions seriously.</li>
</ul>
${cta(null)}
<script>
const B = ${JSON.stringify(Object.fromEntries(BANDS.map((b) => [b[0], [b[1], b[6]]])))};
const $ = (id) => document.getElementById(id);
function calc() {
  const avg = ['r', 'l', 'w', 's'].reduce((a, id) => a + Number($(id).value), 0) / 4;
  const band = String(Math.round(avg * 2) / 2);
  $('out').innerHTML = 'Overall: <b>' + band + '</b> · CEFR ' + B[band][0] + ' · old 0–120 scale ' + B[band][1] + ' <span class="small">(average ' + avg.toFixed(2) + ')</span>';
}
for (const id of ['r', 'l', 'w', 's']) $(id).addEventListener('change', calc);
calc();
</script>`;
  writeFileSync('toefl-2026/score-scale.html', page({ path: '/toefl-2026/score-scale', slug: 'score-scale', updated: RETITLED, title: 'TOEFL Score Conversion 2026: 1–6 to 0–120 & CEFR | 6climb', desc: 'The TOEFL iBT 2026 band scale explained: what 1–6 means, CEFR levels, comparable old 0–120 and section 0–30 scores, and a calculator for your overall band.', crumbs: [['6climb', '/'], HUB, ['Score scale', '/toefl-2026/score-scale']], body, alt: SCALE, sources: [ETS.scores, ETS.content], faq: [
    ['How do I convert an old TOEFL score to the new 1–6 scale?', 'Find your old total in the last column of the table and read the band on the left. For example, a total of 95 to 106 matches band 5, and 86 to 94 matches band 4.5. These are comparable scores published by ETS.'],
    ['What is a TOEFL score of 100 on the new scale?', 'A total of 100 on the old scale is comparable to band 5, which is CEFR level C1.'],
    ['Which TOEFL score is C1?', 'Bands 5 and 5.5 match CEFR level C1. On the old scale that is a total of 95 to 113.'],
    ['How is the overall TOEFL score calculated?', 'It is the average of the four section bands, rounded to the nearest 0.5. For example, 5.5, 5, 5 and 4 average 4.875, which rounds to 5.'],
  ] }));
  out.splice(1, 0, '/toefl-2026/score-scale');
}

// Russian format guide. Facts: ETS content, scores and testing-options pages plus the
// ETS test specification (minutes, two-stage modules, AI scoring) and the ETS test overview
// (time per task), read 2026-12-16. ETS does not say that module 2 caps the score: do not claim it.
{
  const go = (id, name) => `<a href="/app#/practice/${id}">${name}</a>`;
  const list = (section, about) => `<ul>${TASKS.filter((t) => t.section === section).map((t) => `<li><b><a href="/ru/toefl-2026/${t.slug}">${t.name}</a>.</b> ${about[t.id]} ${go(t.id, 'Попробовать')}</li>`).join('')}</ul>`;
  const body = `<h1>Новый TOEFL iBT 2026: формат, задания, время и баллы</h1>
<p class="lead">С 21 января 2026 года TOEFL iBT (по-русски его часто пишут «тоефл») сдают по-новому. Баллы теперь от 1 до 6, в Speaking не осталось ни одного старого задания, а Reading и Listening подстраиваются под твой уровень.</p>
<p>Если готовишься по старому учебнику, сразу пропусти в нём все четыре задания Speaking и Integrated Writing, где надо было пересказывать текст и лекцию. На экзамене их больше нет.</p>
<p>Хочешь сразу увидеть формат на деле? Пройди <a href="/ru/toefl-2026/practice-test">бесплатный пробный тест</a>.</p>
<h2>Что поменялось</h2>
<div class="wide"><table><thead><tr><th></th><th>До 2026 года</th><th>С 21 января 2026</th></tr></thead><tbody>
<tr><th>Баллы</th><td>0–120, за секцию 0–30</td><td>1–6 с шагом 0,5, и за секцию, и общий</td></tr>
<tr><th>Reading и Listening</th><td>Одинаковые вопросы для всех</td><td>Два модуля: второй легче или сложнее, смотря как решён первый</td></tr>
<tr><th>Writing</th><td>Integrated Writing и Academic Discussion</td><td>Build a Sentence, Write an Email, Academic Discussion</td></tr>
<tr><th>Speaking</th><td>4 задания, перед ответом время на подготовку</td><td>Listen and Repeat и Take an Interview, отвечаешь сразу</td></tr>
</tbody></table></div>
<h2>Сколько длится экзамен</h2>
<div class="wide"><table><thead><tr><th>Секция</th><th>Вопросов</th><th>Время</th></tr></thead><tbody>
<tr><td>Reading</td><td>50</td><td>около 30 минут</td></tr>
<tr><td>Listening</td><td>47</td><td>около 29 минут</td></tr>
<tr><td>Writing</td><td>12</td><td>около 23 минут</td></tr>
<tr><td>Speaking</td><td>11</td><td>около 8 минут</td></tr>
</tbody></table></div>
<p>Секции идут в этом порядке, запланированного перерыва нет. Сами задания занимают от 1 часа 23 минут до 1 часа 29 минут: точное время зависит от того, какой второй модуль тебе попадётся. Инструкции в этот счёт не входят, поэтому ETS советует закладывать два часа.</p>
<h2>Как работают два модуля</h2>
<p>В Reading и в Listening все начинают с одинакового первого модуля. Решил его хорошо, получишь сложный второй, решил слабо, получишь лёгкий. Поэтому не разгоняйся на первых вопросах в надежде наверстать потом: от них зависит, каким будет продолжение.</p>
<p>Часть вопросов в этих двух секциях не оценивается: ETS обкатывает их для будущих тестов. Попался странный вопрос? Ответь и иди дальше.</p>
<p>Writing и Speaking так не делятся, там у всех с одним вариантом одинаковые задания.</p>
<h2>Все 12 заданий</h2>
<h3>Reading</h3>
${list('reading', {
    reading_ctw: 'Короткий научный абзац, где у части слов стёрта вторая половина. Дописываешь буквы. Проверяет словарь и грамматику сразу.',
    reading_daily: 'Объявление, письмо, меню, расписание. К каждому тексту два или три вопроса.',
    reading_academic: 'Научно-популярный текст примерно на 200 слов и вопросы к нему. Ближе всего к старому Reading, только намного короче.',
  })}
<h3>Listening</h3>
<p>Каждую запись включают один раз. Акценты разные: американский и канадский, британский, австралийский.</p>
${list('listening', {
    listening_response: 'Слышишь одну реплику и выбираешь, что на неё естественно ответить. Правильный ответ часто непрямой.',
    listening_conversation: 'Разговор двух людей, например студента и преподавателя, и вопросы к нему.',
    listening_announcement: 'Объявление на занятии или в кампусе: что изменилось, куда прийти, что принести.',
    listening_academic: 'Мини-лекция. Самые длинные записи на экзамене, но и они не больше 250 слов.',
  })}
<h3>Writing</h3>
${list('writing', {
    writing_sentence: 'Десять раз собираешь ответ собеседнику из перемешанных слов. За предложение 1 балл или 0. Русскоязычных здесь ловит порядок слов в непрямом вопросе: не <i>Do you know what time is it?</i>, а <i>Do you know what time it is?</i>',
    writing_email: 'Письмо на 7 минут: дают ситуацию и обычно три пункта. Раскрыть надо каждый, даже если английский у тебя хороший.',
    writing_discussion: 'Пост в обсуждение на 10 минут: вопрос профессора, два ответа студентов и твой, от 100 слов. Это задание перешло из старого формата, старые материалы к нему годятся.',
  })}
<h3>Speaking</h3>
${list('speaking', {
    speaking_repeat: 'Семь предложений, от коротких к длинным. Услышал, сразу повторяешь слово в слово, на запись до 8–12 секунд. За выпавший артикль или окончание уже не высший балл.',
    speaking_interview: 'Четыре вопроса на одну тему, на каждый ответ 45 секунд. Первые вопросы про тебя, последние просят мнение.',
  })}
<h2>Баллы: что значит от 1 до 6</h2>
<p>За каждую секцию ставят от 1 до 6. Общий балл равен среднему по четырём секциям, округлённому до ближайшей половины: 5,25 превращается в 5,5, а 5,125 в 5. Ещё два года после января 2026 в отчёте печатают и примерный балл по старой шкале 0–120.</p>
<div class="wide"><table><thead><tr><th>Новый балл</th><th>Уровень CEFR</th><th>Старая шкала</th></tr></thead><tbody>
${BANDS.slice(0, 7).map((b) => `<tr><td><b>${b[0].replace('.', ',')}</b></td><td>${b[1]}</td><td>от ${b[6].replace('+', '')}</td></tr>`).join('\n')}
</tbody></table></div>
<p>Допустим, на сайте вуза до сих пор написано «TOEFL 90». По таблице это 4,5: он начинается с 86, а 5 только с 95. Но вуз может пересчитать требование по-своему, поэтому смотри страницу своей программы или напиши в приёмную комиссию. Посчитать общий балл по секциям можно в <a href="/ru/toefl-2026/score-scale">калькуляторе</a>.</p>
<h2>С чего начать подготовку</h2>
<ol>
<li>Узнай, сколько просит твой вуз, и переведи это в новую шкалу.</li>
<li>Пройди один полный пробник в новом формате, не останавливая таймер. Бесплатные есть <a href="https://www.ets.org/toefl/test-takers/ibt/prepare.html">у ETS</a> и <a href="/app#/tests">у нас</a>.</li>
<li>Возьми секцию с самым низким баллом. Общий балл средний, плюс полбалла в любой секции весит одинаково, а в слабой обычно больше места для роста.</li>
<li>Пиши письма и посты по таймеру и выписывай ошибки, которые повторяются. Новая тема каждый день не поможет, если в каждом тексте пропадает один и тот же <i>is</i>.</li>
<li>Listen and Repeat делай понемногу каждый день: это навык, за вечер перед экзаменом его не набрать.</li>
</ol>
<div class="cta"><p><b>Проверь себя на одном письме.</b> 7 минут, ИИ разберёт его по критериям ETS и объяснит ошибки по-русски (если браузер на английском, выбери русский в Settings). Три проверки в неделю бесплатно, без регистрации.</p><a class="btn" href="/app#/practice/writing_email">Написать письмо</a></div>`;
  const faq = [
    ['Можно ли сдать TOEFL 2026 из дома?', 'Да. ETS пишет, что Home Edition — тот же самый тест, только дома: за экзаменом онлайн следит проктор. Записаться надо минимум за 24 часа. Перед оплатой узнай, принимает ли домашнюю версию твой вуз.'],
    ['Когда приходят результаты и сколько они действуют?', 'Официальные баллы появляются в аккаунте ETS через 3 дня после экзамена. Действуют они два года.'],
    ['Какой балл считается проходным?', 'Такого нет. ETS не делит результаты на «сдал» и «не сдал», порог ставит каждый вуз.'],
    ['Кто проверяет Writing и Speaking?', 'В спецификации ETS письмо, пост и устные ответы отмечены как задания с ИИ-оценкой. Критерии открыты: <a href="https://www.ets.org/content/dam/ets-org/pdfs/toefl/writing-rubrics.pdf">Writing</a> и <a href="https://www.ets.org/content/dam/ets-org/pdfs/toefl/speaking-rubrics.pdf">Speaking</a>, в обоих шкала 0–5.'],
    ['Можно ли делать заметки?', 'Да. В центре дают бумагу и карандаш. Дома можно писать на маленькой белой доске или на листе в прозрачном файле, стираемым маркером.'],
    ['Подойдут ли учебники, изданные до 2026 года?', 'Частично. Academic Discussion остался, чтение и аудирование по ним тоже можно тренировать. Speaking и Integrated Writing в них устарели, шкала баллов тоже.'],
  ];
  mkdirSync('ru', { recursive: true });
  writeFileSync('ru/toefl-2026.html', page({ path: FORMAT.ru, slug: 'ru-format', lang: 'ru', published: RU_UPDATED, updated: RU_UPDATED, alt: FORMAT, title: 'TOEFL 2026: новый формат, все 12 заданий, время и баллы | 6climb', desc: 'Новый TOEFL iBT с 21 января 2026 года по-русски: секции и время, все 12 заданий, два модуля, шкала 1–6 и перевод из 120, с чего начать подготовку.', crumbs: [['6climb', '/ru'], ['Формат TOEFL 2026', FORMAT.ru]], body, faq, sources: [ETS.content, ETS.scores, ETS.overview, ETS.spec, ETS.options, ETS.writing, ETS.speaking] }));
}

// Russian score guide with two calculators. Tables: ETS score pages, read 2026-12-16.
{
  const bands = BANDS.map((b) => b[0]);
  const com = (v) => v.replace('.', ',');
  const opts = bands.map((v) => `<option value="${v}"${v === '4' ? ' selected' : ''}>${com(v)}</option>`).join('');
  // Lowest old score of each band: "24–26" → 24, "114+" → 114.
  const low = (c) => Number(c.match(/\d+/)[0]);
  const LOW = Object.fromEntries([['total', 6], ['r', 2], ['l', 3], ['s', 4], ['w', 5]].map(([k, i]) => [k, BANDS.map((b) => low(b[i]))]));
  // ETS, score-scale-update: IELTS total → TOEFL total.
  const IELTS = [['8–9', '6'], ['7,5', '5,5'], ['7', '5'], ['6,5', '4,5'], ['6', '4'], ['5,5', '3,5'], ['5', '2,5'], ['4,5', '2'], ['4', '1,5']];
  const range = (i) => (i ? `${low(BANDS[i][6])}–${low(BANDS[i - 1][6]) - 1}` : '114–120');
  const body = `<h1>Баллы TOEFL 2026: калькулятор и перевод из 120 в 1–6</h1>
<p class="lead">Вуз просит 90 или 100, а в новом отчёте TOEFL стоят числа от 1 до 6. Ниже два калькулятора: первый переводит старый балл в новый, второй считает общий балл по секциям.</p>
<h2 id="calc">Перевести старый балл в новый</h2>
<div class="calc">
<label>Что переводим<select id="kind"><option value="total">Общий, 0–120</option><option value="r">Reading, 0–30</option><option value="l">Listening, 0–30</option><option value="s">Speaking, 0–30</option><option value="w">Writing, 0–30</option></select></label><label>Старый балл<input id="old" type="number" inputmode="numeric" min="0" max="120" value="90"></label>
<p class="out" id="out-old" aria-live="polite"></p>
</div>
<h2>Посчитать общий балл по секциям</h2>
<div class="calc">
<label>Reading<select id="r">${opts}</select></label><label>Listening<select id="l">${opts}</select></label><label>Writing<select id="w">${opts}</select></label><label>Speaking<select id="s">${opts}</select></label>
<p class="out" id="out-new" aria-live="polite"></p>
<p class="small">Считает по правилу и таблице ETS. Официальный балл ставит только ETS.</p>
</div>
<h2>Таблица перевода</h2>
<div class="wide"><table><thead><tr><th>Новый балл</th><th>CEFR</th><th>Общий<br>из 120</th><th>Reading</th><th>Listening</th><th>Speaking</th><th>Writing</th></tr></thead><tbody>
${BANDS.map((b, i) => `<tr><td><b>${com(b[0])}</b></td><td>${b[1]}</td><td style="white-space:nowrap">${range(i)}</td><td>${b[2]}</td><td>${b[3]}</td><td>${b[4]}</td><td>${b[5]}</td></tr>`).join('\n')}
</tbody></table></div>
<p>У секций границы разные. Старые 22 за Listening дают 5, за Reading 4,5, а за Speaking только 4.</p>
<h2>Вуз просит 80, 90 или 100: сколько это по-новому</h2>
<p>ETS сам советует вузам, как перевести самые частые требования:</p>
<table><thead><tr><th>Было в требованиях</th><th>ETS советует ставить</th></tr></thead><tbody><tr><td>100</td><td><b>5</b></td></tr><tr><td>90</td><td><b>4,5</b></td></tr><tr><td>80</td><td><b>4</b></td></tr><tr><td>70</td><td><b>3,5</b></td></tr></tbody></table>
<p>Это совет, а не правило: вуз может поставить порог выше. Если на сайте программы до сих пор только старое число, напиши в приёмную комиссию и спроси, какой балл им нужен по шкале 1–6.</p>
<p>Есть ловушка. До января 2028 в отчёте рядом с новым баллом печатают примерный по старой шкале, и ETS берёт для него середину диапазона. У 4,5 это 90, тут всё сходится. А у 4 диапазон 72–85, и по нашему расчёту середина выходит 78 или 79. Если программа просит ровно 80 и смотрит на старое число, с четвёркой можно не пройти, хотя ETS советует вместо 80 ставить именно 4. Такое лучше выяснить до экзамена.</p>
<h2>Как считается общий балл</h2>
<p>Раньше баллы за секции складывали, теперь берут среднее и округляют до ближайшей половины. Среднее 5,25 превращается в 5,5, а 5,125 в 5.</p>
<p>Отсюда полезная вещь: иногда до следующего балла не хватает совсем немного. Четыре четвёрки дают 4. Подними одну секцию до 4,5, и ничего не изменится: среднее 4,125. Подними две, и среднее станет 4,25, а это уже 4,5. Покрути калькулятор и посмотри, сколько половинок не хватает тебе.</p>
<h2>TOEFL и IELTS</h2>
<p>Так ETS сравнивает общие баллы двух экзаменов:</p>
<table><thead><tr><th>IELTS</th><th>TOEFL 2026</th></tr></thead><tbody>${IELTS.map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</tbody></table>
<p>Сравнение примерное: ETS прямо пишет, что такие таблицы не предсказывают, сколько конкретный человек получит на другом экзамене.</p>
<div class="cta"><p><b>Не знаешь свой балл?</b> Пройди бесплатный пробник в новом формате: все четыре секции, оценка по шкале 1–6. Это тренировочная оценка, без регистрации.</p><a class="btn" href="/app#/tests">Пройти пробник</a></div>
<p>Что изменилось в самом экзамене и какие там теперь задания, смотри в <a href="${FORMAT.ru}">гайде про формат TOEFL 2026</a>.</p>
<script>
const BANDS = ${JSON.stringify(bands)}, CEFR = ${JSON.stringify(BANDS.map((b) => b[1]))}, RANGE = ${JSON.stringify(BANDS.map((_, i) => range(i)))}, LOW = ${JSON.stringify(LOW)};
const $ = (id) => document.getElementById(id);
const ru = (v) => String(v).replace('.', ',');
function fromOld() {
  const total = $('kind').value === 'total', max = total ? 120 : 30, v = $('old').valueAsNumber;
  $('old').max = max;
  if (!(v >= 0 && v <= max)) { $('out-old').textContent = 'Введи число от 0 до ' + max; return; }
  const i = LOW[$('kind').value].findIndex((low) => v >= low);
  $('out-old').innerHTML = 'Новый балл: <b>' + ru(BANDS[i]) + '</b> · CEFR ' + CEFR[i];
}
function fromSections() {
  const avg = ['r', 'l', 'w', 's'].reduce((a, id) => a + Number($(id).value), 0) / 4;
  const i = BANDS.indexOf(String(Math.round(avg * 2) / 2));
  $('out-new').innerHTML = 'Общий балл: <b>' + ru(BANDS[i]) + '</b> · CEFR ' + CEFR[i] + ' · по старой шкале ' + RANGE[i] + ' <span class="small">(среднее ' + ru(avg) + ')</span>';
}
$('kind').addEventListener('change', () => { $('old').value = $('kind').value === 'total' ? 90 : 22; fromOld(); });
$('old').addEventListener('input', fromOld);
for (const id of ['r', 'l', 'w', 's']) $(id).addEventListener('change', fromSections);
fromOld(); fromSections();
</script>`;
  const faq = [
    ['Какой балл TOEFL считается хорошим?', 'Тот, который просит твоя программа. Проходного балла у ETS нет. Для ориентира: 4 и 4,5 соответствуют уровню B2, 5 и 5,5 уровню C1, 6 уровню C2.'],
    ['Я сдал TOEFL до 21 января 2026. Мой результат ещё действует?', 'Да, если с даты экзамена не прошло два года. Через два года ETS перестаёт отправлять баллы.'],
    ['До какого года в отчёте будет балл по шкале 0–120?', 'До января 2028 года. После этого останется только шкала 1–6.'],
    ['Что такое MyBest?', 'Это раздел отчёта, где собраны твои лучшие результаты по секциям с разных дат. Если последний экзамен был в новом формате, старые баллы там переводят в шкалу 1–6. Принимает ли вуз MyBest, он решает сам.'],
    ['Можно ли получить 5 с одной слабой секцией?', 'Можно, если остальные вытягивают среднее хотя бы до 4,75. Например, 5,5, 5, 5 и 4 дают 4,875, это округляется до 5. Но проверь, нет ли у вуза минимума за каждую секцию.'],
  ];
  mkdirSync('ru/toefl-2026', { recursive: true });
  writeFileSync('ru/toefl-2026/score-scale.html', page({ path: SCALE.ru, slug: 'ru-score-scale', lang: 'ru', published: RU_UPDATED, updated: RU_UPDATED, alt: SCALE, title: 'Баллы TOEFL 2026: калькулятор, перевод из 120 в 1–6 и IELTS | 6climb', desc: 'Переведи балл TOEFL из 0–120 в новую шкалу 1–6 и посчитай общий балл по секциям. Таблицы ETS: CEFR, IELTS и сколько теперь нужно, если вуз просит 80, 90 или 100.', crumbs: [['6climb', '/ru'], ['Формат TOEFL 2026', FORMAT.ru], ['Баллы', SCALE.ru]], body, faq, sources: [ETS.scores, ETS.scale] }));
}

// Russian task guides: a translation of the English guides above, no new facts. Example items stay in
// English (as on the test); explanations, tips and FAQ are Russian. example(p) gets the English passages.
const SEC_RU = { reading: 'около 30 минут · около 50 вопросов · адаптивная, 2 модуля', listening: 'около 29 минут · около 47 вопросов · адаптивная, 2 модуля', writing: 'около 23 минут · 12 заданий · 3 типа заданий', speaking: 'около 8 минут · 11 заданий · без времени на подготовку' };
const RUB_RU = ['Балл', 'Как это выглядит'];
const AUTO = ['Оценка', 'Автоматическая'];
const mcqRu = (q, opts, right, why) => mcq(q, opts, right, why, 'Ответ');
const RU = {
  'complete-the-words': {
    desc: 'Complete the Words в TOEFL 2026: короткий научный абзац, у примерно 10 слов стёрта вторая половина. Формат, как оценивают, пример с ответами и советы.',
    intro: 'Complete the Words — первое задание Reading в новом TOEFL iBT. На экране короткий научный абзац. Первое предложение целое, а дальше примерно у десяти слов стёрта вторая половина, и ты дописываешь недостающие буквы. Задание проверяет сразу словарь, орфографию и грамматику в контексте.',
    format: [['Текст', 'Научный абзац на 70–100 слов'], ['Пропуски', 'Около 10 слов, у каждого нет второй половины'], ['Ответ', 'Впечатать недостающие буквы'], AUTO],
    scoring: '<p>Ответы однозначные, поэтому задание проверяет компьютер. Слово засчитывают, только если оно написано без ошибок и подходит к предложению: правильное слово в неправильной форме (<i>walk</i> вместо <i>walks</i>) не засчитают.</p>',
    example: (p) => `${p[0]}
<p class="why"><b>Ответы:</b> finds, source, returns, hive, walks, figure, pattern, angle, central, shows. Обрати внимание на грамматические подсказки: после <i>a bee that fi___</i> нужен глагол в единственном числе настоящего времени (<i>finds</i>), а <i>sh___</i> после подлежащего <i>the angle</i> может быть только <i>shows</i>, не <i>show</i>.</p>`,
    tips: [
      'Внимательно прочитай первое, целое предложение: оно задаёт тему, а тема сужает выбор в каждом пропуске.',
      'Прежде чем угадывать слово, реши по соседним словам, какая часть речи нужна: существительное, глагол или прилагательное.',
      'Проверяй окончания: согласование подлежащего и сказуемого (<i>-s</i>), множественное число, прошедшее время <i>-ed</i>. Чаще всего баллы теряют на верном слове в неверной форме.',
      'Орфография считается. Потренируйся писать научные слова, которые ты знаешь по смыслу, но редко пишешь: <i>environment, significant, necessary, occurrence</i>.',
      'Не застревай на одном пропуске. Сначала заполни лёгкие: готовое предложение часто подсказывает трудное слово.',
    ],
  },
  'read-in-daily-life': {
    desc: 'Read in Daily Life в TOEFL 2026: короткие тексты из жизни (объявления, письма, меню, расписания) и 2–3 вопроса к каждому. Формат, пример с ответами и советы.',
    intro: 'В Read in Daily Life короткие ненаучные тексты, которые встречаются где угодно: объявление на двери, письмо, меню, расписание, пост в соцсети. К каждому тексту два или три вопроса с выбором ответа: о деталях, о цели текста и о том, что из него следует.',
    format: [['Тексты', 'Объявления, письма, меню, расписания, посты (15–150 слов)'], ['Вопросы', '2–3 к тексту, выбор ответа'], ['Навыки', 'Детали, цель, вывод'], AUTO],
    scoring: '<p>У каждого вопроса один правильный ответ, проверяет компьютер. Неправильные варианты обычно повторяют слова из текста, но меняют одну деталь: дату, условие, кто что делает.</p>',
    example: (p) => `${p[0]}
${mcqRu('What is the notice mainly about?', ['New library opening hours', 'A change in how study rooms are reserved', 'The location of the front desk', 'An increase in the number of study rooms'], 1, 'Главное предложение: с 3 марта комнаты «can only be booked online». Остальные варианты упоминают то, что есть в объявлении или звучит правдоподобно, но ни один не говорит о том, что меняется.')}
${mcqRu('What will most likely happen to a student who arrives 20 minutes after their booking starts?', ['Their booking will be extended', 'They will have to pay a fee', 'The room may be given to someone else', 'They must book again 48 hours later'], 2, 'Комнаты, которые не заняли в течение 15 минут, «will be released to other students». Это вопрос на вывод: про 20 минут в тексте ничего нет, ты применяешь правило.')}`,
    tips: [
      'Сначала прочитай вопрос, потом найди в тексте одну строку, которая на него отвечает. Тексты короткие, перечитывать их почти никогда не нужно.',
      'Ищи мелкие подмены в неправильных вариантах: другой день, «must» вместо «can», верное действие, которое делает не тот человек.',
      'В вопросах о цели («Why was this email written?») смотри на первую и последнюю строки: там автор говорит, чего хочет.',
      'Выучи слова бытовых текстов: <i>refund, deadline, valid, in advance, upon request, subject to availability</i>.',
    ],
  },
  'read-an-academic-passage': {
    desc: 'Read an Academic Passage в TOEFL 2026: текст примерно на 200 слов и 5 вопросов на главную мысль, детали, вывод, лексику и цель автора. Формат, пример и стратегия.',
    intro: 'Read an Academic Passage ближе всего к старому TOEFL Reading, но намного короче: около 200 слов на университетскую тему и пять вопросов. Вопросы бывают на главную мысль, детали, вывод, значение слова в контексте и цель автора.',
    format: [['Текст', 'Научный текст, около 200 слов'], ['Вопросы', '5, выбор ответа'], ['Типы', 'Главная мысль, деталь, вывод, лексика, цель'], AUTO],
    scoring: '<p>Каждый вопрос проверяет компьютер, один балл за правильный ответ. Reading адаптивный: от результата первого модуля зависит, будет второй сложнее (больше научных текстов) или легче.</p>',
    example: (p) => `${p[0]}
${mcqRu('According to the passage, why do cities stay warm at night?', ['Traffic produces more heat after dark', 'Dark surfaces release heat they stored during the day', 'Trees trap warm air near the ground', 'Wind is weaker in cities at night'], 1, 'Во втором предложении сказано, что тёмные поверхности «release the stored heat slowly at night». Про A и D в тексте ничего нет, а в C роль деревьев перевёрнута.')}
${mcqRu('What can be inferred about white roofs?', ['They work equally well in every city', 'They are the only proven solution', 'Their effect may depend on the local climate', 'They increase the amount of evaporation'], 2, '«Results vary with climate» значит, что эффект не везде одинаковый. Вариант A этому противоречит, а B слишком категоричный.')}`,
    tips: [
      'Первое предложение читай медленно: в тексте на 200 слов в нём обычно и есть главная мысль.',
      'В вопросах на лексику подставь каждый вариант вместо слова и перечитай предложение. Нужен смысл в этом контексте, а не самое частое значение.',
      'Не доверяй крайним вариантам: <i>only, always, never, all</i>. Научные тексты говорят осторожно (<i>suggest, may, often</i>), и правильные ответы тоже.',
      'В вопросах на вывод ответ должен следовать из текста, а не из того, что ты сам знаешь о теме.',
    ],
  },
  'listen-and-choose-a-response': {
    desc: 'Listen and Choose a Response в TOEFL 2026: слышишь одну реплику и выбираешь самый естественный ответ. Как работают непрямые ответы, пример с разбором и советы.',
    intro: 'В Listen and Choose a Response звучит одна короткая реплика, вопрос или замечание, и ты выбираешь ответ, который подходит лучше всего. Звучит просто, но правильный ответ часто непрямой, как в живой речи: «I’m on the last chapter» вместо «No, not yet».',
    format: [['Аудио', 'Одна реплика, звучит один раз'], ['Ответ', 'Выбрать самый естественный ответ'], ['Навыки', 'Непрямые ответы, тон, намерение говорящего'], AUTO],
    scoring: '<p>Один балл за правильный ответ, проверяет компьютер. Неправильные варианты специально звучат похоже: повторяют услышанное слово, отвечают на другой вопрос или стоят не в том времени.</p>',
    example: (p) => `${p[0]}
${mcqRu('Choose the best response.', ['The seminar room is on the third floor.', 'I’m on the last chapter.', 'Yes, I read it last Thursday.', 'Reading is my favourite subject.'], 1, 'B отвечает непрямо: человек почти дочитал. A и D просто повторяют слова из вопроса («seminar», «reading»). C похоже на «да», но «last Thursday» не подходит к чтению <i>к</i> этому четвергу.')}`,
    tips: [
      'Сначала пойми, что ты услышал: вопрос «да/нет», вопрос с wh-словом, просьбу, предложение или жалобу. Ответ должен подходить именно к этому.',
      'Осторожно с вариантами, которые повторяют слово из записи. В этом задании повтор чаще ловушка, чем подсказка.',
      'Жди непрямых ответов. «I have a class until five» может значить «нет» на приглашение.',
      'Проверяй время: ответ про прошлое не подходит к вопросу про будущее.',
    ],
  },
  'listen-to-a-conversation': {
    desc: 'Listen to a Conversation в TOEFL 2026: короткий диалог в кампусе или в жизни и 2 вопроса. Формат, пример диалога с вопросами и советы по заметкам.',
    intro: 'В Listen to a Conversation звучит короткий диалог двух людей, около десяти реплик, в кампусе или в обычной жизни: студент и преподаватель, два однокурсника, покупатель и сотрудник. Потом два вопроса, обычно о том, зачем они разговаривают и что будет дальше.',
    format: [['Аудио', 'Разговор примерно из 10 реплик'], ['Вопросы', '2, выбор ответа'], ['Навыки', 'Цель, ключевые детали, отношение говорящего'], AUTO],
    scoring: '<p>Каждый вопрос стоит один балл, проверяет компьютер. Первый вопрос часто о главной цели разговора, второй о детали или о том, что сделает один из говорящих.</p>',
    example: (p) => `${p[0]}
${mcqRu('Why does the student talk to the professor?', ['To ask for a higher grade', 'To find a way to do a missed experiment', 'To complain about the lab equipment', 'To change lab partners'], 1, 'Студент пропустил эксперимент и спрашивает «Is there any way I can still do it?»')}
${mcqRu('What will the student most likely do on Thursday?', ['Hand in the report', 'Meet the professor in her office', 'Do the experiment with the assistant', 'Take a make-up exam'], 2, 'Профессор говорит, что в четверг днём ассистент присмотрит за студентом в лаборатории. На отчёт дают три лишних дня, поэтому A неверно.')}`,
    tips: [
      'В первых двух-трёх репликах слушай проблему или просьбу. Почти всегда это и есть ответ на вопрос о цели.',
      'Замечай смену планов: «Actually…», «Let’s…», «Instead…». Вопросы часто проверяют окончательное решение, а не первое предложение.',
      'Заметки делай очень короткие: кто, проблема, решение, следующий шаг. Хватит четырёх слов.',
      'Слушай интонацию: «Well, I guess…» значит сомнение, а вопросы об отношении говорящего держатся на ней.',
    ],
  },
  'listen-to-an-announcement': {
    desc: 'Listen to an Announcement в TOEFL 2026: объявление в кампусе или на занятии и 2 вопроса о главном и об изменениях. Пример и советы.',
    intro: 'В Listen to an Announcement один человек делает объявление в кампусе или на занятии: изменилось расписание, появилось новое правило, будет мероприятие. Ты отвечаешь на два вопроса: что главное и что слушателям нужно сделать.',
    format: [['Аудио', 'Один говорящий, объявление в кампусе или на занятии'], ['Вопросы', '2, выбор ответа'], ['Навыки', 'Главная информация, изменения, инструкции'], AUTO],
    scoring: '<p>Один балл за вопрос, проверяет компьютер. Обычно в объявлении одно изменение и одна инструкция, и вопросы бьют ровно в них.</p>',
    example: (p) => `${p[0]}
${mcqRu('What has changed about the guest lecture?', ['The day', 'The time', 'The location', 'The speaker'], 2, 'Лекцию переносят в главную аудиторию, а про время сказано «the time stays the same».')}
${mcqRu('What are students asked to do?', ['Sign up again online', 'Bring their student ID', 'Arrive before nine-thirty', 'Read an article in advance'], 1, '«Please bring your student ID.» Девять тридцать относится к тому, когда нужен студенческий, поэтому C — ловушка, собранная из настоящей детали.')}`,
    tips: [
      'Лови слова-сигналы изменения: <i>instead, no longer, moving to, has been cancelled, will now</i>.',
      'Отделяй то, что меняется, от того, что остаётся. Ловушки строят на деталях, которые не поменялись.',
      'Инструкция обычно в конце: <i>please…, make sure…, don’t forget…</i>.',
      'Записывай числа и время, как только услышал. Вопросы любят разницу между старым и новым временем.',
    ],
  },
  'listen-to-an-academic-talk': {
    desc: 'Listen to an Academic Talk в TOEFL 2026: короткая лекция и 4 вопроса на главную мысль, примеры и структуру. Пример с вопросами и советы.',
    intro: 'Listen to an Academic Talk — короткая лекция профессора на университетскую тему, намного короче лекций в старом TOEFL. К ней четыре вопроса: главная мысль, примеры, которые приводит лектор, как построена лекция и что из неё следует.',
    format: [['Аудио', 'Короткая лекция, один говорящий'], ['Вопросы', '4, выбор ответа'], ['Навыки', 'Главная мысль, примеры, структура, вывод'], AUTO],
    scoring: '<p>Каждый вопрос стоит один балл, проверяет компьютер. Лекции чаще встречаются в сложном втором модуле, поэтому они важны для высоких баллов.</p>',
    example: (p) => `${p[0]}
${mcqRu('What is the talk mainly about?', ['How birds find food', 'The advantages of migrating at night', 'Why warblers eat insects', 'How weather affects bird songs'], 1, 'Тему лектор называет в первом предложении, а потом перечисляет три преимущества.')}
${mcqRu('Why does the professor mention warblers?', ['To give an example of the third advantage', 'To compare day and night migration', 'To introduce a new topic', 'To correct a mistake in the video'], 0, 'Славки (warblers) летят ночью, а днём кормятся, и это иллюстрирует третий пункт. Вопросы о том, <i>зачем</i> приведён пример, встречаются часто.')}`,
    tips: [
      'Тему почти всегда называют в первых одном-двух предложениях. Не пропусти начало, разглядывая экран.',
      'Слушай слова структуры: <i>first, second, another reason, for example, take…, in contrast</i>. На них строятся вопросы о структуре лекции.',
      'Когда лектор приводит пример, спроси себя, какой пункт он подкрепляет. Ровно это и спрашивает вопрос «why does the professor mention…».',
      'Заметки: тема, потом пункты по номерам, пример рядом со своим пунктом.',
    ],
  },
  'build-a-sentence': {
    desc: 'Build a Sentence в TOEFL 2026: собери ответ на короткое сообщение из карточек со словами. 10 заданий примерно за 6 минут. Формат, разобранные примеры, грамматика и советы.',
    intro: 'Build a Sentence — первое задание Writing. Тебе пишут короткое сообщение, а ты отвечаешь, расставляя карточки со словами в правильном порядке. В некоторых заданиях есть лишняя карточка. В основном проверяется порядок слов: вопросы, косвенные вопросы («Do you know where…»), отрицания и времена.',
    format: [['Заданий', '10'], ['Время', 'Около 6 минут на все 10 (оценка: ETS называет только время всей секции)'], ['Ответ', 'Перетащить карточки в нужном порядке; иногда одна лишняя'], ['Оценка', 'Автоматическая, каждое задание верно или неверно']],
    scoring: '<p>Каждое задание проверяет компьютер. По данным подготовительных материалов, частичных баллов нет: одна карточка не на месте, и задание не засчитано. Поэтому точность важнее скорости: 10 заданий примерно за шесть минут — это около 35 секунд на каждое.</p>',
    example: () => `<div class="q"><p><b>Сообщение:</b> “The team meeting has been moved to tomorrow.”</p><p>Карточки: <span class="tile">can</span> <span class="tile">you</span> <span class="tile">tell me</span> <span class="tile">where</span> <span class="tile">it</span> <span class="tile">will be</span> <span class="tile">is</span></p><p class="why"><b>Ответ:</b> “Can you tell me where it will be?” Лишняя карточка — <i>is</i>. После <i>tell me where</i> порядок слов как в утверждении (<i>it will be</i>), а не как в вопросе (<i>will it be</i>). Этот косвенный вопрос — самая частая ловушка задания.</p></div>
<div class="q"><p><b>Сообщение:</b> “Did you find the book you needed?”</p><p>Карточки: <span class="tile">the library</span> <span class="tile">had</span> <span class="tile">already</span> <span class="tile">lent</span> <span class="tile">it</span> <span class="tile">out</span></p><p class="why"><b>Ответ:</b> “No, the library had already lent it out.” Посмотри, где стоит <i>already</i> (между <i>had</i> и причастием) и где местоимение во фразовом глаголе: <i>lent it out</i>, никогда <i>lent out it</i>.</p></div>`,
    tips: [
      'Сначала прочитай сообщение: твоё предложение должно на него отвечать, а время в сообщении обычно подсказывает время ответа.',
      'В косвенных вопросах порядок слов как в утверждении: <i>Do you know where <b>the station is</b>?</i>, а не <i>where is the station</i>. Одно это правило решает многие задания.',
      'Найди лишнюю карточку до того, как начнёшь. Обычно это второй вспомогательный глагол (<i>is</i> / <i>does</i>) или слово не в той форме.',
      'Запомни, где стоят наречия: <i>already, never, still, just</i> идут между вспомогательным и основным глаголом.',
      'Местоимение ставится внутрь фразового глагола: <i>turn it off, pick her up</i>.',
    ],
  },
  'write-an-email': {
    desc: 'Write an Email в TOEFL 2026: 7 минут, одно письмо, три обязательных пункта, оценка 0–5. Официальные критерии простыми словами, образец ответа и советы.',
    intro: 'В Write an Email дают короткую ситуацию из университетской или обычной жизни и три пункта, которые письмо должно раскрыть: что-то объяснить, о чём-то попросить, что-то предложить. На всё 7 минут. Письмо оценивают по шкале 0–5: насколько оно достигает цели, какой в нём язык и подходит ли тон.',
    format: [['Заданий', '1 письмо'], ['Время', '7 минут'], ['Задача', 'Ситуация и 3 пункта, которые надо раскрыть'], ['Оценка', '0–5 по критериям ETS']],
    scoring: `<p>Критерии ETS смотрят на четыре вещи: <b>раскрытие</b> (все три пункта есть и развиты, а не просто упомянуты), <b>синтаксис и выбор слов</b> (разные конструкции, точная лексика), <b>социальные нормы</b> (вежливость, подходящий стиль, понятный порядок просьб) и <b>точность</b> (ошибки в грамматике и лексике). Коротко:</p>
${rubric([['5', 'Задача решена полностью: ясно, убедительно, язык под контролем, ошибок почти нет, кроме мелких опечаток'], ['4', 'В целом решена: деталей достаточно, предложения разнообразные, тон в основном уместный, ошибок мало'], ['3', 'Решена частично: почти всё сделано, но местами непонятно; средний запас средств; заметные ошибки в структуре или тоне'], ['2', 'В основном не решена: мало деталей или они не по делу, однообразные предложения, ошибки копятся'], ['1', 'Не решена: телеграфный стиль, частые серьёзные ошибки, язык в основном скопирован из задания'], ['0', 'Пусто, не по теме, не на английском или скопировано']], RUB_RU)}<p class="small">Пересказ <a href="${ETS.writing}">критериев ETS для Writing (PDF)</a>.</p>`,
    example: (p) => `${p[0]}
${p[1]}
<p class="why">Почему это работает: каждый пункт раскрыт деталью (экзамен перенесли, свободна после 15-го, плакаты и список записи); тон дружелюбный, но вежливый; предложения разные. Около 120 слов, за 7 минут это успеваешь спокойно.</p>`,
    tips: [
      'Раскрой все три пункта, каждый в отдельном коротком абзаце. Пропущенный пункт или пункт в одно слово — самый быстрый способ опуститься на целую ступень шкалы.',
      'Подкрепи каждый пункт одной конкретной деталью: датой, причиной, примером. «I can help» слабее, чем «I can make posters».',
      'Подбирай стиль под адресата: профессору нужно «Dear Professor Kim» и вежливые непрямые просьбы (<i>Would it be possible…</i>), другу нет.',
      'Не копируй предложения из задания, перефразируй их. За скопированный текст оценку прямо снижают.',
      'Оставь минуту, чтобы перечитать: согласование, артикли и пропущенный <i>be</i>. Эти ошибки проверяющие замечают первыми.',
    ],
  },
  'academic-discussion': {
    desc: 'Academic Discussion в TOEFL 2026: 10 минут, от 100 слов, оценка 0–5. Критерии ETS простыми словами, образец ответа и простая структура.',
    intro: 'В Writing for an Academic Discussion ты видишь онлайн-обсуждение на занятии: профессор задаёт вопрос, двое студентов отвечают. За 10 минут ты пишешь свой пост: высказываешь мнение и обосновываешь его. ETS советует писать не меньше 100 слов.',
    format: [['Заданий', '1 пост'], ['Время', '10 минут'], ['Объём', 'Рекомендуется от 100 слов'], ['Оценка', '0–5 по критериям ETS']],
    scoring: `<p>Критерии ETS оценивают три вещи: <b>уместность и раскрытие</b> (ясный вклад в обсуждение, подкреплённый объяснениями, примерами или деталями), <b>разнообразие предложений и точность лексики</b> и <b>правильность</b>.</p>
${rubric([['5', 'Уместный, очень ясный вклад; хорошо развитые объяснения и примеры; разные конструкции, точные слова; ошибок почти нет'], ['4', 'Уместно и легко читается; раскрыто достаточно; ошибок мало'], ['3', 'В основном по теме; части объяснения или примера нет или она неясна; заметные ошибки'], ['2', 'Попытка есть, но мысли слабо развиты или лишь отчасти по теме; бедный набор средств; много ошибок'], ['1', 'Слова и фразы без связных мыслей; в основном скопировано из задания'], ['0', 'Пусто, не по теме или скопировано']], RUB_RU)}<p class="small">Пересказ <a href="${ETS.writing}">критериев ETS для Writing (PDF)</a>.</p>`,
    example: (p) => `${p[0]}
${p[1]}
<p class="why">Почему это работает: позиция видна с первого предложения, есть новый довод, которого не было у других студентов (кому на самом деле выгодно), конкретный пример из города автора и короткий ответ другому студенту. Около 130 слов.</p>`,
    tips: [
      'Назови свою позицию в первом предложении. Проверяющему не нужно её искать.',
      'Добавь что-то новое. Пересказ довода Kenji или Amara другими словами — самая частая причина тройки.',
      'Подкрепи одну главную причину конкретным примером (твой город, твоя школа, цифра, в которой ты уверен), а не перечисляй три тонкие причины.',
      'Коротко упомяни одного из студентов (<i>Kenji is right that…, but…</i>), чтобы было видно, что ты участвуешь в обсуждении.',
      'Целься в 110–150 слов. Длиннее не значит лучше, если падает точность.',
    ],
  },
  'listen-and-repeat': {
    desc: 'Listen and Repeat в TOEFL 2026: 7 предложений, каждое повторить слово в слово, без подготовки. Как оценивают по шкале 0–5, примеры и советы, как запомнить длинное предложение.',
    intro: 'Listen and Repeat — первое задание Speaking. Ты в одной обстановке, например в библиотеке кампуса, и слышишь семь предложений по одному, каждое длиннее предыдущего. После каждого повторяешь его как можно точнее. Времени на подготовку нет.',
    format: [['Заданий', '7 предложений, одна обстановка'], ['Подготовка', 'Нет'], ['Время на ответ', 'Около 8–12 секунд, на длинные предложения больше'], ['Оценка', '0–5 за каждое предложение']],
    scoring: `<p>Критерий один: насколько точно и понятно ты повторил предложение.</p>
${rubric([['5', 'Точный повтор, всё понятно'], ['4', 'Смысл сохранён, мелкие отличия: одно-два служебных слова, близкий синоним одного значимого слова, время или окончание множественного числа, два слова поменялись местами'], ['3', 'Большая часть предложения и большинство значимых слов на месте, но смысл меняется; местами трудно понять'], ['2', 'Большой части нет; обрывок, а не предложение'], ['1', 'Несколько слов или почти ничего не понятно'], ['0', 'Нет ответа, не по-английски или «I don’t know»']], RUB_RU)}<p class="small">Пересказ <a href="${ETS.speaking}">критериев ETS для Speaking (PDF)</a>.</p>`,
    example: (p) => `${p[0]}
<p class="why">Если на предложение 7 сказать «If you need help finding an article, ask at the information desk on the second floor», смысл сохранён с одним мелким изменением, это скорее всего 4. А «Ask at the desk on the second floor» теряет половину предложения и получит максимум 2.</p>`,
    tips: [
      'Слушай смысл, а не отдельные слова. Понятое предложение повторить намного легче, чем набор звуков.',
      'Начинай говорить сразу. Пока ждёшь, конец предложения стирается из памяти.',
      'Сохраняй структуру, даже если потерял слово: целое предложение с одним синонимом получит больше, чем идеальная первая половина.',
      'Не глотай маленькие слова и окончания: <i>the, to, -s, -ed</i>. Их изменение тоже стоит баллов.',
      'Тренируйся шэдоуингом: включи предложение, пауза, повтори, сравни. Десять минут каждый день дают больше, чем одно длинное занятие раз в неделю.',
    ],
  },
  'take-an-interview': {
    desc: 'Take an Interview в TOEFL 2026: 4 вопроса на одну тему, по 45 секунд, без подготовки. Четыре критерия оценки, пример структуры ответа и советы.',
    intro: 'В Take an Interview интервьюер задаёт четыре вопроса на одну тему. Вопросы идут от личных («How do you usually study?») к более общим («Should schools ban phones?»). На каждый отвечаешь 45 секунд, без времени на подготовку.',
    format: [['Заданий', '4 вопроса на одну тему'], ['Подготовка', 'Нет'], ['Время на ответ', '45 секунд на каждый'], ['Оценка', '0–5 за каждый ответ']],
    scoring: `<p>Ответы оценивают по четырём критериям: <b>раскрытие темы</b> (по теме, развито, мысли связаны), <b>беглость</b> (естественный темп; частые или долгие паузы и «эээ» снижают оценку), <b>понятность</b> (произношение, ритм и интонация передают смысл) и <b>владение языком</b> (запас и точность грамматики и лексики).</p>
${rubric([['5', 'Полностью отвечает на вопрос, ясно и бегло; хорошо развито; естественный темп; легко понять; точная грамматика и лексика'], ['4', 'Отвечает достаточно ясно; развито, но связей может не хватать; небольшие паузы; некоторые слова понимаешь с усилием'], ['3', 'Отвечает ограниченно; рваный темп, много «uh/um»; местами трудно понять; бедная лексика'], ['2', 'Слабая связь с вопросом, почти не развито или повторяет вопрос; часто трудно понять'], ['1', 'Связано с вопросом лишь отдалённо; отдельные слова; почти ничего не понятно'], ['0', 'Нет ответа, не по-английски или «I don’t know»']], RUB_RU)}<p class="small">Пересказ <a href="${ETS.speaking}">критериев ETS для Speaking (PDF)</a>.</p>`,
    example: (p) => `${p[0]}
${p[1].replace('A 45-second answer to question 4:', 'Ответ на вопрос 4 за 45 секунд:')}`,
    tips: [
      'Держись простой схемы: ответ одним предложением, одна причина, один конкретный пример, одно завершающее предложение. Так 45 секунд заполняются естественно.',
      'Отвечай на заданный вопрос. В общих вопросах ясное мнение лучше взвешенного, но расплывчатого ответа.',
      'Заменяй «uh/um» короткими связками: <i>For example…, The main reason is…, That’s why…</i>',
      'Закончил раньше — добавь вторую деталь, а не замолкай: тишина в конце снижает беглость.',
      'Запиши себя и послушай один раз. Почти все находят свои две-три повторяющиеся грамматические ошибки уже в первой записи.',
    ],
  },
};

const ruOut = [];
for (const t of TASKS) {
  const r = RU[t.slug];
  const sec = SECTIONS[t.section];
  const path = `/ru/toefl-2026/${t.slug}`;
  const p = (t.example.match(/<p class="passage[^"]*">[\s\S]*?<\/p>/g) || []).map((x) => x.replace('<b>You hear:</b>', '<b>Звучит:</b>').replace('<b>Situation:</b>', '<b>Ситуация:</b>'));
  const siblings = TASKS.filter((x) => x !== t);
  const body = `<h1>${t.name} в TOEFL 2026: формат, пример и советы</h1>
<p class="lead">${r.intro}</p>
<p class="small"><a href="/toefl-2026/${t.slug}" hreflang="en" lang="en">This guide in English</a></p>
<h2>Формат</h2>
<table><tbody><tr><th>Секция</th><td>${sec.name} (${SEC_RU[t.section]})</td></tr>${r.format.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>
<h2>Как оценивают ${t.name}</h2>
${r.scoring}
<h2>Пример</h2>
<p class="small">Наше тренировочное задание в стиле настоящего, не вопрос ETS. Само задание на английском, как на экзамене.</p>
${r.example(p)}
<h2>Советы</h2>
<ul>${r.tips.map((x) => `<li>${x}</li>`).join('')}</ul>
<div class="cta"><p><b>Потренируй ${t.name} прямо сейчас, бесплатно.</b> Бесплатные наборы в формате настоящего экзамена${t.section === 'writing' && t.id !== 'writing_sentence' ? ', с разбором ИИ по критериям ETS (3 бесплатные проверки в неделю)' : ''}${t.section === 'speaking' ? ', ответы записываются прямо в браузере' : ''}. Без регистрации.</p><a class="btn" href="/app#/practice/${t.id}">Начать тренировку</a></div>
<h2>Другие задания TOEFL 2026</h2>
<ul class="grid">${siblings.filter((x) => x.section === t.section).concat(siblings.filter((x) => x.section !== t.section)).slice(0, 6).map((x) => `<li><a href="/ru/toefl-2026/${x.slug}">${x.name}<span>${SECTIONS[x.section].name}</span></a></li>`).join('')}<li><a href="${SCALE.ru}">Баллы 1–6<span>Калькулятор и перевод из 120</span></a></li><li><a href="${FORMAT.ru}">Формат TOEFL 2026<span>Все 12 заданий, время, баллы</span></a></li></ul>`;
  const faq = [
    [`Что такое ${t.name} в TOEFL iBT 2026?`, r.intro],
    [`Какой формат у ${t.name}?`, `${t.name} входит в секцию ${sec.name} (${SEC_RU[t.section]}). ${r.format.map(([k, v]) => `${k}: ${v.replace(/^[А-ЯЁ](?=[а-яё])/, (c) => c.toLowerCase())}`).join('. ')}.`],
    [`Как оценивают ${t.name}?`, (r.scoring.match(/<p>(.*?)<\/p>/s) || [, r.scoring])[1].replace(/\s*Коротко:\s*$/, '').replace(/:\s*$/, '.')],
    [`Где бесплатно потренировать ${t.name}?`, `На 6climb: бесплатные наборы ${t.name} в формате настоящего экзамена, без регистрации. <a href="/app#/practice/${t.id}">Начать тренировку</a>.`],
  ];
  writeFileSync(`ru/toefl-2026/${t.slug}.html`, page({ path, slug: `ru-${t.slug}`, lang: 'ru', published: RU_TASKS, updated: RU_TASKS, alt: { en: `/toefl-2026/${t.slug}`, ru: path }, title: `${t.name} в TOEFL 2026: формат, пример и советы | 6climb`, desc: r.desc, crumbs: [['6climb', '/ru'], ['Формат TOEFL 2026', FORMAT.ru], [t.name, path]], body, faq, sources: [ETS.content, ETS.spec, ...(t.section === 'writing' && t.id !== 'writing_sentence' ? [ETS.writing] : []), ...(t.section === 'speaking' ? [ETS.speaking] : [])] }));
  ruOut.push(path);
}

// Free full practice test: the page for "TOEFL 2026 practice test free". Facts from the app (content/tests, src/views/tests.js) and the landing pricing.
{
  const PT = TEST.en;
  const faq = [
    ['Is there a free TOEFL iBT 2026 practice test?', 'Yes. 6climb has a full practice test in the 2026 format that is free and needs no signup: Reading and Listening with adaptive second modules, then Writing and Speaking, with a report on the 1–6 scale. ETS also publishes its own free practice tests.'],
    ['How long is the practice test?', 'About 75 minutes on 6climb. The real TOEFL iBT takes about 2 hours with directions, according to ETS.'],
    ['Can I stop and finish the test later?', 'Yes. Every part you finish is saved in your browser for 7 days. Open the test again in the same browser and continue. The part you were working on starts again.'],
    ['Do I need a microphone or headphones?', 'You need a microphone only for Speaking, which comes last. Use headphones for Listening and Speaking. If your microphone does not work, you can finish without Speaking and still get a report for the other three sections.'],
    ['Can I take the test on my phone?', 'The test opens in a phone browser, but a computer is closer to test day. ETS gives the TOEFL iBT on a computer, and mobile devices are not permitted during the test. For Speaking, use Chrome on Android or Safari on iPhone.'],
    ['Will I see the correct answers?', 'Yes. After the test, the report shows the correct answers in Reading and Listening. The multiple-choice questions come with a short explanation, and Listening recordings come with a transcript.'],
    ['Is this the official TOEFL practice test?', 'No. 6climb is independent and not affiliated with ETS. The questions and the score estimate are ours. ETS publishes its own free practice tests on ets.org.'],
    ['Is the practice test adaptive like the real one?', 'Yes. In Reading and Listening, how you do in module 1 decides whether module 2 is harder or easier, as on test day.'],
    ['Can I take only one section?', 'Yes. Each section can be taken on its own as a section test, so you can check Reading or Speaking without sitting the whole test.'],
    ['How accurate is the score?', 'It is a practice estimate on the same 1–6 scale. Writing and Speaking are rated by the ETS scoring criteria and rounded down when unsure. Only ETS issues official scores.'],
    ['What does Pro add?', 'Pro (US$3.99 for 30 days, one payment, no subscription) adds Practice Tests 2 and 3, every practice set and the full course.'],
  ];
  const body = `<h1>Free TOEFL iBT 2026 practice test</h1>
<p class="lead">A full practice test in the new TOEFL iBT format, given since January 21, 2026: all four sections, all 12 task types, adaptive Reading and Listening, and a score report on the 1–6 scale. Free, no signup, in your browser.</p>
<p><a class="btn" href="/app?from=practice-test#/test/pt1">Start the free test: about 75 minutes</a></p>
<h2>Short on time? Pick what fits today</h2>
<table><thead><tr><th>You&nbsp;have</th><th>Take this</th><th>You get</th></tr></thead><tbody>
<tr><td>6&nbsp;min</td><td><a href="/app?from=practice-test#/practice/writing_sentence">Build a Sentence</a></td><td>Your score out of 10</td></tr>
<tr><td>8&nbsp;min</td><td><a href="/app?from=practice-test#/test/pt1?section=speaking">Speaking section</a></td><td>A Speaking band; you need a microphone</td></tr>
<tr><td>18&nbsp;min</td><td><a href="/app?from=practice-test#/test/pt1?section=listening">Listening section</a></td><td>A Listening band and transcripts</td></tr>
<tr><td>23&nbsp;min</td><td><a href="/app?from=practice-test#/test/pt1?section=writing">Writing section</a></td><td>A Writing band and feedback</td></tr>
<tr><td>27&nbsp;min</td><td><a href="/app?from=practice-test#/test/pt1?section=reading">Reading section</a></td><td>A Reading band and explanations</td></tr>
</tbody></table>
<p>All of these are free and need no signup. Bands are practice estimates, not ETS scores.</p>
<h2>What is in the test</h2>
<table><thead><tr><th>Section</th><th>On test day (ETS)</th><th>Tasks</th></tr></thead><tbody>
<tr><td><b>Reading</b></td><td>${SECTIONS.reading.meta}</td><td><a href="/toefl-2026/complete-the-words">Complete the Words</a>, <a href="/toefl-2026/read-in-daily-life">Read in Daily Life</a>, <a href="/toefl-2026/read-an-academic-passage">Read an Academic Passage</a></td></tr>
<tr><td><b>Listening</b></td><td>${SECTIONS.listening.meta}</td><td><a href="/toefl-2026/listen-and-choose-a-response">Choose a Response</a>, <a href="/toefl-2026/listen-to-a-conversation">Conversation</a>, <a href="/toefl-2026/listen-to-an-announcement">Announcement</a>, <a href="/toefl-2026/listen-to-an-academic-talk">Academic Talk</a></td></tr>
<tr><td><b>Writing</b></td><td>${SECTIONS.writing.meta}</td><td><a href="/toefl-2026/build-a-sentence">Build a Sentence</a>, <a href="/toefl-2026/write-an-email">Write an Email</a>, <a href="/toefl-2026/academic-discussion">Academic Discussion</a></td></tr>
<tr><td><b>Speaking</b></td><td>${SECTIONS.speaking.meta}</td><td><a href="/toefl-2026/listen-and-repeat">Listen and Repeat</a>, <a href="/toefl-2026/take-an-interview">Take an Interview</a></td></tr>
</tbody></table>
<h2>How it works</h2>
<ol><li>Reading and Listening come in two modules. Your module 1 result decides whether module 2 is harder or easier, as on the real test.</li><li>Writing answers are typed; Speaking answers are recorded in your browser.</li><li>At the end you get a report: a band from 1 to 6 for each section and the overall band, the average of the four rounded to the nearest half band. See the <a href="/toefl-2026/score-scale">score scale</a> for CEFR levels and the old 0–120 equivalents.</li><li>Every mistake goes to your list of repeating errors, with the rule behind it.</li></ol>
<p>Did you take the free ETS practice test on paper? <a href="/toefl-2026/ets-practice-test-score">Check your answers and see an estimated band</a>.</p>
<h2>How it compares with the real test</h2>
<p>The 6climb test has all 12 task types, but Reading and Listening are shorter.</p>
<table><thead><tr><th></th><th>Real TOEFL iBT (ETS)</th><th>6climb practice test</th></tr></thead><tbody>
<tr><td><b>Reading</b></td><td>about 50 questions, 30 minutes</td><td>43 questions, up to 27 minutes</td></tr>
<tr><td><b>Listening</b></td><td>about 47 questions, 29 minutes</td><td>29 or 31 questions, about 18 minutes</td></tr>
<tr><td><b>Total time</b></td><td>about 2 hours with directions</td><td>about 75 minutes</td></tr>
<tr><td><b>Unfinished sections</b></td><td>no score if you skip a whole section</td><td>you can take one section and still get a band</td></tr>
<tr><td><b>Who scores it</b></td><td>ETS</td><td>6climb; an estimate for practice</td></tr>
</tbody></table>
<h2>What to do with your result</h2>
<ol><li>Open the section with your lowest band and look at every question you missed: the correct answer is there, and multiple-choice questions have an explanation.</li><li>Practise the task type where you lost the most points. The <a href="/toefl-2026">format guide</a> lists all 12.</li><li>Then take an official ETS practice test. The <a href="/toefl-2026/ets-practice-test-score">answer sheet</a> links to the free ETS PDFs and estimates your Reading and Listening bands.</li></ol>
<p>Need only one skill? See the <a href="/toefl-2026/writing-practice-test">Writing practice test</a> or <a href="/toefl-2026/speaking-practice">Speaking practice</a>.</p>`;
  writeFileSync('toefl-2026/practice-test.html', page({ path: PT, slug: 'practice-test', title: 'Free TOEFL iBT 2026 Practice Test: Full, Adaptive, Scored 1–6 | 6climb', desc: 'Take a full TOEFL iBT 2026 practice test free, no signup: all 12 task types, adaptive Reading and Listening, Writing and Speaking feedback, and a score report on the 1–6 scale.', crumbs: [['6climb', '/'], HUB, ['Free practice test', PT]], body, faq, published: '2026-12-21', updated: PT_UPDATED, alt: TEST, sources: [ETS.content, ETS.scores, ETS.spec] }));
  out.unshift(PT);
}

// "Check my TOEFL email": the field hands the text to the app (tp3:check in practice-task.js), which opens the report and starts its usual AI check.
{
  const EC = '/toefl-2026/email-checker';
  const item = xWriting.writing_email.find((x) => x.id === 'em-x-broken-tent');
  const faq = [
    ['Is the email checker free?', 'Yes. You get 3 AI checks a week without an account. Pro (US$3.99 for 30 days, one payment, no subscription) removes the limit.'],
    ['Can I check an email I wrote for another prompt?', 'Not here. The AI rater compares your text with the three points of the task on this page, so an answer to another prompt would look off-topic. To check another email, pick its task in the <a href="/app#/practice/writing_email">Write an Email practice</a>.'],
    ['Is this my official TOEFL score?', 'No. It is a practice estimate based on the ETS scoring guide. Only ETS issues official scores.'],
    ['What happens to my text?', 'The text stays in your browser until you press <b>Check my email</b>. Then it is sent to our server and to the AI provider that scores it. See <a href="/privacy">Privacy</a>.'],
  ];
  const body = `<h1>Check your TOEFL 2026 email</h1>
<p class="lead">Answer the task below: write or paste your email. The AI rater explains your mistakes.</p>
<div class="passage" id="task"><p>${item.scenario}</p><p>Write an email to ${item.to}. In your email, do the following:</p><ul>${item.goals.map((g) => `<li>${g.text}</li>`).join('')}</ul></div>
<style>#task p,#task ul{margin:.4rem 0}#task{padding:.6rem 1rem}.field{display:block;width:100%;font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--muted);border-radius:12px;padding:.8rem 1rem;margin:.4rem 0 1rem;resize:vertical}label[for]{font-weight:700;color:var(--ink)}</style>
<label for="email">Your email to ${item.to}</label>
<textarea class="field" id="email" rows="9" spellcheck="false" placeholder="Hi ${item.to},"></textarea>
<p><a class="btn" id="go" href="/app?from=email-checker#/practice/writing_email?set=${item.id}">Check my email</a></p>
<p class="small">Free, no signup. The button sends your text to the AI rater and opens the report.</p>
<h2>What you get back</h2>
<ul><li>A score from 0 to 5 for each criterion of the ETS scoring guide, as a practice estimate.</li><li>A list of corrections with the reason for each one.</li><li>A stronger version of your email to compare with yours.</li></ul>
<h2>Before you submit</h2>
<ul><li>Answer all three points. Give each one a concrete detail: a date, a reason or an example.</li><li>Match the tone to the reader. ${item.to} is a friend, so a friendly email fits better than a formal one.</li><li>Use your own words instead of copying the task.</li><li>Keep a minute to reread verbs, articles and word endings.</li></ul>
<p>For full samples and a template, see <a href="/toefl-2026/write-an-email">TOEFL 2026 Write an Email</a>.</p>
<script>
document.getElementById('go').addEventListener('click', () => {
  const text = document.getElementById('email').value;
  try { if (text.trim()) localStorage.setItem('tp3:check', JSON.stringify({ id: '${item.id}', text })); } catch { /* storage blocked: the task opens empty */ }
});
</script>`;
  writeFileSync('toefl-2026/email-checker.html', page({ path: EC, slug: 'email-checker', title: 'TOEFL 2026 Email Checker: Free AI Feedback on Your Writing | 6climb', desc: 'Paste or write your answer to a TOEFL 2026 Write an Email task and get free AI feedback by the ETS criteria: corrections with reasons and a stronger version. No signup.', crumbs: [['6climb', '/'], HUB, ['Email checker', EC]], body, faq, published: CHECKER, updated: CHECKER, sources: [ETS.content, ETS.writing] }));
  out.splice(1, 0, EC);
}

// The same test in Russian: the facts of the English page, plus what to do with the result.
{
  const g = (slug, name) => `<a href="/ru/toefl-2026/${slug}">${name}</a>`;
  const faq = [
    ['Где пройти пробный TOEFL 2026 бесплатно?', 'На 6climb есть полный пробный тест в формате 2026 года: бесплатно и без регистрации. Свои бесплатные пробные тесты публикует и ETS, их тоже обязательно реши.'],
    ['Сколько длится пробный тест?', 'На 6climb около 75 минут. На настоящий экзамен вместе с инструкциями ETS советует закладывать около двух часов.'],
    ['Можно пройти только одну секцию?', 'Да. Reading, Listening, Writing и Speaking можно пройти по отдельности на <a href="/app#/tests">странице тестов</a>.'],
    ['Пробный тест адаптивный, как настоящий?', 'Да. В Reading и Listening по два модуля, и от первого зависит, будет второй легче или сложнее.'],
    ['Насколько точный балл?', 'Это тренировочная оценка по той же шкале 1–6. Writing и Speaking оцениваются по критериям ETS, а в спорных случаях балл округляется вниз. Официальный балл ставит только ETS.'],
    ['Нужен ли микрофон?', 'Только для Speaking: ответы записываются в браузере. Остальные три секции можно пройти без микрофона.'],
  ];
  const body = `<h1>Пробный TOEFL iBT 2026: бесплатный тест онлайн</h1>
<p class="lead">Полный пробный тест в новом формате, который действует с 21 января 2026 года: четыре секции, все 12 типов заданий, адаптивные Reading и Listening и балл по шкале 1–6. Бесплатно, без регистрации, прямо в браузере.</p>
<p class="small"><a href="${TEST.en}" hreflang="en" lang="en">This page in English</a></p>
<p><a class="btn" href="/app?from=ru-practice-test#/test/pt1">Начать бесплатный тест: около 75 минут</a></p>
<p>Остановиться можно после любой секции. Сегодня нет времени? <a href="/app?from=ru-practice-test#/practice/writing_sentence">Попробуй одно задание: 10 предложений, около 6 минут</a>.</p>
<div class="cta"><p><b>Пройди полный тест сейчас, бесплатно.</b> Около 75 минут, остановиться можно после любой секции. Задания на английском, как на экзамене.</p><a class="btn" href="/app#/test/pt1">Начать тест</a></div>
<h2>Что внутри</h2>
<div class="wide"><table><thead><tr><th>Секция</th><th>На экзамене</th><th>Задания</th></tr></thead><tbody>
<tr><td><b>Reading</b></td><td>${SEC_RU.reading}</td><td>${g('complete-the-words', 'Complete the Words')}, ${g('read-in-daily-life', 'Read in Daily Life')}, ${g('read-an-academic-passage', 'Read an Academic Passage')}</td></tr>
<tr><td><b>Listening</b></td><td>${SEC_RU.listening}</td><td>${g('listen-and-choose-a-response', 'Choose a Response')}, ${g('listen-to-a-conversation', 'Conversation')}, ${g('listen-to-an-announcement', 'Announcement')}, ${g('listen-to-an-academic-talk', 'Academic Talk')}</td></tr>
<tr><td><b>Writing</b></td><td>${SEC_RU.writing}</td><td>${g('build-a-sentence', 'Build a Sentence')}, ${g('write-an-email', 'Write an Email')}, ${g('academic-discussion', 'Academic Discussion')}</td></tr>
<tr><td><b>Speaking</b></td><td>${SEC_RU.speaking}</td><td>${g('listen-and-repeat', 'Listen and Repeat')}, ${g('take-an-interview', 'Take an Interview')}</td></tr>
</tbody></table></div>
<h2>Как пройти тест, чтобы балл был честным</h2>
<ol><li>Выдели полтора часа без телефона и переписки. Если времени нет, пройди одну секцию.</li><li>Надень наушники. Для Speaking нужны микрофон и тихая комната.</li><li>Не открывай переводчик и не ставь паузу в Listening: на экзамене такого не будет.</li><li>В Speaking отвечай сразу. Времени на подготовку в новом формате нет.</li></ol>
<h2>Что делать с результатом</h2>
<p>В конце будет балл от 1 до 6 за каждую секцию и общий: среднее четырёх, округлённое до половины балла. Перевести его в старые 0–120 можно в <a href="${SCALE.ru}">калькуляторе баллов</a>.</p>
<ul><li><b>Начни с самой слабой секции.</b> Общий балл это среднее, поэтому рост в любой секции весит одинаково, а в слабой ошибок больше.</li><li><b>Посмотри на тип задания, а не только на секцию.</b> Письмо и дискуссия входят в одну секцию Writing, но ошибки в них разные.</li><li><b>Разбери каждую ошибку.</b> Они попадут в список, и ты увидишь, какие повторяются.</li><li><b>Не проходи тот же тест на следующий день.</b> Ты вспомнишь ответы, и балл ничего не покажет. Сначала потренируй отдельные задания.</li></ul>
<p>Не знаешь, что это за задания? Сначала прочитай <a href="${FORMAT.ru}">гид по новому формату</a>.</p>`;
  writeFileSync('ru/toefl-2026/practice-test.html', page({ path: TEST.ru, slug: 'ru-practice-test', lang: 'ru', published: '2026-12-22', updated: '2026-12-22', alt: TEST, title: 'Пробный тест TOEFL 2026 бесплатно онлайн, без регистрации | 6climb', desc: 'Пройди полный пробный TOEFL iBT 2026 бесплатно и без регистрации: все 12 типов заданий, адаптивные Reading и Listening, балл по шкале 1–6. Около 75 минут.', crumbs: [['6climb', '/ru'], ['Формат TOEFL 2026', FORMAT.ru], ['Пробный тест', TEST.ru]], body, faq, sources: [ETS.content, ETS.scores, ETS.spec] }));
  ruOut.unshift(TEST.ru);
}

// The same test in Arabic and Turkish. Task guides, the app and the test itself are in English.
const LANG_PAGES = '2026-12-29'; // published 2026-12-27
for (const [lang, t] of Object.entries(TEST_PAGES)) {
  const path = TEST[lang];
  const go = (hash) => `/app?from=${lang}-practice-test#${hash}`;
  const rows = Object.entries(SECTIONS).map(([id, s]) => `<tr><td><b lang="en">${s.name}</b></td><td>${t.meta[id]}</td><td lang="en" dir="ltr">${TASKS.filter((x) => x.section === id).map((x) => `<a href="/toefl-2026/${x.slug}" hreflang="en">${x.name}</a>`).join(', ')}</td></tr>`).join('\n');
  const body = `<h1>${t.h1}</h1>
<p class="lead">${t.lead}</p>
<p><a class="btn" href="${go('/test/pt1')}">${t.start}</a></p>
<p>${t.stop} <a href="${go('/practice/writing_sentence')}">${t.one}</a>.</p>
<p>${t.english}</p>
<h2>${t.inside}</h2>
<div class="wide"><table><thead><tr>${t.head.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>
${rows}
</tbody></table></div>
<p>${t.sections} ${Object.entries(SECTIONS).map(([id, s]) => `<a href="${go(`/test/pt1?section=${id}`)}" lang="en">${s.name}</a>`).map(bdi(lang)).join(' · ')}</p>
<h2>${t.how}</h2>
<ol>${t.tips.map((x) => `<li>${x}</li>`).join('')}</ol>
<h2>${t.after}</h2>
<p>${t.result(SCALE.en)}</p>
<ul>${t.next.map((x) => `<li>${x}</li>`).join('')}</ul>
<p><a class="btn" href="${go('/test/pt1')}">${t.start}</a></p>`;
  mkdirSync(`${lang}/toefl-2026`, { recursive: true });
  writeFileSync(`${path.slice(1)}.html`, page({ path, slug: `${lang}-practice-test`, lang, published: '2026-12-27', updated: LANG_PAGES, alt: TEST, title: t.title, desc: t.desc, crumbs: [['6climb', '/'], [t.crumb, path]], body, faq: t.faq, sources: [ETS.content, ETS.scores, ETS.spec] }));
}

// Answer sheet for the official ETS paper test. The PDFs and keys belong to ETS: links only, nothing copied.
// Facts read in the PDF of Practice Test 1 on 2026-12-23: cover note, keys after each section, no table that turns correct answers into a band.
{
  const EP = '/toefl-2026/ets-practice-test-score';
  const [first] = OFFICIAL_TESTS;
  const open = '/app?from=ets-practice-test-score#/official/ets-s1';
  const faq = [
    ['Does ETS convert practice test answers to a band?', 'We found no conversion table in the PDF of Practice Test 1: it gives the correct answers only. The band you see here is our estimate, not an ETS score: we turn your share of correct answers into a 0–30 score ourselves, then use the ETS table that matches 0–30 to the 1–6 scale.'],
    ['Is the paper test the same as the real one?', 'Not exactly. ETS says it matches the test given since January 21, 2026, but some directions and questions were adapted for paper. The real Reading and Listening sections are also adaptive: your first module decides how hard the second one is. On paper everyone gets the same questions.'],
    ['Where are the answer keys?', 'In the same PDF. In Practice Test 1 the Reading keys come right after the Reading section, the Listening keys after Listening, and the Build a Sentence key after the Writing tasks.'],
    ['Is it free?', 'Yes. The answer sheets for all seven ETS tests are free and need no signup. The PDFs are free on ets.org for everyone.'],
    ['What happens to my answers?', 'Your answers and the key you paste are saved with your practice progress, so you can close the page and come back. See <a href="/privacy">Privacy</a>.'],
  ];
  const body = `<h1>Score your official ETS practice test</h1>
<p class="lead">ETS gives away TOEFL iBT practice tests as PDFs with answer keys, but you check them by hand. Type your answers here, paste the key from the PDF, and see which questions you missed, plus an estimated Reading and Listening band.</p>
<p><a class="btn" href="${open}">Open the answer sheet for ETS Practice Test 1</a></p>
<p class="small">Free, no signup. The band is our estimate, not an ETS score. 6climb is independent and not affiliated with ETS.</p>
<h2>How to take the test</h2>
<ol><li>Download <a href="${first.pdf}">ETS Practice Test 1 (PDF)</a> and its <a href="${first.audio}">audio files (zip)</a> from ets.org. Don’t look at the keys yet.</li><li>Open the <a href="${open}">answer sheet</a> and start the Reading timer. In Complete the Words, type only the missing letters.</li><li>Play each Listening recording once, without pauses, and answer right away.</li><li>For Build a Sentence, type the whole sentence.</li><li>Find the answer key for each module in the PDF, copy the table and paste it under “Check with the key”. The band appears after you check both modules of a section.</li></ol>
<h2>What the sheet can’t score</h2>
<p>The key covers Reading, Listening and Build a Sentence. Your email, discussion post and Speaking answers have no key, because people answer them in their own words. To get feedback on those skills, practise <a href="/toefl-2026/write-an-email">Write an Email</a>, <a href="/toefl-2026/academic-discussion">Academic Discussion</a>, <a href="/toefl-2026/listen-and-repeat">Listen and Repeat</a> and <a href="/toefl-2026/take-an-interview">Take an Interview</a>.</p>
<h2>All seven ETS tests in the 2026 format</h2>
<ul>${OFFICIAL_TESTS.map((t) => `<li>${t.name}: <a href="${t.pdf}">PDF</a> · <a href="${t.audio}">audio</a> · <a href="/app?from=ets-practice-test-score#/official/${t.id}">free answer sheet</a></li>`).join('')}</ul>
<p>Want a test that scores itself? Take our <a href="/toefl-2026/practice-test">free adaptive practice test</a>, or see what each band means on the <a href="/toefl-2026/score-scale">score scale</a>.</p>`;
  writeFileSync('toefl-2026/ets-practice-test-score.html', page({ path: EP, slug: 'ets-practice-test-score', title: 'Score Your ETS TOEFL 2026 Practice Test Online | 6climb', desc: 'Took a free official ETS TOEFL iBT 2026 practice test? Type your answers, paste the ETS key and see what you missed, plus an estimated Reading and Listening band. No signup.', crumbs: [['6climb', '/'], HUB, ['Score an ETS practice test', EP]], body, faq, published: CHECKER, updated: CHECKER, sources: [first.pdf, ETS.content, ETS.scores] }));
  out.splice(1, 0, EP);
}

// Practice pages for one section, on the model of the practice test page: a task in one tap on the first screen.
// Facts read again on 2026-12-25 in the ETS specification, the scoring guide and Practice Test 1. The example is scored by our own scoreRepeat.
{
  const SP = '/toefl-2026/speaking-practice';
  const go = (hash) => `/app?from=speaking-practice#${hash}`;
  const faq = [
    ['Is there preparation time in TOEFL 2026 Speaking?', 'No. In both tasks you start right after the beep. Listen and Repeat gives you a few seconds for each sentence, and Take an Interview gives you 45 seconds for each answer.'],
    ['Can I practise on my phone?', 'Yes, if you allow the microphone. The score needs a browser that turns speech into text, and some phone browsers do this badly or not at all. If yours does not hear you, open 6climb in Chrome or Edge on a computer.'],
    ['Is AI feedback free?', 'You get 3 AI checks a week without an account. One interview answer uses one check. Listen and Repeat is scored in your browser and uses no checks.'],
    ['Will I see the sentences?', 'Not before you answer. You hear each sentence once, as on the test. In practice the text appears after your answer, with the words you missed marked.'],
    ['Is the score an official TOEFL score?', 'No. It is a practice estimate based on the ETS scoring guide. A browser can also mishear a word, so play your recording back when one is available. Only ETS issues official scores.'],
  ];
  const body = `<h1>TOEFL 2026 Speaking practice, out loud</h1>
<p class="lead">The new Speaking section has two tasks: repeat 7 sentences, then answer 4 interview questions for 45 seconds each. Do the first one now. You hear a sentence once, repeat it, and see which words you missed.</p>
<p><a class="btn" href="${go('/practice/speaking_repeat?set=lr-library')}">Repeat 7 sentences now</a></p>
<p><a href="${go('/practice/speaking_interview')}">Or answer 4 interview questions</a></p>
<p class="small">Free, no signup. You need a microphone and a quiet place.</p>
<h2>What you see after a sentence</h2>
<style>.said del{color:#a3262a;background:#fdeaea;border-radius:4px;padding:0 .2rem}</style>
<div class="passage said"><p><b>You heard:</b> “Printers are located next to the stairs on every floor.”</p><p><b>You said:</b> “Printers are next to the stairs on every floor.”</p><p><b>You see:</b> Printers are <del>located</del> next to the stairs on every floor. <b>3 of 5</b></p></div>
<p>The meaning is almost the same, but a content word is missing. If you drop only <i>the</i> before <i>stairs</i>, the same sentence gets 4. All words in place: 5.</p>
<h2>How each task is scored</h2>
<div class="wide"><table><thead><tr><th>Score</th><th>Listen and Repeat</th><th>Take an Interview</th></tr></thead><tbody>
<tr><td><b>5</b></td><td>An exact repetition, easy to understand</td><td>On topic and well developed, natural pace, accurate and varied language</td></tr>
<tr><td><b>4</b></td><td>The meaning is kept, with a small change such as a missing article or ending</td><td>On topic and developed, some pauses, ideas may lack connections</td></tr>
<tr><td><b>3</b></td><td>A full sentence, but the meaning is not exact</td><td>Limited detail, many pauses and fillers, sometimes hard to understand</td></tr>
<tr><td><b>2</b></td><td>A large part is missing</td><td>Little detail, or mostly words from the question</td></tr>
<tr><td><b>1</b></td><td>Only a few words</td><td>Isolated words, mostly unintelligible</td></tr>
<tr><td><b>0</b></td><td colspan="2">No answer, no English, or only “I don’t know”</td></tr>
</tbody></table></div>
<p class="small">Paraphrased from the <a href="${ETS.speaking}">ETS Speaking Scoring Guide (PDF)</a>.</p>
<h2>When long sentences fall apart</h2>
<p>The seven sentences get longer. If you lose the end of the last two or three, try this:</p>
<ol><li><b>Listen for groups, not single words.</b> “Books that are returned late / will result in a small fine / for each day they are overdue.” Three ideas are easier to hold than seventeen words.</li><li><b>Start right after the beep.</b> The longer you wait, the more of the ending you lose.</li><li><b>Finish the sentence.</b> If one word is gone, say a close one and go on. A full sentence with one change scores higher than a perfect first half.</li><li><b>Say it again.</b> In practice you can repeat any sentence until it comes out whole.</li></ol>
<h2>Free Speaking tasks</h2>
<ul class="grid"><li><a href="${go('/practice/speaking_repeat?set=lr-library')}">Library tour<span>Listen and Repeat, 7 sentences</span></a></li><li><a href="${go('/practice/speaking_repeat?set=lr-lab')}">Chemistry lab safety<span>Listen and Repeat, 7 sentences</span></a></li><li><a href="${go('/practice/speaking_interview?set=iv-technology-learning')}">Technology and learning<span>Take an Interview, 4 questions</span></a></li><li><a href="${go('/practice/speaking_interview?set=iv-work-life')}">Work and part-time jobs<span>Take an Interview, 4 questions</span></a></li><li><a href="${go('/test/pt1?section=speaking')}">Full Speaking section<span>Both tasks in a row, as on test day</span></a></li></ul>
<p>More about each task: <a href="/toefl-2026/listen-and-repeat">Listen and Repeat</a>, <a href="/toefl-2026/take-an-interview">Take an Interview</a>. Other skills: the <a href="/toefl-2026/writing-practice-test">Writing practice test</a> or all four sections in the <a href="/toefl-2026/practice-test">free practice test</a>.</p>`;
  writeFileSync('toefl-2026/speaking-practice.html', page({ path: SP, slug: 'speaking-practice', title: 'TOEFL Speaking Practice 2026: Free Online Tasks | 6climb', desc: 'Free TOEFL 2026 Speaking practice in your browser: repeat 7 sentences and see the words you missed, then answer 4 interview questions. Scored 0–5, no signup.', crumbs: [['6climb', '/'], HUB, ['Speaking practice', SP]], body, faq, published: SECTION_PAGES, updated: SECTION_PAGES, sources: [ETS.speaking, ETS.overview, ETS.spec, ETS.content] }));
  out.splice(1, 0, SP);
}

// The Writing section of Practice Test 1. Its questions are ours; the free single sets follow ETS situations, so they are not offered here.
{
  const WP = '/toefl-2026/writing-practice-test';
  const start = '<a class="btn" href="/app?from=writing-practice-test#/test/pt1?section=writing">Start the Writing test</a>';
  const [paper] = OFFICIAL_TESTS;
  const faq = [
    ['Is this TOEFL Writing practice test free?', 'Yes. The full Writing section of Practice Test 1 is free and needs no account. You also get 3 free AI checks a week. The email and the discussion post use one check each. Pro (US$3.99 for 30 days, one payment, no subscription) removes the limit.'],
    ['How long is the TOEFL Writing section in 2026?', 'About 23 minutes for 12 items, according to ETS: 10 Build a Sentence items, one email and one discussion post. You have 7 minutes for the email and 10 minutes for the post. Directions are not included in the 23 minutes.'],
    ['Is the AI score my real TOEFL score?', 'No. It is a practice estimate based on the ETS scoring guide, and it can be wrong. Only ETS gives TOEFL scores. Use the corrections to find mistakes you repeat.'],
    ['How many words should I write?', 'For the discussion post, ETS says an effective response has at least 100 words. For the email, the ETS practice test gives no word count: it asks you to write as much as you can in complete sentences. Answer all three points first.'],
    ['Are these real TOEFL questions?', `No. We wrote the questions in this Writing test ourselves in the 2026 format. For questions made by ETS, use the <a href="${paper.pdf}">free practice test from ETS</a>.`],
  ];
  const body = `<h1>TOEFL 2026 Writing practice test with AI feedback</h1>
<p class="lead">Take the whole Writing section now: build 10 sentences, write one email and write one discussion post in about 23 minutes. Then the AI rater marks the mistakes in your email and your post and gives the reason for each one.</p>
<p>${start}</p>
<p class="small">Free, no signup. You get 3 AI checks a week, and this test uses two. The score is our practice estimate, not an ETS score.</p>
<h2>What is in the test</h2>
<style>@media (max-width:640px){.tight td,.tight th{padding:.55rem .4rem}}</style>
<div class="wide tight"><table><thead><tr><th>Task</th><th>What you do</th><th>Time</th><th>How ETS scores it</th></tr></thead><tbody>
<tr><td><a href="/toefl-2026/build-a-sentence">Build a Sentence</a></td><td>Put words in order to answer a short message, 10 items</td><td>About 6 minutes*</td><td>By machine, 1 point each</td></tr>
<tr><td><a href="/toefl-2026/write-an-email">Write an Email</a></td><td>Write to one person and cover three points</td><td>7 minutes</td><td>By AI, 0–5</td></tr>
<tr><td><a href="/toefl-2026/academic-discussion">Academic Discussion</a></td><td>Answer a professor’s question and support your opinion</td><td>10 minutes</td><td>By AI, 0–5</td></tr>
<tr><td><b>Whole section</b></td><td><b>12 items</b></td><td><b>About 23 minutes</b></td><td><b>Band from 1 to 6</b></td></tr>
</tbody></table></div>
<p class="small">*ETS gives the time for the whole section. Six minutes is what is left after the email and the post.</p>
<h2>What the feedback looks like</h2>
<p>We wrote this example to show one correction.</p>
<style>.fix del{color:#a3262a;background:#fdeaea;border-radius:4px;padding:0 .2rem}</style>
<div class="passage fix"><p><b>In the email:</b> I am looking forward to <del>hear</del> from you.</p><p><b>Better:</b> I am looking forward to <b>hearing</b> from you.</p><p><b>Why:</b> In <i>look forward to</i>, the word <i>to</i> is a preposition. After it, use a noun or a verb with <i>-ing</i>: <i>I look forward to your reply</i> or <i>I look forward to hearing from you</i>.</p></div>
<p class="small">Rule: <a href="https://dictionary.cambridge.org/grammar/british-grammar/look-forward-to">Cambridge Dictionary, “Look forward to”</a></p>
<p>You also get a score from 0 to 5 for each criterion and a stronger version of your answer to compare with yours.</p>
<h2>Before you start</h2>
<ol><li>Use a computer if you can. On test day you type on a computer keyboard.</li><li>In the email, answer all three points and give each one a detail.</li><li>In the discussion, state your opinion first, then support it with one clear example.</li><li>Keep the last minute to reread verbs, articles and word endings.</li></ol>
<p>${start}</p>
<p>Need the other skills? Try <a href="/toefl-2026/speaking-practice">Speaking practice</a> or the full <a href="/toefl-2026/practice-test">free practice test</a>.</p>`;
  writeFileSync('toefl-2026/writing-practice-test.html', page({ path: WP, slug: 'writing-practice-test', title: 'TOEFL 2026 Writing Practice Test: Free AI Feedback | 6climb', desc: 'Take a full TOEFL 2026 Writing practice test: 10 sentences, one email and one discussion post in 23 minutes. Free, no signup, with AI feedback.', crumbs: [['6climb', '/'], HUB, ['Writing practice test', WP]], body, faq, published: SECTION_PAGES, updated: SECTION_PAGES, sources: [ETS.content, 'https://www.ets.org/toefl/test-takers/ibt/about/content/writing.html', ETS.spec, ETS.writing, paper.pdf, ETS.scores] }));
  out.splice(1, 0, WP);
}

// Reading and Listening practice tests: the free sections of Practice Test 1. Counts and minutes come from the test itself.
{
  const t = TESTS[0];
  const count = (b) => (b.task === 'reading_ctw' ? 10 : (b.item.questions || b.item.items).length);
  const sum = (sec, k) => t[sec][k].reduce((n, b) => n + count(b), 0);
  const inTest = (sec, id) => ['m1', 'easy', 'hard'].map((k) => t[sec][k].filter((b) => b.task === id).reduce((n, b) => n + count(b), 0));
  const range = (a, b) => (a === b ? `${a}` : `${Math.min(a, b)}–${Math.max(a, b)}`);
  const total = (sec) => range(sum(sec, 'm1') + sum(sec, 'easy'), sum(sec, 'm1') + sum(sec, 'hard'));
  const WHAT = {
    reading_ctw: 'Type the missing halves of 10 words in a short academic paragraph', reading_daily: 'Read a notice, email, menu or ad and answer 2–3 questions', reading_academic: 'Read about 200 words and answer 5 questions',
    listening_response: 'Hear one line and choose the best reply', listening_conversation: 'Hear two people talk and answer 2 questions', listening_announcement: 'Hear a campus or class announcement and answer 2 questions', listening_academic: 'Hear a short lecture and answer 4 questions',
  };
  const PAGES = {
    reading: {
      path: SECTION_TEST.reading, title: 'TOEFL 2026 Reading Practice Test: Free & Adaptive | 6climb', h1: 'TOEFL 2026 Reading practice test, free and adaptive',
      desc: `Free TOEFL 2026 Reading practice test, no signup: ${total('reading')} questions in up to ${sectionMinutes(t, 'reading')} minutes, two adaptive modules, all 3 task types, every answer explained.`,
      ets: 'https://www.ets.org/toefl/test-takers/ibt/about/content/reading.html',
      lead: `Take a whole TOEFL iBT 2026 Reading section now: ${total('reading')} questions in up to ${sectionMinutes(t, 'reading')} minutes, with all three task types. Module 2 gets harder or easier after module 1, as on the real test. At the end you see a band from 1 to 6 and an explanation for every answer.`,
      more: `<h2>How much time to spend on each task</h2>
<p>ETS gives about 30 minutes for the whole section and no time per task. This is the pace our test uses. A first module with these four parts takes 11 minutes 30 seconds.</p>
<table><thead><tr><th>Part</th><th>Questions</th><th>Our pace</th></tr></thead><tbody>
<tr><td>Complete the Words</td><td>10 gaps</td><td>2 minutes</td></tr>
<tr><td>Daily Life text, short</td><td>2</td><td>1 minute 30 seconds</td></tr>
<tr><td>Daily Life text, longer</td><td>3</td><td>3 minutes</td></tr>
<tr><td>Academic Passage</td><td>5</td><td>5 minutes</td></tr></tbody></table>
<h2>What to do with your result</h2>
<table><thead><tr><th>If you lost points here</th><th>Do this next</th></tr></thead><tbody>
<tr><td><a href="/toefl-2026/complete-the-words#practice">Complete the Words</a></td><td>Look at the endings. Was the word right but the form wrong (<i>shows</i>, not <i>show</i>)? Then practise agreement and plurals, not new vocabulary.</td></tr>
<tr><td><a href="/toefl-2026/read-in-daily-life#practice">Read in Daily Life</a></td><td>Read the question first, then find the line with the date, price or name. Wrong options often use a real detail from another line.</td></tr>
<tr><td><a href="/toefl-2026/read-an-academic-passage#practice">Read an Academic Passage</a></td><td>For every wrong answer, point to the sentence that proves the right one. If you cannot find it, you answered from memory.</td></tr></tbody></table>`,
      faq: [
        ['How many questions are in TOEFL Reading in 2026?', 'About 50 questions in about 30 minutes, according to ETS. The section is adaptive, so the number and the time can vary.'],
        ['Can I go back to a question?', 'In our test you can go back inside a module, but not from module 2 to module 1.'],
      ],
    },
    listening: {
      path: SECTION_TEST.listening, title: 'TOEFL 2026 Listening Practice Test: Free, With Audio | 6climb', h1: 'TOEFL 2026 Listening practice test with audio',
      desc: `Free TOEFL 2026 Listening practice test with audio, no signup: ${total('listening')} questions, about ${sectionMinutes(t, 'listening')} minutes, two adaptive modules, all 4 task types, every answer explained.`,
      ets: 'https://www.ets.org/toefl/test-takers/ibt/about/content/listening.html',
      lead: `Take a TOEFL iBT 2026 Listening section now: ${total('listening')} questions in about ${sectionMinutes(t, 'listening')} minutes, with all four task types. Each recording plays once. Module 2 gets harder or easier after module 1. At the end you see a band from 1 to 6 and an explanation for every answer.`,
      more: `<h2>What to write down while you listen</h2>
<table><thead><tr><th>Recording</th><th>Notes worth taking</th></tr></thead><tbody>
<tr><td>One line (Choose a Response)</td><td>Nothing. Decide what the speaker wants: help, permission, an opinion, sympathy.</td></tr>
<tr><td>Conversation</td><td>The problem, the solution, the next step</td></tr>
<tr><td>Announcement</td><td>What changes, what stays the same, what listeners must do</td></tr>
<tr><td>Academic Talk</td><td>The topic, each point, the example next to its point</td></tr></tbody></table>
<h2>What to do with your result</h2>
<table><thead><tr><th>If you lost points here</th><th>Do this next</th></tr></thead><tbody>
<tr><td><a href="/toefl-2026/listen-and-choose-a-response#practice">Choose a Response</a></td><td>Check if you chose an option that repeats a word from the line. That is a common trap. The best reply is often indirect.</td></tr>
<tr><td><a href="/toefl-2026/listen-to-a-conversation#practice">Conversation</a></td><td>Listen again for the first request and for changes of plan: <i>actually, instead, let’s</i>.</td></tr>
<tr><td><a href="/toefl-2026/listen-to-an-announcement#practice">Announcement</a></td><td>Write down the old and the new time or place separately.</td></tr>
<tr><td><a href="/toefl-2026/listen-to-an-academic-talk#practice">Academic Talk</a></td><td>For each example, say which point it supports.</td></tr></tbody></table>`,
      faq: [
        ['How many questions are in TOEFL Listening in 2026?', 'About 47 questions in about 29 minutes, according to ETS. The section is adaptive, so the number and the time can vary.'],
        ['Can I replay a recording?', 'Not in the test: ETS plays each recording once, and so do we. For slower work, use the practice questions in our <a href="/toefl-2026/listen-to-a-conversation#practice">task guides</a>, where you can play the audio again and read the transcript.'],
      ],
    },
  };
  for (const [sec, p] of Object.entries(PAGES)) {
    const slug = p.path.split('/').pop();
    const name = SECTIONS[sec].name;
    const start = `<a class="btn" href="/app?from=${slug}#/test/pt1?section=${sec}">Start the ${name} test</a>`;
    const rows = TASKS.filter((x) => x.section === sec).map((x) => {
      const [m1, easy, hard] = inTest(sec, x.id);
      return `<tr><td><a href="/toefl-2026/${x.slug}">${x.name}</a><br><span class="small">${WHAT[x.id]}</span></td><td>${m1}</td><td>${easy}</td><td>${hard}</td></tr>`;
    }).join('\n');
    const body = `<h1>${p.h1}</h1>
<p class="lead">${p.lead}</p>
<p>${start}</p>
<p class="small">Free, no signup.${sec === 'listening' ? ' Use headphones in a quiet room.' : ''} The band is our practice estimate, not an ETS score.</p>
<h2>What is in the test</h2>
<style>@media (max-width:640px){.tight td,.tight th{padding:.55rem .4rem}}</style>
<div class="wide tight"><table><thead><tr><th>Task</th><th>Module 1</th><th>Module 2, easier</th><th>Module 2, harder</th></tr></thead><tbody>
${rows}
<tr><td><b>Questions</b></td><td><b>${sum(sec, 'm1')}</b></td><td><b>${sum(sec, 'easy')}</b></td><td><b>${sum(sec, 'hard')}</b></td></tr>
</tbody></table></div>
<p>Our test is shorter than the exam. ETS plans ${SECTIONS[sec].meta.split(' · ').slice(0, 2).reverse().join(' in ').replace(/~/g, 'about ')} for ${name}.</p>
${p.more}
<p>${start}</p>
<p>Other sections: ${Object.entries(SECTION_TEST).filter(([k]) => k !== sec).map(([k, u]) => `<a href="${u}">${SECTIONS[k].name}</a>`).join(', ')}, or all four in the <a href="/toefl-2026/practice-test">free practice test</a>.</p>`;
    const faq = [
      [`Is this TOEFL ${name} practice test free?`, `Yes. The ${name} section of Practice Test 1 is free and needs no account. Pro (US$3.99 for 30 days, one payment, no subscription) adds Practice Tests 2 and 3 and every practice set.`],
      ...p.faq,
      ['Can I stop and finish later?', 'Yes, after module 1. Each finished module is saved in this browser for 7 days. Open the test again on the same device to continue. If you leave in the middle of a module, that module starts again.'],
      ['Are these real TOEFL questions?', `No. We wrote them in the 2026 format. For questions made by ETS, use the <a href="${OFFICIAL_TESTS[0].pdf}">free practice test from ETS</a>, then <a href="/toefl-2026/ets-practice-test-score">check your answers here</a>.`],
      ['Is the band my real TOEFL score?', 'No. It is a practice estimate from 1 to 6. Only ETS gives TOEFL scores.'],
    ];
    writeFileSync(`${p.path.slice(1)}.html`, page({ path: p.path, slug, title: p.title, desc: p.desc, crumbs: [['6climb', '/'], HUB, [`${name} practice test`, p.path]], body, faq, published: PRACTICE_SETS, updated: PRACTICE_SETS, sources: [ETS.content, p.ets, ETS.spec, OFFICIAL_TESTS[0].pdf, ETS.scores] }));
    out.splice(1, 0, p.path);
  }
}

// TOEFL ITP Level 1: another exam, so it has its own folder. Numbers from ETS "Test Content", samples from content/itp.
const ITP = '/toefl-itp/practice-test';
const ITP_ALT = { en: ITP, ru: '/ru/toefl-itp/practice-test' };
const ITP_DATE = '2026-12-27';
{
  const src = ['https://www.ets.org/toefl/itp/test-content.html', 'https://www.ets.org/toefl/itp/scoring.html', 'https://www.ets.org/toefl/itp/about.html', 'https://www.ets.org/toefl/itp/prepare.html'];
  const app = (hash) => `/app?from=itp-practice-test#${hash}`;
  const pick = (q) => `<p><b>${q.sentence ? q.sentence.replace(/\[\[(.+?)\]\]/g, (() => { let k = 0; return (m, w) => `<u>${w}</u> (${'ABCD'[k++]})`; })()) : q.q.replace('___', '______')}</b></p>
${q.sentence ? '' : `<ul>${q.choices.map((c, i) => `<li>${'ABCD'[i]}. ${c}</li>`).join('')}</ul>`}<details><summary>Show the answer</summary><p><b>${'ABCD'[q.answer]}.</b> ${q.explanation}</p></details>`;
  const screens = itpSet('str1').sections[0].screens.flatMap((x) => x.questions);
  const samples = [screens[0], screens[1], screens[2], screens[8], screens[10], screens[15]];
  const faq = [
    ['Is there a free TOEFL ITP practice test online?', 'Yes. The 6climb test follows the Level 1 format: 140 questions in 115 minutes, with audio in Listening and an explanation for every answer. It is free and needs no signup. ETS also has a page with free sample questions for Level 1 and Level 2.'],
    ['Does this test give a TOEFL ITP score from 310 to 677?', 'No. You see how many answers are correct in each section and which grammar points or question types to work on. ETS turns correct answers into scaled scores with its own table, and we do not have it, so we do not guess.'],
    ['What is the difference between TOEFL ITP and TOEFL iBT?', 'The ITP is given by universities, schools and other institutions to their own students, and its Level 1 and Level 2 tests have only multiple-choice questions. The iBT also has Writing and Speaking and is scored from 1 to 6. ETS says that the ITP should not be used as a replacement for the iBT, so ask your school which test it accepts.'],
    ['Is there a Speaking section in the TOEFL ITP?', 'There is a separate ITP Speaking test of about 15 minutes, available only with the digital version. It is not part of this practice test.'],
    ['Do wrong answers lower the score?', 'ETS says that section scores are determined by the number of correct answers. So it makes sense to answer every question, even when you are not sure.'],
  ];
  const body = `<h1>Free TOEFL ITP practice test (Level 1)</h1>
<p class="small"><a href="${ITP_ALT.ru}" hreflang="ru" lang="ru">Эта страница на русском</a></p>
<p class="lead">All three sections of the TOEFL ITP Level 1 with the real number of questions and time limits: Listening Comprehension, Structure and Written Expression, Reading Comprehension. Free, no signup, in your browser. The questions are our own, not from ETS.</p>
<p><a class="btn" href="${app('/itp/l1t1')}">Start the free test: 115 minutes</a></p>
<p>Not enough time today? <a href="${app('/itp/str1')}">Take 20 grammar questions in about 12 minutes</a>, or one section: <a href="${app('/itp/l1t1?section=listening')}">Listening</a>, <a href="${app('/itp/l1t1?section=structure')}">Structure and Written Expression</a>, <a href="${app('/itp/l1t1?section=reading')}">Reading</a>.</p>
<h2>TOEFL ITP Level 1 format</h2>
<table><thead><tr><th>Section</th><th>Questions</th><th>Time</th><th>Score</th></tr></thead><tbody>
<tr><td><b>Listening</b></td><td>50</td><td>35 min</td><td>31–68</td></tr>
<tr><td><b>Structure, Written Expression</b></td><td>40</td><td>25 min</td><td>31–68</td></tr>
<tr><td><b>Reading</b></td><td>50</td><td>55 min</td><td>31–67</td></tr>
<tr><td><b>Total</b></td><td>140</td><td>115 min</td><td>310–677</td></tr></tbody></table>
<p>Level 2 is shorter and easier: 95 questions in 70 minutes, scored from 200 to 500. This practice test is for Level 1.</p>
<h2>Structure and Written Expression: try six questions</h2>
<p>This is the section that the TOEFL iBT does not have. There are two question types. In Structure you complete a sentence. In Written Expression you find the one underlined part that must be changed.</p>
${samples.map(pick).join('\n')}
<p><a class="btn" href="${app('/itp/str1')}">Practise more grammar questions</a></p>
<h2>How the practice test works</h2>
<ol><li>Listening is played once. The questions are spoken, and you see only the answer choices.</li><li>In Structure and in Reading you can go back to earlier questions until the time is over.</li><li>You can stop at any time. Your answers and the time left are saved in your browser.</li><li>At the end you see the correct answers in each section, the skills to work on first, and a short reason for every answer.</li></ol>
<p>Preparing for the TOEFL iBT instead? Take the <a href="/toefl-2026/practice-test">free iBT practice test</a> in the 2026 format.</p>`;
  mkdirSync('toefl-itp', { recursive: true });
  writeFileSync(`${ITP.slice(1)}.html`, page({ path: ITP, alt: ITP_ALT, slug: 'itp-practice-test', title: 'Free TOEFL ITP Practice Test with Answers (Level 1) | 6climb', desc: 'Take a free TOEFL ITP Level 1 practice test online: 140 questions, 115 minutes, Listening with audio, and an explanation for every answer. No signup.', crumbs: [['6climb', '/'], ['TOEFL ITP practice test', ITP]], body, faq, published: ITP_DATE, updated: '2026-12-29', sources: src }));
}

// The same test for Russian speakers. Admission rules read on adilet.zan.kz, dates on bilim.egi.edu.kz, the pause on interpress.kz, all on 29 Dec 2026.
// Look at both centres again on 5 and 12 Jan 2027 and change the first paragraph under "Где в Казахстане" the same day.
{
  const src = ['https://www.ets.org/toefl/itp/test-content.html', 'https://www.ets.org/toefl/itp/scoring.html', 'https://www.ets.org/toefl/itp/about.html', 'https://www.ets.org/content/dam/ets-org/pdfs/toefl-itp-test-taker-handbook.pdf', 'https://adilet.zan.kz/rus/docs/V1800017650', 'https://www.interpress.kz/exams_centre/ets/toefl-itp/', 'https://bilim.egi.edu.kz/languages'];
  const app = (hash) => `/app?from=ru-itp-practice-test#${hash}`;
  const q = (text, choices, answer) => `<p lang="en"><b>${text}</b></p>
${choices ? `<ul lang="en">${choices.map((c, i) => `<li>${'ABCD'[i]}. ${c}</li>`).join('')}</ul>` : ''}<details><summary>Показать ответ</summary><p>${answer}</p></details>`;
  const faq = [
    ['Где пройти пробный TOEFL ITP бесплатно?', 'На 6climb: полный тест Level 1 на 140 вопросов, без регистрации. У ETS тоже есть <a href="https://www.ets.org/toefl/itp/prepare.html">бесплатные примеры заданий</a>, их стоит решить обязательно.'],
    ['Сколько длится TOEFL ITP?', 'Level 1 идёт 115 минут: Listening 35, Structure and Written Expression 25, Reading 55. Level 2 идёт 70 минут. Инструкции и регистрация в центре займут ещё время.'],
    ['Как считают балл TOEFL ITP?', 'Верные ответы в каждой секции ETS переводит в шкалу. Три балла складывают, умножают на 10 и делят на 3. Пример из справочника ETS: 48 + 56 + 52 = 156, итог 520. За ошибки баллы не снимают, поэтому отвечай на все вопросы.'],
    ['Покажет ли этот тест мой балл от 310 до 677?', 'Нет. Он покажет, сколько верных ответов в каждой секции. ETS пересчитывает баллы для каждой версии экзамена отдельно, и для нашего теста такой таблицы нет. Придумывать балл мы не будем.'],
    ['Какой балл TOEFL ITP нужен?', 'ETS проходного балла не ставит, его выбирает тот, кто просит сертификат. В Казахстане для PhD в правилах стоит 417, для пересчёта в баллы ЕНТ нужно от 433.'],
    ['Сколько действует сертификат TOEFL ITP?', 'Два года со дня экзамена.'],
  ];
  const body = `<h1>Пробный TOEFL ITP: бесплатный тест онлайн (Level 1)</h1>
<p class="small"><a href="${ITP}" hreflang="en" lang="en">This page in English</a></p>
<p class="lead">Пробный TOEFL ITP Level 1 можно пройти здесь бесплатно и без регистрации. В нём 140 вопросов на 115 минут, как на экзамене: Listening, Structure and Written Expression и Reading. Вопросы наши, не от ETS, и к каждому ответу есть объяснение.</p>
<p><a class="btn" href="${app('/itp/l1t1')}">Начать бесплатный тест: 115 минут</a></p>
<p>Сегодня нет двух часов? <a href="${app('/itp/st1')}">Реши 10 вопросов по грамматике, около 6 минут</a>. Или пройди одну секцию: <a href="${app('/itp/l1t1?section=listening')}">Listening</a>, <a href="${app('/itp/l1t1?section=structure')}">Structure and Written Expression</a>, <a href="${app('/itp/l1t1?section=reading')}">Reading</a>.</p>
<h2>Что бесплатно, а что нет</h2>
<ul><li><b>Бесплатно:</b> полный тест на 140 вопросов и ${ITP_SETS.filter((x) => !/^l1t/.test(x.id)).length} коротких набора по грамматике, Listening и Reading.</li><li><b>С Pro:</b> второй полный тест, ещё 140 новых вопросов. Pro стоит $3.99 за 30 дней, это один платёж.</li></ul>
<p>Начни с бесплатного. Второй тест нужен, когда первый уже разобран.</p>
<h2>Формат TOEFL ITP Level 1</h2>
<table><thead><tr><th>Секция</th><th>Вопросов</th><th>Время</th><th>Баллы</th></tr></thead><tbody>
<tr><td><b>Listening</b></td><td>50</td><td>35&nbsp;мин</td><td>31–68</td></tr>
<tr><td><b>Structure, Written Expression</b></td><td>40</td><td>25&nbsp;мин</td><td>31–68</td></tr>
<tr><td><b>Reading</b></td><td>50</td><td>55&nbsp;мин</td><td>31–67</td></tr>
<tr><td><b>Всего</b></td><td>140</td><td>115&nbsp;мин</td><td>310–677</td></tr></tbody></table>
<p>Есть и Level 2, он легче и короче: 95 вопросов, 70 минут, от 200 до 500 баллов. Наш тест для Level 1.</p>
<h2>Где в Казахстане нужен TOEFL ITP</h2>
<p><b>Сначала главное: даты в Казахстане есть, но центры пишут разное.</b> Евразийский гуманитарный институт в Астане <a href="https://bilim.egi.edu.kz/languages">объявил экзамены</a> на 16 января, 13 февраля и 13 марта 2027 года, цена 75 000 тенге. Центр InterPress в Алматы <a href="https://www.interpress.kz/exams_centre/ets/toefl-itp/">пишет</a>, что ETS Global приостановил этот экзамен в стране до 2027 года. Обе страницы мы смотрели 29 декабря 2026 года. До оплаты спроси у центра, состоится ли экзамен в твой день.</p>
<p>Вот что <a href="https://adilet.zan.kz/rus/docs/V1800017650">типовые правила приёма</a> говорят о самом сертификате:</p>
<table><thead><tr><th>Куда</th><th>Что говорят правила</th></tr></thead><tbody>
<tr><td><b>Бакалавриат, ЕНТ</b></td><td>Сертификат можно засчитать вместо предмета «Английский язык». 498 и выше это 50 баллов ЕНТ, 460–497 это 46, 433–459 это 42. Если есть и ЕНТ, и ITP, берут лучший результат</td></tr>
<tr><td><b>Магистратура</b></td><td>Среди сертификатов по английскому, с которыми можно не сдавать блок иностранного языка, ITP нет. Там IELTS Academic и TOEFL iBT</td></tr>
<tr><td><b>Докторантура PhD</b></td><td>Нужно не меньше 417. С сертификатом ITP сдают ещё дополнительный тест: 100 вопросов, допуск от 75 баллов</td></tr></tbody></table>
<p>У вуза могут быть свои условия, а на некоторых сайтах остались старые цифры. Спроси приёмную комиссию, примет ли она TOEFL ITP и из какого центра.</p>
<h2>Чем TOEFL ITP отличается от TOEFL iBT</h2>
<table><thead><tr><th></th><th>ITP, Level 1</th><th>iBT</th></tr></thead><tbody>
<tr><td><b>Кто проводит</b></td><td>Вузы и другие организации</td><td>ETS: в центре или дома</td></tr>
<tr><td><b>Грамматика</b></td><td>Отдельная секция, 40 вопросов</td><td>Отдельной секции нет</td></tr>
<tr><td><b>Writing</b></td><td>Нет</td><td>Есть</td></tr>
<tr><td><b>Speaking</b></td><td>Отдельный тест, только с цифровой версией</td><td>Есть</td></tr>
<tr><td><b>Время</b></td><td>115 минут</td><td>Около двух часов</td></tr>
<tr><td><b>Баллы</b></td><td>310–677</td><td>1–6, пока рядом есть и балл 0–120</td></tr></tbody></table>
<p>ETS пишет, что ITP не заменяет iBT. Если программа просит TOEFL iBT, готовься к нему: вот <a href="${TEST.ru}">бесплатный пробный iBT</a>.</p>
<h2>Попробуй: 4 вопроса с ответами</h2>
<p>В Structure ты заканчиваешь предложение, в Written Expression ищешь одну подчёркнутую часть с ошибкой.</p>
${q('Only after the printing press was introduced ______ affordable to many people.', ['books became', 'did books become', 'books did become', 'became books'], '<b>B.</b> Если предложение начинается с Only after, в главной части порядок слов как в вопросе: did books become.')}
${q('______ is known about the early life of William Shakespeare.', ['Little', 'Small', 'A few', 'Few'], '<b>A.</b> После пропуска стоит is, значит, нужно слово для единственного числа. Little значит «мало». Few и a few требуют are.')}
${q('The <u>oldest</u> (A) known individual trees on Earth <u>is</u> (B) bristlecone pines, some <u>of which</u> (C) are <u>more than</u> (D) 4,000 years old.', null, '<b>B.</b> Нужно are. Подлежащее здесь trees, а не Earth, которое стоит рядом с глаголом.')}
${q('<u>In spite</u> (A) their size, hippopotamuses <u>can run</u> (B) <u>surprisingly</u> (C) fast on <u>land</u> (D).', null, '<b>A.</b> Нужно in spite of. Без of эта фраза не работает.')}
<p><a class="btn" href="${app('/itp/st1')}">Ещё 10 вопросов, около 6 минут</a></p>
<h2>Как проходит пробный тест</h2>
<ol><li>Каждая запись в Listening звучит один раз. Вопрос ты слышишь, а на экране видишь только варианты.</li><li>В Structure и Reading можно вернуться к прошлым вопросам, пока идёт время.</li><li>Можно остановиться и продолжить позже. Ответы и время сохраняются в этом браузере.</li><li>В конце видно, сколько верных в каждой секции, что подтянуть первым и почему каждый ответ такой.</li></ol>
<p>Вопросы на английском, как на экзамене. Объяснения есть и на русском.</p>`;
  mkdirSync('ru/toefl-itp', { recursive: true });
  writeFileSync(`${ITP_ALT.ru.slice(1)}.html`, page({ path: ITP_ALT.ru, alt: ITP_ALT, lang: 'ru', checked: 'факты сверены с источниками, ссылки в конце', slug: 'ru-itp-practice-test', title: 'Пробный TOEFL ITP бесплатно онлайн, с ответами | 6climb', desc: 'Пройди пробный TOEFL ITP Level 1 бесплатно и без регистрации: 140 вопросов, 115 минут, Listening с озвучкой и объяснение к каждому ответу.', crumbs: [['6climb', '/ru'], ['Пробный TOEFL ITP', ITP_ALT.ru]], body, faq, published: '2026-12-29', updated: '2026-12-29', sources: src }));
}

// llms.txt (index for AI assistants, llmstxt.org) and llms-full.txt (every guide as plain text).
const guideLine = (t) => `- [TOEFL 2026 ${t.name}](${SITE}/toefl-2026/${t.slug}): ${t.desc.replace(/^TOEFL 2026 [^:]+: /, '')}`;
writeFileSync('llms.txt', `# 6climb

> 6climb (${SITE}) is an independent practice platform for the new TOEFL iBT, the format given since January 21, 2026. It covers all 12 task types, adaptive mock tests, AI feedback on Writing and Speaking by the official ETS scoring criteria, and a tracker of repeating mistakes. Not affiliated with ETS.

Last updated: ${PRACTICE_SETS}

Key facts (checked against ETS on ${UPDATED}):
- Sections: Reading (~30 min), Listening (~29 min), Writing (~23 min), Speaking (~8 min); ETS says to allow about 2 hours with directions.
- Scores: 1–6 in half-point steps per section, aligned to CEFR; overall = average of the four, rounded to the nearest half band. A comparable 0–120 score is also reported for a two-year transition after January 2026.
- Free plan: 2 sets of each of the 12 task types, one full mock test, answer sheets for all 7 free ETS practice tests, an offline Writing and Speaking estimate, and 3 AI checks a week. No signup.
- Pro: US$3.99 for 30 days, one payment, no subscription. Adds every set, all three mock tests, the second TOEFL ITP practice test, the full course and AI checks with no weekly limit. Prices as text: ${SITE}/pricing.md

## Guides
- [Free TOEFL iBT 2026 practice test](${SITE}/toefl-2026/practice-test): a full adaptive mock test in the 2026 format, free, no signup, scored 1–6.
- [Free TOEFL iBT 2026 practice test in Russian](${SITE}${TEST.ru}): the same test for Russian speakers, with advice on using the result.
- [Free TOEFL iBT 2026 practice test in Arabic (اختبار توفل تجريبي مجاني)](${SITE}${TEST.ar}): the same free test for Arabic speakers; AI corrections of Writing come with the rules in Arabic.
- [Free TOEFL iBT 2026 practice test in Turkish (ücretsiz TOEFL deneme sınavı)](${SITE}${TEST.tr}): the same free test for Turkish speakers; AI corrections of Writing come with the rules in Turkish.
- [Free TOEFL ITP Level 1 practice test](${SITE}${ITP}): a different exam from the iBT; 140 questions in 115 minutes, Listening with audio, Structure and Written Expression, Reading, every answer explained; free, no signup, gives correct answers and not a 310–677 score.
- [Free TOEFL ITP Level 1 practice test in Russian](${SITE}${ITP_ALT.ru}): the same free test for Russian speakers, with what Kazakhstan's admission rules say about ITP certificates.
- [TOEFL 2026 Reading practice test](${SITE}${SECTION_TEST.reading}): a whole adaptive Reading section, all 3 task types, a 1–6 band and every answer explained; free, no signup.
- [TOEFL 2026 Listening practice test](${SITE}${SECTION_TEST.listening}): a whole adaptive Listening section with audio, all 4 task types, a 1–6 band and every answer explained; free, no signup.
- [TOEFL 2026 Writing practice test](${SITE}/toefl-2026/writing-practice-test): the whole Writing section, 23 minutes, with AI feedback on the email and the discussion post; free, no signup.
- [TOEFL 2026 Speaking practice](${SITE}/toefl-2026/speaking-practice): repeat 7 sentences and see the missed words, then answer 4 interview questions; free, no signup, needs a microphone.
- [TOEFL 2026 email checker](${SITE}/toefl-2026/email-checker): write or paste an answer to a Write an Email task and get AI feedback by the ETS criteria, free, no signup.
- [Score an official ETS TOEFL 2026 practice test](${SITE}/toefl-2026/ets-practice-test-score): an answer sheet for the free ETS PDF; paste the ETS key to see missed questions and an estimated Reading and Listening band.
- [TOEFL iBT 2026 format: all 12 tasks, timing and scoring](${SITE}/toefl-2026): what changed in 2026, sections at a glance, FAQ.
- [TOEFL iBT 2026 format in Russian](${SITE}${FORMAT.ru}): the same facts for Russian speakers, with advice on where to start.
- [TOEFL 2026 score calculators in Russian](${SITE}${SCALE.ru}): old 0–120 to new 1–6, overall band from sections, ETS's IELTS comparison.
- [TOEFL 2026 score scale and calculator](${SITE}/toefl-2026/score-scale): bands 1–6, CEFR, comparable old 0–120 and 0–30 section scores.
${TASKS.map(guideLine).join('\n')}
${TASKS.map((t) => `- [${t.name} in Russian](${SITE}/ru/toefl-2026/${t.slug}): the same guide for Russian speakers.`).join('\n')}

## Practice
- [Pricing](${SITE}/pricing.md): what is free and what Pro adds.
- [Practice app](${SITE}/app): every task type in the real test format, free to start, no signup.
- [Landing page](${SITE}/): features, pricing and FAQ (English; Russian at ${SITE}/ru).

## Optional
- [All guides as one plain-text file](${SITE}/llms-full.txt)
- [Official ETS test content](${ETS.content})
- [Official ETS score information](${ETS.scores})
- [ETS test blueprint and specifications 2026 (PDF)](${ETS.spec})
`);
writeFileSync('llms-full.txt', `# 6climb: TOEFL iBT 2026 guides (plain text)

Source: ${SITE}/toefl-2026 · updated ${PRACTICE_SETS} · 6climb is not affiliated with ETS. Example items are original, not ETS questions.

## TOEFL iBT 2026 format: FAQ

${HUB_FAQ.map(([q, a]) => `### ${q}
${text(a)}`).join('\n\n')}

${TASKS.map((t) => `## ${t.name} (${SECTIONS[t.section].name})

URL: ${SITE}/toefl-2026/${t.slug}

${text(t.intro)}

Format:
${t.format.map(([k, v]) => `- ${k}: ${text(v)}`).join('\n')}

Scoring:
${text(t.scoring.replace(/<tr>/g, '\n').replace(/<\/td><td>/g, ': '))}

Example:
${text(`${t.example}\n${t.more || ''}`.replace(/<li[^>]*>/g, '- ').replace(/<h2>/g, '\n').replace(/<\/h2>/g, '\n'))}

Tips:
${t.tips.map((x) => `- ${text(x)}`).join('\n')}`).join('\n\n')}
`);

writeFileSync('pricing.md', `# 6climb pricing

Last updated: 2026-12-29. 6climb (${SITE}) is practice for the new TOEFL iBT (since January 21, 2026). It is not affiliated with ETS.

## Free
- Price: US$0, no signup, no card
- Practice: 2 sets of each of the 12 TOEFL iBT 2026 task types
- Mock test: 1 full test with adaptive Reading and Listening, scored 1–6
- AI checks of Writing and Speaking: 3 a week
- Also free: answer sheets for the 7 free ETS practice tests, a TOEFL ITP Level 1 practice test, all guides

## Pro
- Price: US$3.99 for 30 days
- Refund: everything you paid, within 3 days of paying, by e-mail to hello@6climb.com
- Payment: once. It is not a subscription and does not renew
- Practice: every set of all 12 task types
- Mock tests: 3 full tests
- TOEFL ITP: Practice Test 2, 140 questions
- AI checks of Writing and Speaking: no weekly limit
- Course: all modules

Buy: ${SITE}/app#/pro
Questions: hello@6climb.com
`);

// Sitemap
const urls = ['/', '/ru', FORMAT.ru, SCALE.ru, ...ruOut, TEST.ar, TEST.tr, ITP, ITP_ALT.ru, '/app', ...out, '/privacy'];
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u === '/' ? '/' : u}</loc><lastmod>${Object.values(SECTION_TEST).slice(0, 2).includes(u) || u === '/toefl-2026' || TASKS.some((t) => u === `/toefl-2026/${t.slug}` && practice(t)) ? PRACTICE_SETS : u === ITP || u === ITP_ALT.ru ? '2026-12-29' : u === TEST.ar || u === TEST.tr ? LANG_PAGES : u === SCALE.en || TASKS.some((t) => u === `/toefl-2026/${t.slug}`) ? RETITLED : /^\/toefl-2026\/(speaking-practice|writing-practice-test)$/.test(u) ? SECTION_PAGES : /^\/toefl-2026\/(email-checker|ets-practice-test-score|listen-and-repeat|take-an-interview)$/.test(u) ? CHECKER : u === TEST.en ? PT_UPDATED : u === TEST.ru || u === '/toefl-2026' || u === '/toefl-2026/write-an-email' ? '2026-12-22' : ruOut.includes(u) ? RU_TASKS : u === '/' || u.startsWith('/ru') ? RU_UPDATED : UPDATED}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log(`wrote ${out.length + ruOut.length + 6} pages + pricing.md + sitemap.xml (${urls.length} urls)`);
