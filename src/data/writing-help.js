// Writing help shown in practice: phrases by reader and by job in the text. All examples are our own.
// Rules checked 25 Dec 2026: Cambridge Grammar (formal and informal language, contractions, inversion,
// although/though, relative clauses for a whole sentence), British Council (starting and finishing emails).
// Not here on purpose: "at your earliest convenience" (sounds like pressure on a professor).

export const REGISTER = {
  formal: {
    who: 'Professor, manager, office, company, someone you do not know',
    how: 'Full forms (I am, I would), full sentences, polite questions, no slang, no “!!!”',
    rows: [
      ['Start', 'Dear Professor Lee, / Dear Ms. Johnson,'],
      ['Why you write', 'I am writing to ask about the deadline for the lab report.'],
      ['Problem', 'Unfortunately, my laptop stopped working last night, so I cannot open my draft.'],
      ['Request', 'Would it be possible to submit the report on Friday instead?'],
      ['Apology', 'I sincerely apologize for the inconvenience.'],
      ['Finish', 'I look forward to hearing from you. / Best regards, / Sincerely,'],
    ],
  },
  informal: {
    who: 'Friend, classmate, roommate, relative',
    how: 'Short forms (I’m, can’t), a warm tone, simple direct questions. Still correct English and complete sentences',
    rows: [
      ['Start', 'Hi Sam, / Hey Mia,'],
      ['Why you write', 'I just wanted to ask you about Saturday.'],
      ['Problem', 'My laptop died last night, so I can’t open our slides.'],
      ['Request', 'Could you send me your copy?'],
      ['Apology', 'Sorry about the mess!'],
      ['Finish', 'Let me know what you think. / See you soon, / Best,'],
    ],
  },
};

// [what it does, frame, example, note]
export const STRUCTURES = [
  ['Give a reason', 'Since …, …', 'Since most students work part-time, evening classes suit them better.', 'A comma after the first part.'],
  ['Agree in part', 'While I understand …’s point about …, I believe …', 'While I understand Adam’s point about cost, I believe the benefits are greater.', 'Good for the Academic Discussion: you answer a classmate and give your view in one sentence.'],
  ['Give an example', 'A clear example of this is …', 'A clear example of this is my cousin, who found a job through an internship.', 'Name a person, a place or an event.'],
  ['Show a result', '…, which means that …', 'The library closes at six, which means that working students cannot use it.', '“Which” points to the whole idea before it. Put a comma before it; “that” does not work here.'],
  ['Go one step further', 'This, in turn, …', 'Fewer cars mean cleaner air. This, in turn, improves people’s health.', 'Use it once, for a chain of two results.'],
  ['Offer another way', 'Rather than …, … should …', 'Rather than banning phones, schools should teach students to use them well.', 'Verb with -ing after “rather than” at the start.'],
  ['Stress two points', 'Not only does …, but it also …', 'Not only does cycling save money, but it also improves health.', 'Question word order after “not only”: does + subject + verb. Use it only if you are sure.'],
];

// [weak, stronger, why]
export const UPGRADES = [
  ['There is a problem with my internet.', 'For the past three days, my internet connection has been cutting out during online classes, so I cannot follow the lectures.', 'When, what exactly, and what it stops you from doing.'],
  ['I have a problem with my room.', 'The heating in my dormitory room has not worked since Monday.', 'The exact thing and the exact time instead of “a problem”.'],
];

export const LIMIT_NOTE = 'One or two of these in a text is enough. A clear simple sentence is better than a complex one with a mistake.';
