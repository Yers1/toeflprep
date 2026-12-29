// TOEFL ITP Level 1, Section 1, Practice Test 2. Our own dialogues and talks, not from ETS.
// W = woman, M = man, N = narrator.
// partA: [skill, lines, question, correct, wrong, wrong, wrong, why]
export const PART_A = [
  ['Suggestions', 'W: I keep forgetting when my assignments are due.\nM: Why not put them all on one calendar?', 'What does the man suggest?', 'Writing the dates in one place', 'Asking for more time on each one', 'Doing the shortest assignment first', 'Buying a calendar for every class', '"Why not ...?" is a way to make a suggestion.'],
  ['Idioms', 'M: Did you buy that textbook for chemistry?\nW: The new one costs an arm and a leg, so I got a used copy.', 'What does the woman say about the new textbook?', 'It is very expensive', 'It is too heavy to carry', 'It is sold out at the store', 'It is different from the old one', '"Cost an arm and a leg" means to cost a lot of money.'],
  ['Negatives', 'W: Isn\'t this the worst parking you\'ve ever seen?\nM: I\'ve never seen worse.', 'What does the man mean?', 'He thinks the parking is very bad', 'He thinks the parking has improved', 'He has not seen the parking lot', 'He cannot say where he parked', '"I\'ve never seen worse" means that this is the worst parking he has seen.'],
  ['Implied meaning', 'M: Do you want to order a pizza?\nW: I just finished a huge bowl of soup.', 'What does the woman imply?', 'She is not hungry now', 'She wants soup with the pizza', 'She has already ordered a pizza', 'She does not know how to cook', 'She has just eaten, so she does not want the pizza.'],
  ['Wishes and conditions', 'W: You missed a great game last night.\nM: I\'d have gone if I hadn\'t had to work.', 'What does the man mean?', 'He was not able to attend the game', 'He went to the game after work', 'He did not want to see the game', 'He worked at the game last night', '"I would have gone if ..." describes something that did not happen.'],
  ['Implied meaning', 'M: I\'m going to walk over to the lab now.\nW: You might want to take an umbrella.', 'What does the woman imply?', 'It may rain soon', 'The lab is closed', 'The man has her umbrella', 'The walk is very long', 'An umbrella is useful when it rains or is going to rain.'],
  ['Agreement', 'W: That review session was really useful.\nM: I couldn\'t agree more.', 'What does the man mean?', 'He also found the session helpful', 'He does not agree with the woman', 'He wishes the session had been longer', 'He did not go to the review session', '"I couldn\'t agree more" means "I agree completely".'],
  ['Who does what', 'M: Your hair looks different. Did you cut it yourself?\nW: No, I had my roommate do it.', 'What does the woman say?', 'Her roommate cut her hair', 'She cut her roommate\'s hair', 'She cut her own hair', 'A barber cut her hair', '"Have someone do something" means that another person does it for you.'],
  ['Past habits', 'W: You\'re drinking tea? I thought you loved coffee.\nM: I used to have four cups a day. Then I started sleeping badly.', 'What can be inferred about the man?', 'He drinks less coffee than before', 'He never liked the taste of coffee', 'He drinks four cups of tea a day', 'He still has coffee every night', '"Used to" describes a habit that has ended.'],
  ['Implied meaning', 'M: Is Professor Ito strict about late homework?\nW: Ask Jenny. She handed hers in one hour late and got a zero.', 'What does the woman imply?', 'The professor does not accept late work', 'Jenny can help the man with his homework', 'The professor gives students extra time', 'Jenny usually forgets to do her homework', 'The example of Jenny shows that the professor is strict.'],
  ['Offers', 'W: I can\'t get this projector to work, and class starts in five minutes.\nM: Let me have a look at it.', 'What will the man probably do?', 'Try to fix the projector', 'Cancel the class', 'Show the woman a film', 'Look for another classroom', '"Let me have a look at it" is an offer to check the problem.'],
  ['Idioms', 'M: What\'s the name of the man who teaches the pottery class?\nW: Oh, it\'s on the tip of my tongue.', 'What does the woman mean?', 'She knows the name but cannot recall it', 'She has never heard the name before', 'She does not want to say the name', 'She finds the name hard to pronounce', '"On the tip of my tongue" means that you almost remember something.'],
  ['Time and schedule', 'W: The movie starts at seven, doesn\'t it?\nM: It used to, but they changed it. Now it starts half an hour later.', 'What time does the movie start now?', 'At seven thirty', 'At six thirty', 'At seven o\'clock', 'At eight o\'clock', 'Half an hour later than seven is seven thirty.'],
  ['Questions as answers', 'M: Are you going to the career fair on Friday?\nW: Would I miss a chance like that?', 'What does the woman mean?', 'She will certainly go to the fair', 'She will probably miss the fair', 'She does not know about the fair', 'She wants the man to go instead', 'The question is not a real question: it means "Of course I will not miss it".'],
  ['Phrasal verbs', 'W: Have you filled out the housing form yet?\nM: I\'ll do it as soon as I find a pen.', 'What will the man do?', 'Complete the form', 'Look for a new room', 'Return the form to the woman', 'Lend the woman a pen', '"Fill out" a form means to write the needed information on it.'],
  ['Phrasal verbs', 'M: I was sick all last week, and now I have three chapters to read.\nW: You\'ll catch up over the weekend.', 'What does the woman mean?', 'The man will manage to do the missed work', 'The man will get sick again this weekend', 'The man should ask for an easier class', 'The man will have three more chapters', '"Catch up" means to do the work that you missed.'],
  ['Comparisons', 'W: How was the second half of the lecture?\nM: It wasn\'t nearly as dull as the first.', 'What does the man say about the second half?', 'It was more interesting than the first', 'It was even duller than the first', 'It was about the same as the first', 'It was much shorter than the first', '"Not nearly as dull as" means far less dull.'],
  ['Implied meaning', 'M: Can you help me move my desk on Saturday?\nW: My parents are visiting this weekend.', 'What does the woman imply?', 'She will probably not be able to help', 'Her parents will move the desk', 'She will help the man on Saturday', 'She wants the man to meet her parents', 'She gives a reason why she is busy instead of saying no.'],
  ['Emphasis', 'W: I hear Carlos got the lead role in the musical.\nM: Carlos? He can actually sing?', 'What had the man assumed?', 'Carlos was not able to sing', 'Carlos was not in the musical', 'Carlos had sung in many shows', 'Carlos would get the lead role', 'The stress on "can" shows surprise: he did not think that Carlos could sing.'],
  ['Wishes and conditions', 'M: The bakery ran out of bagels again.\nW: If only we\'d come a little earlier.', 'What does the woman mean?', 'They arrived too late to get bagels', 'They arrived before the bakery opened', 'She does not really like bagels', 'They should try a different bakery', '"If only we had come earlier" is about something that did not happen.'],
  ['Requests', 'W: Would you mind saving me a seat at the talk? My class ends late.\nM: No problem.', 'What does the woman ask the man to do?', 'Keep a place for her', 'Take notes for her', 'Wait outside her classroom', 'Give her his own ticket', '"Save someone a seat" means to keep a place for that person.'],
  ['Quantities', 'M: How many people signed up for the hiking trip?\nW: More than we have room for in the van.', 'What does the woman mean?', 'Not everyone can ride in the van', 'There are many empty seats in the van', 'The trip has too few people to go', 'The van has not arrived yet', 'More people than there is room for means that some will not fit.'],
  ['Suggestions', 'W: My roommate plays loud music while I\'m trying to study.\nM: Have you thought about just telling her it bothers you?', 'What does the man suggest the woman do?', 'Talk to her roommate', 'Find a new roommate', 'Study with some music on', 'Buy a pair of earplugs', '"Have you thought about ...?" introduces a suggestion.'],
  ['Idioms', 'M: Do you want to see a movie tonight?\nW: I can\'t. I have to hit the books.', 'What will the woman probably do tonight?', 'Study for her classes', 'Return some library books', 'Watch a film at home', 'Go to the bookstore', '"Hit the books" means to study.'],
  ['Implied meaning', 'W: Did you enjoy the restaurant that Mike recommended?\nM: Let\'s just say I stopped for a sandwich on the way home.', 'What does the man imply?', 'The meal there was not satisfying', 'He ordered a sandwich at the restaurant', 'He could not find the restaurant', 'Mike joined him for dinner', 'He was still hungry after the meal, so he did not enjoy it much.'],
  ['Who does what', 'M: Did Sara send the invitations?\nW: She was going to, but Ben beat her to it.', 'Who sent the invitations?', 'Ben', 'Sara', 'The woman', 'Sara and Ben together', '"Beat someone to it" means to do something before another person can.'],
  ['Phrasal verbs', 'W: These equations make no sense to me.\nM: Give it a minute. You\'ll figure them out.', 'What does the man mean?', 'She will understand them before long', 'The woman should skip the equations', 'He will solve the equations for her', 'The equations are written incorrectly', '"Figure out" means to come to understand something.'],
  ['Negatives', 'M: Nobody told me the gym would be closed today.\nW: Nobody told me either.', 'What does the woman mean?', 'She did not know about the closing', 'She told the man about the gym', 'She heard the news from someone else', 'She thinks the gym is open today', '"Nobody told me either" means that she was not informed, just like the man.'],
  ['Time and schedule', 'W: Can we meet right after your two o\'clock class?\nM: I have to be at work by three thirty, and it\'s a half-hour ride.', 'What can be inferred about the man?', 'He must leave for work by three', 'He finishes work at three thirty', 'His class begins at three o\'clock', 'He has no time to go to class', 'The ride takes half an hour, so he has to leave at three at the latest.'],
  ['Implied meaning', 'M: Have you seen the line at the coffee stand?\nW: There\'s a machine on the second floor.', 'What does the woman suggest by her remark?', 'He can get coffee somewhere quicker', 'The man should repair the coffee machine', 'The coffee stand has moved upstairs', 'She has not seen the coffee stand', 'She points to another place to get coffee.'],
];

// longer pieces: { part, intro (narrator), lines, questions: [skill, question, correct, wrong x3, why] }
export const LONG = [
  {
    part: 'B', title: 'A conversation about a parking permit',
    intro: 'Listen to a conversation between a student and an employee at a campus parking office.',
    lines: `W: Hello. I need to ask about a ticket I found on my windshield this morning.
M: Sure. Do you have it with you?
W: Here it is. It says I parked without a permit, but I paid for one two weeks ago.
M: Let me check your name in the computer. Yes, you did pay. Did you put the sticker on your car?
W: What sticker? I got an email receipt, and I thought that was all I needed.
M: No, we mail you a sticker, and it has to go in the lower corner of the back window. The officers can't see your receipt from outside.
W: Nothing has come in the mail yet.
M: What address did you give us?
W: Oak Hall, room twenty.
M: Here it says room two. That explains it. The sticker probably went to the wrong door.
W: So do I still have to pay the fine?
M: No. Since our records show that you paid on time, I can cancel the ticket. But you'll need to fill out this short appeal form, so we have it in writing.
W: And what about tomorrow? I don't want another ticket.
M: I'll correct the address and mail you a new sticker. Until then, I'll print you a temporary pass. Put it on your dashboard, where it can be seen. It's good for ten days, and your new sticker should arrive before then.
W: Great. Should I go and ask the person in room two about the old one?
M: If you like. If you find it, use it, and there's no need to wait for the new one.`,
    questions: [
      ['Main idea', 'Why does the woman go to the parking office?', 'To ask about a ticket she received', 'To pay for a new parking permit', 'To report that her car was damaged', 'To change the car on her permit', 'She begins by saying that she found a ticket on her windshield.'],
      ['Detail', 'Why did the woman not receive the sticker?', 'It was sent to the wrong room', 'She had not paid for it in time', 'It was sent to her by email', 'The office had run out of stickers', 'The records show room two, but she lives in room twenty.'],
      ['Detail', 'What must the woman do to have the ticket canceled?', 'Complete a short form', 'Pay part of the fine', 'Show her email receipt to an officer', 'Bring her car to the office', 'The man says she needs to fill out an appeal form.'],
      ['Detail', 'How long can the woman use the temporary pass?', 'For ten days', 'For one day', 'For two weeks', 'For a whole month', 'He says that the pass is good for ten days.'],
    ],
  },
  {
    part: 'B', title: 'A conversation about a photography contest',
    intro: 'Listen to a conversation between two students.',
    lines: `M: Did you see the poster about the photography contest? You should enter.
W: Me? I only take pictures with my phone.
M: That's allowed. I read the rules. You can use any kind of camera, but the picture has to be taken on campus.
W: Well, I do have one of the old clock tower in the fog. I took it on my way to an early class.
M: I remember that one. It's really good. The theme this year is "morning," so it fits perfectly.
W: What do the winners get?
M: The first prize is a hundred and fifty dollars, and the twelve best pictures will be printed in next year's calendar.
W: I'd like to see my picture in the calendar more than I'd like the money. When is the deadline?
M: This Friday at noon. You send it through the art department's website.
W: There's one problem. My friend Amy is in that picture. She's walking toward the tower with her red scarf on.
M: Then you need her permission. The rules say that anyone who can be recognized has to sign a form.
W: She's in my history class this afternoon. I'll ask her then.
M: Good. And don't make too many changes to the photo. You may brighten it or crop it, but you can't add or remove anything.
W: I wouldn't even know how. All right, I'll print the form at the library before class.`,
    questions: [
      ['Detail', 'Why does the woman first hesitate to enter the contest?', 'She uses only her phone to take pictures', 'She has no pictures of the campus', 'She does not have time before Friday', 'She did not see the poster about it', 'She says that she only takes pictures with her phone.'],
      ['Detail', 'What does the woman hope for most?', 'Seeing her picture in a calendar', 'Winning a hundred and fifty dollars', 'Getting a new camera', 'Showing her work at the art department', 'She would like the calendar more than the money.'],
      ['Detail', 'What is Amy doing in the photograph?', 'Walking toward the tower', 'Sitting under the tower', 'Waiting outside a classroom', 'Taking a picture of the fog', 'The woman says that Amy is walking toward the tower with her red scarf on.'],
      ['What happens next', 'What will the woman probably do before her history class?', 'Print a form at the library', 'Take a new picture of the tower', 'Send her picture to the website', 'Read the rules on the poster', 'She says she will print the form at the library before class.'],
    ],
  },
  {
    part: 'C', title: 'A talk in a geology class',
    intro: 'Listen to a talk by a professor in a geology class.',
    lines: `W: When you picture how a cave forms, you may imagine a river rushing through rock and wearing it away. That does happen, but many of the largest caves begin much more quietly, with rainwater.
W: As rain falls through the air, and especially as it soaks down through the soil, it picks up carbon dioxide. This turns it into a weak acid. It is far too weak to hurt your skin, but it can slowly dissolve limestone. The water finds tiny cracks in the rock and seeps into them. Over many thousands of years, the cracks widen into passages, and a few passages grow into rooms bigger than our gym.
W: Now, the decorations that people love to photograph, like the ones in this picture taken by one of last year's students, come later, after the water level has dropped and the cave is filled with air. A drop of water comes through the ceiling carrying dissolved minerals. Inside the cave, it releases some of its carbon dioxide, and it can no longer hold all of those minerals. So it leaves a tiny ring of stone behind. Drop after drop, the ring becomes a hanging shape called a stalactite. Where the drops hit the floor, another shape builds upward. That one is a stalagmite.
W: These shapes grow extremely slowly, which is why guides ask visitors not to touch them. A piece that breaks off will not grow back in your lifetime. Next week we'll visit a cave. Please bring a sweater, because it stays cool down there all year.`,
    questions: [
      ['Main idea', 'What is the talk mainly about?', 'How caves and their stone shapes form', 'How rivers cut through mountain rock', 'Where the largest caves can be found', 'Why limestone is used in buildings', 'The professor explains how caves form and then how the shapes inside them grow.'],
      ['Detail', 'What does the professor compare the size of some cave rooms to?', 'The university gym', 'This lecture hall', 'The main library', 'A football stadium', 'She says that a few passages grow into rooms bigger than the gym.'],
      ['Detail', 'Who took the picture that the professor shows?', 'A student from last year', 'The professor herself', 'A guide at the cave', 'A park scientist', 'She says it was taken by one of last year\'s students.'],
      ['Detail', 'What are the students told to bring next week?', 'A warm sweater', 'A bright flashlight', 'A small camera', 'A pair of boots', 'She tells them to bring a sweater, because the cave stays cool.'],
    ],
  },
  {
    part: 'C', title: 'A talk in an architecture class',
    intro: 'Listen to a talk by a professor in an architecture class.',
    lines: `M: We've been talking about why city buildings stayed fairly low for so long. One reason is simple. People did not want to climb stairs. In many buildings the upper floors were the cheapest to rent, because getting to them was so tiring.
M: Lifting machines already existed. They were used in factories and warehouses to raise heavy goods. But they hung from ropes, and if a rope broke, the platform fell. Few people wanted to ride on one.
M: In the middle of the nineteenth century, an American mechanic named Elisha Otis built a safety device. If the rope broke, a spring pushed metal teeth into the guide rails on both sides, and the platform stopped. To convince the public, he gave a famous demonstration at an exhibition in New York. The picture I have here comes from an old newspaper. He stood on the platform, high above the crowd, and had the rope cut. The platform dropped only a little and held.
M: Soon a store in New York installed one for passengers. Over the following decades, as builders also began to use metal frames, buildings could rise much higher than before. And rents changed. The top floors, once the cheapest, became some of the most expensive, because they offered light, quiet, and a view. So when we look at a tall building next week, remember that it is not only a matter of strong materials. People also had to be willing to go up.`,
    questions: [
      ['Main idea', 'What is the main point of the talk?', 'A safety device helped make tall buildings practical', 'Metal frames were the reason buildings grew taller', 'Factories in New York needed better lifting machines', 'Rents in large cities have stayed very high', 'Otis\'s device made people willing to ride up, and this helped buildings rise.'],
      ['Detail', 'What does the professor say about upper floors in the past?', 'They cost less to rent than lower floors', 'They were used to store heavy goods', 'They had the best light and were costly', 'They could be reached only by ropes', 'The upper floors were the cheapest because climbing to them was tiring.'],
      ['Detail', 'Where does the professor\'s picture of the demonstration come from?', 'An old newspaper', 'A museum catalog', 'A history textbook', 'A company website', 'He says that the picture comes from an old newspaper.'],
      ['What happens next', 'What will the class probably do next week?', 'Examine a tall building', 'Build a model of an elevator', 'Visit a factory in New York', 'Compare rents in two cities', 'The professor says, "when we look at a tall building next week".'],
    ],
  },
  {
    part: 'C', title: 'A talk at a recreation center',
    intro: 'Listen to a talk by a staff member at a university recreation center.',
    lines: `W: Hi, everyone, and thanks for coming. My name is Dana, and I help run the recreation center. Before you start using it, I'd like to go over a few things.
W: First, getting in. You don't need to join or pay anything extra, because the fee is already part of your tuition. Just bring your student card and show it at the front desk. You can also bring one guest, but guests pay five dollars a visit.
W: Second, the pool. It's open every morning from six to nine for people who want to swim laps. In the afternoons the swim team uses it on Mondays and Wednesdays, so on those two days it's closed to everyone else after three.
W: Third, classes. We offer yoga, dance, and several others. They're free, but each room holds only twenty-five people. You have to reserve a place on our website, and you can do that starting one day before the class. If you can't come, please cancel, so that someone on the waiting list can take your spot.
W: Finally, equipment. You can borrow balls and rackets at the desk at no charge. Lockers are free for the day, but you need to bring your own lock. Anything left in a locker overnight is removed.
W: Now let's take a walk around. We'll start at the pool, so watch your step, since the floor there can be slippery.`,
    questions: [
      ['Main idea', 'What is the purpose of the talk?', 'To explain how to use the center', 'To describe changes at the center', 'To announce a rise in the center\'s fees', 'To ask students to help run the center', 'The speaker goes over entry, the pool, classes and equipment for new users.'],
      ['Detail', 'What does the speaker say about the cost of using the center?', 'It is part of the students\' tuition', 'Students pay five dollars for each visit', 'Guests can come in without paying', 'Classes cost more than the pool', 'The fee is part of tuition. Only guests pay at the door.'],
      ['Detail', 'When is the pool closed to most students?', 'On two afternoons a week', 'Every morning before nine', 'All day on Mondays', 'During the yoga classes', 'On Mondays and Wednesdays the swim team has it after three.'],
      ['What happens next', 'What will the listeners probably do next?', 'Walk to the pool', 'Reserve a place in a class', 'Borrow a racket at the desk', 'Put their things in lockers', 'She says they will start the walk at the pool.'],
    ],
  },
];
