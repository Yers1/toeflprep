// Sets that left the bank and earlier versions of rewritten sets. A separate file, so that a tab opened before the change finds it too.
import ets from './bank/ets_writing.js';

// Rewritten under the same id on this date: an attempt made earlier shows the text the learner answered.
export const REWRITTEN = Date.parse('2026-12-28T22:11Z');
const before = {
 "listening_academic": [
  {
   "id": "talk-sleep-animals",
   "title": "Sleep in animals",
   "context": "Listen to part of a lecture in a biology class.",
   "roles": {
    "Professor": "B"
   },
   "lines": [
    {
     "speaker": "Professor",
     "text": "We tend to think of sleep as lying still with both eyes closed, but animals sleep in surprisingly different ways. Dolphins, for example, need to keep swimming and come up for air, so they sleep with one half of the brain at a time. One eye stays open, and the awake half controls breathing and watches for danger. Some birds do the same thing during long migrations. Then there are animals like giraffes, which sleep only about four or five hours a day, often in short naps while standing. Bats, on the other hand, may sleep up to twenty hours. Why such variation? One idea is that sleep patterns reflect trade-offs between the need for rest and the risk of being attacked. Animals that are easy targets for predators tend to sleep less and more lightly."
    }
   ],
   "questions": [
    {
     "q": "What is the lecture mainly about?",
     "choices": [
      "Why humans need eight hours of sleep",
      "Different ways animals sleep",
      "How dolphins breathe",
      "Why bats are nocturnal"
     ],
     "answer": 1,
     "explanation": "The lecture describes various sleep patterns."
    },
    {
     "q": "How do dolphins sleep?",
     "choices": [
      "Only on land",
      "With one half of the brain at a time",
      "Upside down",
      "For twenty hours a day"
     ],
     "answer": 1,
     "explanation": "They sleep “with one half of the brain at a time”."
    },
    {
     "q": "Why does the professor mention giraffes?",
     "choices": [
      "As an example of an animal that sleeps very little",
      "To compare them with dolphins’ breathing",
      "To show that large animals sleep most",
      "To explain migration"
     ],
     "answer": 0,
     "explanation": "Giraffes sleep “only about four or five hours a day”."
    },
    {
     "q": "According to the professor, what may explain the variation in sleep?",
     "choices": [
      "The size of the brain",
      "A balance between rest and danger from predators",
      "The temperature of the environment",
      "The amount of food available"
     ],
     "answer": 1,
     "explanation": "Trade-offs “between the need for rest and the risk of being attacked”."
    }
   ]
  }
 ],
 "speaking_interview": [
  {
   "id": "iv-community",
   "topic": "Volunteering and community",
   "intro": "A community organization is interviewing students about volunteering.",
   "questions": [
    "Have you ever volunteered? What did you do?",
    "Tell me about a person in your community whom you admire.",
    "Should high school students be required to do community service? Why or why not?",
    "Should companies give employees paid time off to volunteer? Explain your view."
   ]
  }
 ],
 "writing_sentence": [
  {
   "id": "bas-questions-1",
   "title": "Asking questions",
   "items": [
    {
     "context": {
      "speaker": "Ivy",
      "text": "I’m organizing a trip to the science museum next week."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "Do you",
      "know",
      "how much",
      "the tickets",
      "cost"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "Indirect question inside a question: “how much the tickets cost”."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "I just got back from my internship interview."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "How",
      "do",
      "you",
      "think",
      "it went"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "“Do you think” + statement order: How do you think it went?"
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "The seminar has been moved to Thursday."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "Has",
      "anyone",
      "told",
      "the guest speaker",
      "about"
     ],
     "suffix": "the change?",
     "distractor": "tell",
     "note": "Present perfect question: Has + subject + past participle."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "I can’t decide which laptop to buy."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "Have you",
      "asked",
      "the tech center",
      "which one",
      "they"
     ],
     "suffix": "recommend?",
     "distractor": "do",
     "note": "Embedded question: “which one they recommend”."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "My flight home was cancelled."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "Were",
      "you",
      "able",
      "to book",
      "another one"
     ],
     "suffix": "?",
     "distractor": "booking",
     "note": "“Be able to + base verb”."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "We’re holding a fundraiser for the animal shelter."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "What kind of",
      "help",
      "do you",
      "need",
      "from volunteers"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "“What kind of + noun” + question word order."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "I finally finished my thesis draft."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "When",
      "are you",
      "planning",
      "to send",
      "it"
     ],
     "suffix": "to your advisor?",
     "distractor": "sending",
     "note": "“Plan to + verb”."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "The new bus route starts on Monday."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "Does",
      "it",
      "stop",
      "anywhere",
      "near"
     ],
     "suffix": "the north dormitories?",
     "distractor": "stops",
     "note": "After “does”, the main verb is in base form."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "I’m thinking of joining the debate team."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "How",
      "often",
      "does",
      "the team",
      "practice"
     ],
     "suffix": "?",
     "distractor": "practices",
     "note": "After “does”, use the base form: practice."
    },
    {
     "context": {
      "speaker": "Ivy",
      "text": "The professor posted the exam results."
     },
     "reply": {
      "speaker": "Omar"
     },
     "prefix": "",
     "tiles": [
      "Could",
      "you",
      "tell me",
      "where",
      "I can find"
     ],
     "suffix": "them?",
     "distractor": "can I",
     "note": "Indirect question: “where I can find”, not “where can I find”."
    }
   ]
  },
  {
   "id": "bas-indirect-1",
   "title": "Indirect questions",
   "items": [
    {
     "context": {
      "speaker": "Nora",
      "text": "The science museum is offering guided tours."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "",
     "tiles": [
      "Do you",
      "know",
      "how long",
      "each tour",
      "lasts"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "After “Do you know how long…”, use statement order: each tour lasts. No “does”."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "The bookstore might close early today."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "",
     "tiles": [
      "Could you",
      "find out",
      "what time",
      "it",
      "closes"
     ],
     "suffix": "today?",
     "distractor": "does",
     "note": "Embedded question: “what time it closes”, not “what time does it close”."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "There’s a new tutor in the writing center."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "I wonder",
     "tiles": [
      "if",
      "she",
      "can help",
      "me",
      "with",
      "my essay"
     ],
     "suffix": ".",
     "distractor": "does",
     "note": "“I wonder if” + statement order: she can help me."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "My roommate is moving out next month."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "Do you know",
     "tiles": [
      "whether",
      "he",
      "has",
      "found",
      "a new place"
     ],
     "suffix": "yet?",
     "distractor": "did",
     "note": "“Whether” + statement order; with “yet” use the present perfect: has found."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "The library changed its hours."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "",
     "tiles": [
      "Can you",
      "tell me",
      "when",
      "it",
      "opens"
     ],
     "suffix": "on Sundays?",
     "distractor": "does",
     "note": "After “tell me when”, statement order: it opens."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "I lost my student ID card."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "Have you asked",
     "tiles": [
      "the front desk",
      "where",
      "you",
      "can",
      "get"
     ],
     "suffix": "a new one?",
     "distractor": "do",
     "note": "Embedded question: “where you can get”, not “where can you get”."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "The professor moved our final exam."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "I’m not sure",
     "tiles": [
      "which",
      "room",
      "the exam",
      "will be",
      "held in"
     ],
     "suffix": ".",
     "distractor": "does",
     "note": "“Which room” stays together, then statement order: the exam will be held in."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "I need to buy a new laptop."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "",
     "tiles": [
      "Do you",
      "know",
      "which",
      "store",
      "has",
      "the best prices"
     ],
     "suffix": "?",
     "distractor": "is",
     "note": "“Which store” is the subject of “has”, so no extra verb is needed."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "I’m looking forward to the concert tonight."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "",
     "tiles": [
      "What",
      "time",
      "does",
      "it",
      "start"
     ],
     "suffix": "?",
     "distractor": "starts",
     "note": "Direct question: does + subject + base verb (start, not starts)."
    },
    {
     "context": {
      "speaker": "Nora",
      "text": "Ben said he might join the trip."
     },
     "reply": {
      "speaker": "Sam"
     },
     "prefix": "",
     "tiles": [
      "Did he",
      "tell you",
      "whether",
      "he",
      "is coming"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "The question is “Did he tell you”; the part after “whether” keeps statement order."
    }
   ]
  },
  {
   "id": "bas-ets-3",
   "title": "ETS mix 3: Statements and grammar",
   "items": [
    {
     "context": {
      "speaker": "Kate",
      "text": "Did you like the movie?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "Not really. I",
     "tiles": [
      "did not",
      "find",
      "the plot",
      "very",
      "interesting"
     ],
     "suffix": ".",
     "distractor": "found",
     "note": "Negative past: did not + base verb (find)."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "Can you cook dinner tonight?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "Sorry, I’m",
     "tiles": [
      "not",
      "very",
      "good at",
      "cooking",
      "complicated dishes"
     ],
     "suffix": ".",
     "distractor": "cook",
     "note": "“Good at” + -ing."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "What happened to the old gym?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "It",
     "tiles": [
      "was",
      "turned",
      "into",
      "a student",
      "lounge"
     ],
     "suffix": "last year.",
     "distractor": "turning",
     "note": "Past passive: was + past participle."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "Which book are you reading?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "It’s",
     "tiles": [
      "a novel",
      "whose",
      "author",
      "grew up",
      "in Almaty"
     ],
     "suffix": ".",
     "distractor": "who",
     "note": "“Whose” + noun shows possession: a novel whose author grew up in Almaty."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "Why are you so tired?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "I",
     "tiles": [
      "have been",
      "working",
      "on",
      "this project",
      "since"
     ],
     "suffix": "six this morning.",
     "distractor": "from",
     "note": "Present perfect continuous with since + a starting point."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "Have you been to the new museum?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "No,",
     "tiles": [
      "I",
      "have not",
      "had",
      "a chance",
      "to visit"
     ],
     "suffix": "it yet.",
     "distractor": "visiting",
     "note": "have not had + a chance + to + verb."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "I’m moving to a new apartment on Saturday."
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "I can help.",
     "tiles": [
      "Would you",
      "like",
      "me",
      "to bring",
      "some boxes"
     ],
     "suffix": "?",
     "distractor": "bringing",
     "note": "“Would you like” + person + to + verb."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "Where did you buy that jacket?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "At",
     "tiles": [
      "the store",
      "downtown",
      "where",
      "my sister",
      "works"
     ],
     "suffix": ".",
     "distractor": "which",
     "note": "“Where” for a place, then statement order.",
     "alt": [
      [
       "the store",
       "where",
       "my sister",
       "works",
       "downtown"
      ]
     ]
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "Is the lab report finished?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "Not yet. It",
     "tiles": [
      "still",
      "needs",
      "to be",
      "checked",
      "by"
     ],
     "suffix": "my partner.",
     "distractor": "checking",
     "note": "Passive infinitive: needs to be + past participle."
    },
    {
     "context": {
      "speaker": "Kate",
      "text": "Why did you change your major?"
     },
     "reply": {
      "speaker": "Ali"
     },
     "prefix": "I",
     "tiles": [
      "realized",
      "that",
      "I",
      "was more",
      "interested in"
     ],
     "suffix": "economics.",
     "distractor": "interesting",
     "note": "-ed adjective for how a person feels: interested in."
    }
   ]
  },
  {
   "id": "bas-ets-4",
   "title": "ETS mix 4: Exam mix",
   "items": [
    {
     "context": {
      "speaker": "Zoe",
      "text": "The concert last night was amazing!"
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "Do you",
      "know",
      "when",
      "the band",
      "is",
      "performing",
      "again"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "Embedded question: when the band is performing."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "I’m new in this neighborhood."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "Could you",
      "tell me",
      "where",
      "the nearest",
      "pharmacy",
      "is"
     ],
     "suffix": "?",
     "distractor": null,
     "note": "Statement order inside: where the nearest pharmacy is."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "The museum has a new exhibit."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "Does",
      "anyone",
      "know",
      "if",
      "it",
      "is",
      "free"
     ],
     "suffix": "for students?",
     "distractor": "are",
     "note": "The question is “Does anyone know”; then if + it is."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "My friend got a full scholarship."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "I",
     "tiles": [
      "am",
      "curious",
      "how",
      "she",
      "managed",
      "to get"
     ],
     "suffix": "it.",
     "distractor": "did",
     "note": "“Curious how” + statement order: she managed."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "The bus schedule changed this week."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "Do you",
      "happen",
      "to know",
      "what time",
      "the last bus",
      "leaves"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "“Do you happen to know” + what time + statement order."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "Our teacher was absent today."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "Did",
      "anyone",
      "say",
      "why",
      "she",
      "was",
      "absent"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "The question is “Did anyone say”; then why she was absent."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "I need a new laptop for school."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "Have you",
      "decided",
      "which",
      "model",
      "to buy"
     ],
     "suffix": "?",
     "distractor": "buying",
     "note": "“Decided which model to buy”: wh-word + to + verb."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "The campus café closed early today."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "Lisa",
     "tiles": [
      "wanted",
      "to know",
      "if",
      "it",
      "would",
      "reopen"
     ],
     "suffix": "tomorrow.",
     "distractor": "does",
     "note": "Reported question: if + it + would."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "I’m organizing a study group."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "How many",
      "people",
      "do you",
      "expect",
      "to join"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "“How many people” stays together; then do you + expect."
    },
    {
     "context": {
      "speaker": "Zoe",
      "text": "They’re building a new dorm."
     },
     "reply": {
      "speaker": "Leo"
     },
     "prefix": "",
     "tiles": [
      "Do you",
      "know",
      "when",
      "it",
      "will be",
      "finished"
     ],
     "suffix": "?",
     "distractor": "does",
     "note": "Embedded passive question: when it will be finished."
    }
   ]
  }
 ]
};

export const retired = (task, id) => ets[task]?.find((s) => s.id === id) || before[task]?.find((s) => s.id === id) || null;
