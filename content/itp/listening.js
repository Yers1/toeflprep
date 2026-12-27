// TOEFL ITP Level 1, Section 1. Our own dialogues and talks, not from ETS.
// W = woman, M = man, N = narrator.
// partA: [skill, lines, question, correct, wrong, wrong, wrong, why]
export const PART_A = [
  ['Suggestions', 'W: I can\'t find a quiet place to study in the dorm.\nM: Have you tried the third floor of the library?', 'What does the man suggest?', 'Studying in the library', 'Moving to another dorm', 'Studying with a group', 'Taking a break from studying', '"Have you tried ...?" is a polite way to make a suggestion.'],
  ['Idioms', 'M: How was the chemistry exam?\nW: It was a piece of cake.', 'What does the woman mean?', 'The exam was very easy', 'She has not taken the exam yet', 'She did not finish the exam', 'The exam was postponed', '"A piece of cake" means something very easy.'],
  ['Negatives', 'W: I hardly recognized Tom with that beard.\nM: Neither did I.', 'What do the speakers say about Tom?', 'He looks different', 'He was not at the event', 'They have never met him', 'He should shave', '"Hardly recognized" means "almost did not recognize".'],
  ['Implied meaning', 'M: Are you coming to the concert tonight?\nW: I have a ten-page paper due in the morning.', 'What does the woman imply?', 'She will not go to the concert', 'She will be late for the concert', 'She has already finished her paper', 'She does not like music', 'She gives a reason instead of saying no.'],
  ['Wishes and conditions', 'W: Did you get tickets for the play?\nM: I would have if the line hadn\'t been so long.', 'What does the man mean?', 'He did not get tickets', 'He got tickets after a long wait', 'He will go back for tickets', 'He has already seen the play', '"I would have if ..." describes something that did not happen.'],
  ['Implied meaning', 'M: I think I left my notebook in the lecture hall.\nW: You\'d better hurry. They lock it at six.', 'What does the woman mean?', 'The man should go back soon', 'The lecture starts at six', 'She has the man\'s notebook', 'The man should buy a new notebook', '"You\'d better hurry": the hall closes at six.'],
  ['Agreement', 'W: This has been the coldest winter I can remember.\nM: You can say that again.', 'What does the man mean?', 'He agrees with the woman', 'He did not hear the woman', 'He remembers a colder winter', 'He wants the woman to repeat herself', '"You can say that again" means "I fully agree".'],
  ['Who does what', 'M: Did you fix your bicycle yourself?\nW: No, I had it repaired at the shop on Main Street.', 'What does the woman say about her bicycle?', 'Someone else repaired it', 'She repaired it herself', 'She bought it on Main Street', 'It still needs to be repaired', '"Have something repaired" means that another person does the work.'],
  ['Past habits', 'W: I\'m surprised to see you at the gym so early.\nM: I used to sleep until noon, but not anymore.', 'What does the man mean?', 'He now gets up earlier than before', 'He slept until noon today', 'He is not used to exercise', 'He goes to the gym at noon', '"Used to" describes a habit that has ended.'],
  ['Implied meaning', 'M: Do you think Professor Lane will give me an extension?\nW: I wouldn\'t count on it.', 'What does the woman imply?', 'The professor will probably say no', 'The man should ask another professor', 'The professor is not at work', 'The man has plenty of time', '"I wouldn\'t count on it" means it is unlikely.'],
  ['Offers', 'W: These boxes are heavier than they look.\nM: Here, let me get the door for you.', 'What will the man probably do?', 'Open the door', 'Carry the boxes', 'Look inside the boxes', 'Leave the room', '"Get the door" means to open it.'],
  ['Idioms', 'M: Are you and Lisa still working on the project together?\nW: Yes, but we don\'t see eye to eye on much.', 'What does the woman mean?', 'She and Lisa often disagree', 'She and Lisa rarely meet', 'She prefers to work with someone else', 'The project is finished', '"See eye to eye" means to agree.'],
  ['Time and schedule', 'W: Shouldn\'t the shuttle be here by now? It leaves at a quarter past.\nM: Only on weekdays. On Saturdays it\'s on the half hour.', 'What can be inferred from the conversation?', 'It is Saturday', 'The shuttle has already left', 'The shuttle does not run on weekends', 'It is a weekday', 'He corrects her with the Saturday time, so today must be Saturday.'],
  ['Questions as answers', 'M: Would you mind if I opened a window?\nW: Not at all.', 'What does the woman mean?', 'The man may open the window', 'She does not want the window open', 'The window is already open', 'She will open the window herself', '"Would you mind ...?" "Not at all" means "Please do".'],
  ['Phrasal verbs', 'W: Is the picnic still on for Sunday?\nM: They called it off because of the forecast.', 'What does the man say about the picnic?', 'It was canceled', 'It was moved to Saturday', 'Someone called to ask about it', 'It will be held in spite of the weather', '"Call off" means to cancel.'],
  ['Phrasal verbs', 'M: How\'s your research paper going?\nW: I\'ve run out of ideas.', 'What does the woman mean?', 'She does not know what else to write', 'She has changed her topic', 'She has finished her paper', 'She has too many ideas', '"Run out of" means to have none left.'],
  ['Comparisons', 'W: What did you think of the new cafeteria?\nM: The food\'s no better than it was in the old one.', 'What does the man mean?', 'The food has not improved', 'The new food is much better', 'He has not tried the food', 'He liked the old building more', '"No better than" means the same or worse.'],
  ['Implied meaning', 'M: I\'ll never get this program to work for my computer class.\nW: Karen took that class last year, you know.', 'What does the woman imply?', 'Karen may be able to help', 'Karen failed the class', 'The man should drop the class', 'Karen has the man\'s computer', 'She mentions Karen because Karen could help him.'],
  ['Emphasis', 'W: I just got my statistics grade. I passed!\nM: So you made it after all!', 'What had the man assumed?', 'The woman would not pass the course', 'The woman had not taken the course', 'The course was easy', 'The woman would get a high grade', '"After all" shows that he had expected the opposite.'],
  ['Wishes and conditions', 'M: The registration line goes all the way around the building.\nW: I wish I\'d signed up online.', 'What can be inferred about the woman?', 'She did not register online', 'She registered last week', 'She works in the building', 'She has no computer', '"I wish I had" is about something that did not happen.'],
  ['Requests', 'W: Could you keep an eye on my laptop while I get some coffee?\nM: Sure, take your time.', 'What does the woman ask the man to do?', 'Watch her laptop', 'Buy her some coffee', 'Repair her laptop', 'Lend her a laptop', '"Keep an eye on" means to watch and protect.'],
  ['Quantities', 'M: Were there many people at the lecture?\nW: Only a handful showed up.', 'What does the woman mean?', 'Few people attended', 'The room was full', 'Many people left early', 'She did not go to the lecture', '"A handful" is a small number, and "show up" means to come.'],
  ['Suggestions', 'W: My eyes hurt after an hour of reading.\nM: Maybe it\'s time to have them checked.', 'What does the man suggest the woman do?', 'See an eye doctor', 'Check the time', 'Read for another hour', 'Buy a different book', '"Have them checked" means to let a doctor examine her eyes.'],
  ['Idioms', 'M: You look tired. Were you up late?\nW: I was up all night with that lab report.', 'Why is the woman tired?', 'She worked all night', 'She had trouble falling asleep', 'She got up early to go to the lab', 'She went out with friends', '"Be up all night with" something means to work on it all night.'],
  ['Implied meaning', 'W: Shall we walk to the museum?\nM: In these shoes?', 'What does the man imply?', 'He would rather not walk', 'He wants to buy shoes', 'He likes the museum', 'He does not know the way', 'The short question shows that his shoes are not good for walking.'],
  ['Who does what', 'M: Has anyone told Janet about the meeting?\nW: Mark was supposed to.', 'What does the woman mean?', 'She expected Mark to tell Janet', 'She told Janet herself', 'Mark will lead the meeting', 'Janet canceled the meeting', '"Was supposed to" means it was his task. We do not know whether he did it.'],
  ['Phrasal verbs', 'W: I didn\'t expect the biology class to be so hard.\nM: Stick with it. It gets easier.', 'What does the man advise the woman to do?', 'Stay in the class', 'Change to an easier class', 'Ask for extra work', 'Study a different subject', '"Stick with it" means "do not give up".'],
  ['Negatives', 'M: I thought the lecture was fascinating.\nW: It couldn\'t have been more interesting.', 'What does the woman mean?', 'She found the lecture extremely interesting', 'She thought the lecture was boring', 'She could not attend the lecture', 'She wanted a longer lecture', '"Couldn\'t have been more" means it was at the highest level.'],
  ['Time and schedule', 'W: Is the bookstore open now?\nM: Not for another twenty minutes.', 'What does the man mean?', 'The store will open in twenty minutes', 'The store closed twenty minutes ago', 'The store closes in twenty minutes', 'The store is twenty minutes away', '"Not for another twenty minutes" means the wait is twenty minutes.'],
  ['Implied meaning', 'M: Can I borrow your notes from Tuesday\'s class?\nW: If you can read my handwriting.', 'What does the woman mean?', 'The man may use her notes', 'She did not go to class', 'She cannot find her notes', 'The man should write more clearly', 'She agrees, but warns that her handwriting is hard to read.'],
];

// longer pieces: { part, intro (narrator), lines, questions: [skill, question, correct, wrong x3, why] }
export const LONG = [
  {
    part: 'B', title: 'A conversation about a lost student ID',
    intro: 'Listen to a conversation between a student and a clerk.',
    lines: `M: Hi. I seem to have lost my student ID. Is this where I get a new one?
W: Yes, it is. When did you last have it?
M: On Monday, I think. I used it to check out a book. Then yesterday the machine at the dining hall asked for it, and it wasn't in my wallet.
W: Have you asked at the library? They keep cards for a week before they send them here.
M: I called this morning. They have two cards, but neither one is mine.
W: All right. Then I can make you a new one. There's a fee of fifteen dollars.
M: Fifteen? My roommate paid ten.
W: That was last year. It went up in September.
M: Okay. Can I pay by credit card?
W: Certainly. I'll also need to see something with your photograph on it, such as a driver's license.
M: Here you are. Will the new card take long?
W: Only about five minutes. But remember, the old card stops working as soon as I print this one. So if you find it, please bring it in, and we'll recycle it.
M: That's fine. Actually, will the money I had on the old card still be there?
W: Yes, your meal money moves over automatically. You don't have to do anything.`,
    questions: [
      ['Main idea', 'Why does the man go to the office?', 'To replace his student ID', 'To return a library book', 'To add money to his meal plan', 'To report a broken machine', 'He says at once that he lost his card and wants a new one.'],
      ['Detail', 'When did the man notice that his card was missing?', 'When he was at the dining hall', 'When he was checking out a book', 'When he called the library', 'When he paid his roommate', 'The machine at the dining hall asked for the card, and it was not in his wallet.'],
      ['Detail', 'Why is the man surprised by the fee?', 'His roommate paid less', 'New cards used to be free', 'He cannot pay by credit card', 'The library charges ten dollars', 'His roommate paid ten dollars, before the price went up in September.'],
      ['Detail', 'What does the woman say about the money on the old card?', 'It will be on the new card automatically', 'It has been spent', 'It will be returned in cash', 'It will be available in a week', '"Your meal money moves over automatically."'],
    ],
  },
  {
    part: 'B', title: 'A conversation about a field trip',
    intro: 'Listen to a conversation between two students.',
    lines: `W: Are you going on the geology field trip next weekend?
M: I'd like to, but I'm not sure I can. I work at the bookstore on Saturdays.
W: Can't somebody take your shift? It's supposed to be the best trip of the year. We're going to look at the fossils along Miller Creek.
M: I could ask Dan. He owes me a favor. How long does it last?
W: The bus leaves at seven in the morning, and we should be back by dinnertime. Professor Ruiz said to bring lunch, water, and shoes that can get wet.
M: Shoes that can get wet?
W: We'll be walking in the creek for part of the day. That's where the best fossils are, on the banks where the water has cut through the rock.
M: Do we get to keep what we find?
W: No, it's a state park. We're only allowed to take photographs. But we can use the photographs in our final reports.
M: That would help. I still don't have a topic.
W: Then you really ought to come. But let Professor Ruiz know by Wednesday. There are only thirty seats on the bus.
M: I'll call Dan tonight, and I'll write to her as soon as I know.`,
    questions: [
      ['Detail', 'Why is the man uncertain about going on the trip?', 'He usually works on Saturdays', 'He has already visited Miller Creek', 'He has to write a report', 'He does not have the right shoes', 'He works at the bookstore on Saturdays.'],
      ['Inference', 'What will the man probably ask Dan to do?', 'Work in his place', 'Go on the trip with him', 'Lend him a pair of shoes', 'Drive him to the creek', 'The woman suggests that somebody take his shift, and he answers that he could ask Dan.'],
      ['Detail', 'Why will the students need shoes that can get wet?', 'They will walk in the creek', 'Rain is expected', 'The bus stops far from the park', 'They will clean the fossils', 'They will be walking in the creek for part of the day.'],
      ['Detail', 'What are students allowed to do at the park?', 'Take photographs of fossils', 'Keep small fossils', 'Cut pieces of rock', 'Stay overnight', 'It is a state park, so they may only take photographs.'],
    ],
  },
  {
    part: 'C', title: 'A talk in a biology class',
    intro: 'Listen to a talk by a professor in a biology class.',
    lines: `W: Last time we talked about how animals survive the winter. Today I want to look more closely at hibernation, because the word is often used loosely. Many people think that a hibernating animal is simply in a long, deep sleep. In fact, the changes are far greater than those in sleep. Take the ground squirrel. During hibernation its heart, which normally beats a few hundred times a minute, may slow to only a few beats. Its body temperature drops until it is close to the temperature of the burrow around it.
W: Why does the animal do this? The answer is energy. In winter there is little food, and keeping a small body warm is expensive. By lowering its temperature, the squirrel can live for months on the fat it stored in the fall.
W: Now, what about bears? Bears also spend the winter in a den, and their hearts slow down. But their body temperature falls much less, usually by only several degrees, and they can wake up quite quickly if they are disturbed. For that reason some biologists used to call it winter sleep, but many now say that it is simply another kind of hibernation.
W: One more surprising point. Ground squirrels do not stay cold all winter. Every week or two they warm up for several hours and then cool down again. This uses a great deal of their stored fat, and we are still not certain why they do it. For Thursday, please read the article on this question, and be ready to discuss the explanations it offers.`,
    questions: [
      ['Main idea', 'What is the main topic of the talk?', 'What happens to animals during hibernation', 'How animals find food in winter', 'Why bears are dangerous when they wake up', 'How ground squirrels build burrows', 'The professor says she wants to look more closely at hibernation.'],
      ['Detail', 'According to the professor, why do ground squirrels lower their body temperature?', 'To save energy', 'To hide from other animals', 'To sleep more deeply', 'To prepare for spring', '"The answer is energy." There is little food in winter.'],
      ['Detail', 'How are bears different from ground squirrels in winter?', 'Their body temperature falls much less', 'Their hearts beat faster than in summer', 'They do not stay in one place', 'They eat throughout the winter', 'The temperature of a bear falls by only several degrees.'],
      ['Detail', 'What does the professor say scientists do not fully understand?', 'Why ground squirrels warm up during the winter', 'How ground squirrels store fat', 'When bears enter their dens', 'How cold a burrow becomes', 'Squirrels warm up every week or two, and "we are still not certain why".'],
    ],
  },
  {
    part: 'C', title: 'A talk in an art history class',
    intro: 'Listen to a talk by a professor in an art history class.',
    lines: `M: Before we look at the paintings themselves, I want to say something about paint. It may seem like a small technical matter, but it helps to explain why landscape painting changed so much in the nineteenth century.
M: For centuries, artists or their assistants ground colors by hand and combined them with oil. By the early 1800s many artists bought paint ready-made, but it was sold in small bags made from a pig's bladder. The bags often burst, and once they were opened, the paint dried out quickly. So although some painters made small oil sketches outdoors, they usually completed their large paintings inside.
M: Then, in 1841, an American painter named John Rand patented a tube made of tin. It could be closed tightly, so the paint inside stayed fresh for a long time. Now a painter could easily carry a whole range of colors into a field or down to the beach and work there for hours.
M: You can see why this mattered to the Impressionists, who wanted to record the effects of light at a particular moment. Renoir is reported to have said that without paint in tubes there would have been no Impressionism. That may be an exaggeration. The railroad, which took painters out of Paris for the day, was important too. But when you look at the slides, notice how fresh and quick the brushwork is, and think about where the artist was standing.`,
    questions: [
      ['Main idea', 'What is the talk mainly about?', 'How an invention influenced painting', 'Why the Impressionists left Paris', 'How to mix oil paint', 'The life of John Rand', 'The paint tube helps to explain why landscape painting changed.'],
      ['Detail', 'What was a problem with paint before 1841?', 'It dried out quickly', 'It could not be mixed with oil', 'It was made only in Paris', 'It contained tin', 'Once the bags were opened, the paint dried out quickly.'],
      ['Detail', 'What did painters usually do before paint tubes were available?', 'They completed large paintings indoors', 'They painted only from memory', 'They bought paint from America', 'They made their own bags for paint', 'Some made small sketches outdoors, but they usually completed their large paintings inside.'],
      ['Inference', 'Why does the professor mention the railroad?', 'It also helped artists to paint outdoors', 'It was a common subject of drawings', 'It carried paint tubes from America', 'It made Paris more crowded', 'He says it was important too, because it took painters out of Paris for the day.'],
    ],
  },
  {
    part: 'C', title: 'A talk for new students',
    intro: 'Listen to a talk by a librarian to a group of new students.',
    lines: `W: Good afternoon, and welcome to the main library. I'm Ellen Brooks, one of the reference librarians, and I'll be showing you around. The tour takes about half an hour. Before we start, let me tell you a few things that students often ask about.
W: First, borrowing. You can take out up to twenty books at a time, and you may keep them for four weeks. If nobody else has asked for a book, you can renew it online. Magazines and reference books cannot leave the building, but there are scanners on every floor, and scanning is free.
W: Second, places to work. The first floor is for group study, so conversation is fine there. The second and third floors are quiet floors. If you need a room for a group project, you can reserve one on our website up to a week ahead. They fill up fast before exams.
W: Finally, please don't be shy about asking for help. Every fall I meet students who have spent three hours looking for something that we could have found together in five minutes. You can come to the reference desk, send us a message, or make an appointment for a longer talk about a research paper.
W: Now, if you'll follow me up the stairs, we'll begin with the quiet floors, so please turn off your phones.`,
    questions: [
      ['Main idea', 'What is the purpose of the talk?', 'To introduce the library and its services', 'To train new librarians', 'To explain how to write a research paper', 'To announce changes in library hours', 'The speaker welcomes new students and explains how the library works.'],
      ['Detail', 'What does the speaker say about magazines?', 'They must stay in the library', 'They can be borrowed for four weeks', 'They are kept on the first floor', 'They can be renewed online', 'Magazines and reference books cannot leave the building.'],
      ['Inference', 'What does the speaker imply about some students?', 'They wait too long before asking for help', 'They talk too loudly on the first floor', 'They borrow too many books', 'They reserve rooms they do not use', 'They spend three hours on something that takes five minutes with help.'],
      ['What happens next', 'What will the listeners probably do next?', 'Go upstairs', 'Reserve a study room', 'Go to the reference desk', 'Scan some pages', '"If you\'ll follow me up the stairs ..."'],
    ],
  },
];
