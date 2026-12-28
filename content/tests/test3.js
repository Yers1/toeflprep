// Practice Test 3 — original content in the January 2026 format.

const mc = (q, choices, answer, explanation) => ({ q, choices, answer, explanation });
const say = (speaker, text) => ({ speaker, text });
const resp = (speaker, prompt, choices, answer, explanation) => ({ speaker, prompt, choices, answer, explanation });
const bas = (speaker, text, reply, prefix, tiles, suffix, distractor, note, alt) =>
  ({ context: { speaker, text }, reply: { speaker: reply }, prefix, tiles, suffix, distractor, note, ...(alt ? { alt } : {}) });

export default {
  id: 'pt3',
  title: 'Practice Test 3',
  description: 'One more full test for the last weeks. Topics: railway time, geckos, things we make ourselves, the Moon and three-minute songs.',

  // ------------------------------------------------------------ READING --
  reading: {
    m1: [
      { task: 'reading_ctw', item: { id: 'pt3-r-ctw1', title: 'Keeping food fresh', text: 'People have kept food from spoiling in simple ways for thousands of years. Drying is probably the oldest method, because sun and wind are free and take away the water that bacteria need to grow. Salt works in a similar way, drawing moisture out of meat and fish. Later, people learned to store vegetables in vinegar, whose acid stops many harmful organisms. These methods allowed families to save part of a good harvest and eat safely through the winter.' } },
      { task: 'reading_daily', item: {
        id: 'pt3-r-d1', format: 'schedule', title: 'Pottery studio — open hours this month',
        text: 'Monday      3:00–8:00    All members\nTuesday     3:00–8:00    All members\nWednesday   CLOSED (kiln in use)\nThursday    5:00–9:00    Beginners only, teacher present\nSaturday    11:00–4:00   All members and guests\n\nClay is sold at the front desk. Finished pieces are kept for two weeks, then recycled.',
        questions: [
          mc('On which day may a member bring a friend who has not joined the studio?', ['Monday', 'Tuesday', 'Thursday', 'Saturday'], 3, 'Only Saturday is open to “all members and guests”.'),
          mc('What should members do with their finished pieces?', ['Leave them with the teacher on Thursday', 'Collect them within two weeks', 'Sell them at the front desk', 'Bring them back on Wednesday'], 1, 'Pieces “are kept for two weeks, then recycled”, so they must be collected before that.'),
        ],
      } },
      { task: 'reading_daily', item: {
        id: 'pt3-r-d2', format: 'email',
        meta: { from: 'Language Exchange Program', to: 'New participants', subject: 'Your conversation partner' },
        text: 'Dear participants,\n\nThank you for joining the language exchange. By this Friday, you will receive the name and email address of your conversation partner. Please write to your partner first; do not wait to be contacted.\n\nPairs should meet for one hour a week and divide the time equally between the two languages. Where you meet is up to you, but the lounge in Weaver Hall is reserved for us every afternoon until 5.\n\nIf you have not heard back from your partner after three days, let us know and we will find you someone else.',
        questions: [
          mc('What is the main purpose of the email?', ['To invite students to apply for a program', 'To introduce two students to each other', 'To announce that a lounge has been reserved for language classes', 'To explain how a program will work'], 3, 'The readers have already joined; the email tells them what will happen and what to do.'),
          mc('How should partners use their weekly hour?', ['They should spend half of it on each language', 'They should speak only the language they are learning', 'They should change languages every week', 'They should use it to prepare for language classes'], 0, 'They should “divide the time equally between the two languages”.'),
          mc('In what situation should a participant contact the program?', ['When the lounge in Weaver Hall is full', 'When a pair wants to meet somewhere else', 'When a partner does not answer for three days', 'When a partner speaks the language too well'], 2, 'If there is no answer “after three days, let us know”. Pairs may choose the meeting place themselves.'),
        ],
      } },
      { task: 'reading_academic', item: {
        id: 'pt3-r-a1', title: 'How railways changed time',
        text: 'For most of history, every town kept its own time. Noon was simply the moment when the sun stood highest, so a clock in Bristol ran about ten minutes behind one in London, more than a hundred miles to the east. As long as people traveled on foot or by horse, such gaps went unnoticed. The railway changed this. Trains moved fast enough to expose the difference, and a timetable based on dozens of local times was baffling to passengers and risky for companies whose trains shared a single track. In 1840, Britain’s Great Western Railway told its stations to follow London time, and other lines gradually did the same. Not every town gave up its own time at once. In Bristol, an additional minute hand was fitted to a public clock so that it could show local and London time together. In North America, where distances were far greater, one time for the whole continent was impractical. The railroads there divided the land into zones, each an hour apart, and switched to the new system on a single day in November 1883. No government had ordered them to do so. The US Congress made the zones law only in 1918, long after many cities had begun to set their clocks by them.',
        questions: [
          { ...mc('What is the passage mainly about?', ['How the spread of railways led to shared systems of time', 'Why early trains in Britain were often late and unsafe', 'How clocks became more accurate in the nineteenth century', 'Why the US Congress wanted to control the railroads'], 0, 'The passage moves from local time to the problem trains created and then to railway time in Britain and time zones in North America.'), type: 'main' },
          { ...mc('According to the passage, why did differences between local times cause few problems before the railway?', ['Most towns used the time of the nearest large city', 'People did not travel fast enough to notice them', 'Very few people owned a watch or a clock', 'Travelers changed their watches at every town'], 1, '“As long as people traveled on foot or by horse, such gaps went unnoticed.”'), type: 'detail' },
          { ...mc('The word "baffling" in the passage is closest in meaning to', ['boring', 'expensive', 'helpful', 'confusing'], 3, 'A timetable based on “dozens of local times” would puzzle passengers: baffling = very confusing.'), type: 'vocab' },
          { ...mc('What can be inferred about time zones in the United States between 1883 and 1918?', ['They were used only by railroad workers and passengers', 'They were ignored by most large cities outside the East', 'They were in use without being required by national law', 'They were changed several times by Congress'], 2, 'The railroads introduced the zones in 1883, many cities followed them, and Congress “made the zones law only in 1918”.'), type: 'inference' },
          { ...mc('Why does the author mention the clock with an additional minute hand?', ['To describe an invention that made trains safer', 'To show that local time did not disappear immediately', 'To prove that Bristol was the first city to use London time', 'To explain how noon was measured in different towns'], 1, 'The clock illustrates the sentence before it: “Not every town gave up its own time at once.”'), type: 'purpose' },
        ],
      } },
    ],

    hard: [
      { task: 'reading_ctw', item: { id: 'pt3-r-ctw2', title: 'The shipping container', text: 'The steel shipping container is among the least admired inventions of the twentieth century. Before it appeared, crews loaded ships largely by hand, moving thousands of separate crates, barrels and sacks. A vessel could remain in port for days while its cargo was handled. In 1956, the owner of an American trucking company sent fifty-eight metal boxes by sea from New Jersey to Texas. Because each box could be lifted straight onto a truck, loading costs fell dramatically, and distant factories gained access to foreign markets.' } },
      { task: 'reading_daily', item: {
        id: 'pt3-r-d3', format: 'notice', title: 'Borrow seeds from the campus greenhouse',
        text: 'The greenhouse now runs a seed library. Anyone with a university card may take up to five packets each spring, free of charge.\n\nThere is no fine and nothing to return in summer. We only ask that, if your plants do well, you save some of their seeds and bring them back in the fall, dried and labeled with the plant’s name and the year.\n\nNew to gardening? Start with beans or lettuce, which are marked with a green dot. Packets with a red dot are for more experienced gardeners, and the seeds of these plants are harder to save.\n\nPlease do not bring seeds bought in shops: we cannot tell how they were grown.',
        questions: [
          mc('What are borrowers asked to do in the fall?', ['Pay for any packets they did not use', 'Bring back seeds from the plants they grew', 'Return the empty packets with new labels', 'Buy seeds to replace the ones they took'], 1, 'If the plants do well, borrowers should “save some of their seeds and bring them back in the fall”.'),
          mc('What is indicated about packets with a red dot?', ['They cost more than other packets', 'They can be taken only in the fall', 'They contain seeds bought in shops', 'They are not recommended for beginners'], 3, 'They “are for more experienced gardeners”; new gardeners should start with the green dot.'),
          mc('Why does the library refuse seeds from shops?', ['It is not known how they were grown', 'They are usually too old to be planted', 'They are too expensive to replace', 'Their packets have no labels'], 0, '“We cannot tell how they were grown.”'),
        ],
      } },
      { task: 'reading_academic', item: {
        id: 'pt3-r-a2', title: 'How geckos hold on and let go',
        text: 'Geckos can run up a pane of glass and hang from a ceiling by a single toe, yet their feet produce no glue. For many years, some researchers suspected that a thin film of moisture held the animal in place. Close study pointed to another answer. The underside of each toe carries ridges covered with microscopic hairs, and every hair divides at its end into hundreds of even finer tips. These tips are so small that they can come extremely close to a surface, following irregularities that the eye cannot see. At such short range, weak electrical attractions arise between the molecules of the foot and those of the wall. A single attraction of this kind is negligible, but with around a billion tips on each foot, the total is far greater than the animal needs to support its weight. Holding on, then, is easy; the greater puzzle is how a gecko lets go. The hairs grip only when they are pressed down and pulled slightly in one direction. When the animal curls its toes upward, the angle between hair and wall widens, and the hairs detach a few at a time, with little effort. Dirt is less of a problem than might be expected, because particles tend to cling to the wall more strongly than to the foot and are left behind after several steps. Engineers have copied this design to make adhesives that can be removed and used again.',
        questions: [
          { ...mc('According to the passage, what is true of the hairs on a gecko’s toes?', ['They release a thin film of moisture', 'They point in several different directions', 'They grow back after they are pulled from a wall', 'They split into much finer tips'], 3, '“Every hair divides at its end into hundreds of even finer tips.”'), type: 'detail' },
          { ...mc('The word "negligible" in the passage is closest in meaning to', ['unusual', 'extremely small', 'temporary', 'hard to explain'], 1, 'One attraction is “negligible, but” a billion together are strong: negligible = too small to matter.'), type: 'vocab' },
          { ...mc('What can be inferred about a gecko that is hanging from a ceiling?', ['It must keep its toes curled upward', 'It is using only part of the grip its feet could provide', 'It would fall if any dirt reached its feet', 'It has to move its feet often in order to stay attached'], 1, 'The total attraction “is far greater than the animal needs to support its weight”, so some of it is spare. Curling the toes upward makes the hairs detach.'), type: 'inference' },
          { ...mc('According to the passage, all of the following help explain how a gecko climbs EXCEPT:', ['tips that come very close to a surface', 'attractions between molecules', 'a layer of moisture under the toes', 'hairs that hold when pulled in one direction'], 2, 'Moisture is the earlier idea that close study replaced; the other three are part of the explanation.'), type: 'except' },
          { ...mc('What is indicated about dirt on a gecko’s foot?', ['It is attracted to the wall more than to the foot', 'It makes the hairs split into finer tips', 'It is removed when the animal licks its toes', 'It has prevented engineers from copying the design'], 0, 'Particles “tend to cling to the wall more strongly than to the foot and are left behind”.'), type: 'inference' },
        ],
      } },
      { task: 'reading_academic', item: {
        id: 'pt3-r-a3', title: 'The value of making things',
        text: 'People tend to value an object more highly when they have had a hand in making it. [A] Researchers have named this tendency the IKEA effect, after the Swedish company whose furniture customers put together at home. In one series of experiments, participants assembled plain storage boxes, folded paper animals, or built small models from plastic bricks. They were then asked how much they would pay to keep the results. [B] Builders generally offered more than people who were shown items made by someone else. Those who had folded paper animals even regarded their clumsy work as nearly equal to that of experts. [C] Outside observers did not agree. [D] It might seem that people are simply putting a price on their time, but that is not the whole story. When participants were stopped before the last steps, or when what they had built was taken apart, the extra value largely vanished. Completion, it appears, is essential: a finished object offers tangible proof that its maker is competent. The finding has practical consequences. A company that lets customers do a little of the work may save on labor and please its buyers at the same time. For managers, there is also a warning. Teams that have labored over a project may go on defending it long after outsiders have recognized that it is failing.',
        questions: [
          { ...mc('What is the passage mainly about?', ['How a Swedish company became successful around the world', 'Why experts and beginners judge handmade objects differently', 'A tendency to overvalue one’s own work, and when it appears', 'Methods that managers use to help teams finish projects'], 2, 'The passage names the effect, gives evidence, explains when it disappears and draws practical lessons.'), type: 'main' },
          { q: 'There are four locations in the passage that indicate where the following sentence could be added. Where would the sentence best fit?', insert: 'To them, the same creations were worth very little.', choices: ['Location A', 'Location B', 'Location C', 'Location D'], answer: 3, fixed: true, type: 'insert', explanation: '“Them” must be the outside observers, and “the same creations” are the clumsy paper animals just described. At A no creations have been mentioned; at B the sentence would contradict the builders’ high offers; at C “them” would refer to the folders or the experts, and the next sentence already introduces the observers’ different view.' },
          { ...mc('The word "tangible" in the passage is closest in meaning to', ['concrete', 'surprising', 'final', 'expensive'], 0, 'A finished object is proof that can be seen and touched: tangible = concrete, real.'), type: 'vocab' },
          { ...mc('Why does the author mention participants who were stopped before the last steps?', ['To explain why some models were harder to build than others', 'To suggest that the experiments were badly planned', 'To show that finishing an object matters, not just working on it', 'To compare the skills of beginners with those of experts'], 2, 'Their extra value “largely vanished”, which supports “Completion, it appears, is essential”: the time they had already put in was not enough.'), type: 'purpose' },
          { ...mc('What can be inferred about teams that have worked hard on a project?', ['They usually finish it sooner than outsiders expect', 'They may be poor judges of whether it should continue', 'They prefer projects that customers can complete themselves', 'They value the opinions of outsiders more than their own'], 1, 'They “may go on defending it long after outsiders have recognized that it is failing”.'), type: 'inference' },
        ],
      } },
    ],

    easy: [
      { task: 'reading_ctw', item: { id: 'pt3-r-ctw3', title: 'Lighthouses', text: 'Lighthouses have guided ships for more than two thousand years. The first ones used open fires that burned at the top of a tower. Later, keepers lived in the building and took care of oil lamps every night. Today many lighthouses work without people, and their electric lights switch on by themselves. Sailors now have digital maps and satellites, but a strong light on a dark coast is still a welcome sight.' } },
      { task: 'reading_daily', item: {
        id: 'pt3-r-d4', format: 'poster', title: 'Choir looking for singers',
        text: 'The Lakeside Student Choir needs new voices!\nNo experience needed. You do not have to read music.\nPractice: Tuesdays, 6:30 p.m., Room 12, Arts Building.\nCome and listen first, or just join in.',
        questions: [
          mc('Who can join the choir?', ['Students who pass a singing test', 'People who have never sung in a choir', 'Only people who are able to read music', 'Only people who sang in it last year'], 1, '“No experience needed.”'),
          mc('What can a new person do at the first practice?', ['Buy a ticket', 'Take a music test', 'Choose the songs', 'Only listen'], 3, '“Come and listen first, or just join in.”'),
        ],
      } },
      { task: 'reading_daily', item: {
        id: 'pt3-r-d5', format: 'text', title: 'Text message',
        text: 'Hi Omar, this is Bella from Sweet Corner. Your birthday cake is ready, but we made a small mistake: it has strawberries, not cherries. You can have it for half price today, or we can make a new one by noon tomorrow. Please call me before 5 and tell me which you prefer.',
        questions: [
          mc('What is wrong with the cake?', ['It is too small', 'It has the wrong fruit', 'It has the wrong name on it', 'It is not ready'], 1, 'It has “strawberries, not cherries”.'),
          mc('What will happen if Omar takes the cake today?', ['He will pay less', 'He will get a second cake', 'He will wait until noon', 'He will get it for free'], 0, 'He can have it “for half price today”.'),
          mc('What should Omar do before 5?', ['Pick up some cherries', 'Send a photo', 'Pay for the cake', 'Phone the shop'], 3, '“Please call me before 5.”'),
        ],
      } },
      { task: 'reading_daily', item: {
        id: 'pt3-r-d6', format: 'receipt', title: 'Harbor Museum — receipt',
        text: '2 student tickets ........ $12.00\n1 audio guide ........ $4.00\n1 postcard ........ $1.50\n-----------------------------\nTotal ........ $17.50\nPaid by card.\nKeep this receipt: show it at the café today for a free cup of tea.',
        questions: [
          mc('How many people are visiting the museum?', ['One', 'Two', 'Three', 'Four'], 1, 'Two student tickets were bought.'),
          mc('How much does one student ticket cost?', ['$4.00', '$6.00', '$12.00', '$17.50'], 1, 'Two tickets cost $12.00, so one costs $6.00.'),
          mc('How can the visitors get free tea?', ['By buying a postcard', 'By paying by card', 'By showing the receipt', 'By returning the audio guide'], 2, '“Show it at the café today for a free cup of tea.”'),
        ],
      } },
      { task: 'reading_academic', item: {
        id: 'pt3-r-a4', title: 'Why popcorn pops',
        text: 'Popcorn is a very old snack, but only one kind of corn pops really well. The secret lies in the structure of its seeds, which are called kernels. A popcorn kernel has a hard outer shell, the hull. Inside, there is starch and a small amount of water. When the kernel is heated, the water turns into steam. The hull is strong and does not let the steam out, so the pressure inside slowly builds. At the same time, the heat makes the starch soft, almost like jelly. At about 180 degrees Celsius, the pressure becomes too great, and the hull suddenly breaks open. The hot starch rushes out, grows much larger and cools almost instantly. This forms the light, white shape that people enjoy. Scientists have filmed this moment with high-speed cameras. They noticed that a small “leg” of starch often comes out first. It pushes against the pan and throws the kernel into the air, a little like the leg of a jumping gymnast. Some kernels, however, never pop. A few have a crack in the hull, so the steam escapes before enough pressure can develop. Others are simply too dry. This is why popcorn should be kept in a closed container. If it is left open for months, the kernels lose water, and many of them will stay at the bottom of the pan.',
        questions: [
          { ...mc('What is the passage mainly about?', ['Where popcorn was first eaten', 'How to choose a good pan for popcorn', 'What happens when popcorn is heated', 'Why popcorn is a healthy snack'], 2, 'The passage explains how heat, steam and the hull make a kernel pop, and why some kernels do not.'), type: 'main' },
          { ...mc('The word "instantly" in the passage is closest in meaning to', ['completely', 'immediately', 'quietly', 'slowly'], 1, 'The starch cools “almost instantly” = almost immediately, in a very short time.'), type: 'vocab' },
          { ...mc('According to the passage, why does a kernel with a crack in its hull not pop?', ['The steam gets out too early', 'The starch inside is too hard', 'There is too much water inside', 'The kernel cannot become hot'], 0, '“The steam escapes before enough pressure can develop.”'), type: 'detail' },
          { ...mc('According to the passage, all of the following happen when a good kernel is heated EXCEPT:', ['The water inside becomes steam.', 'The starch becomes soft.', 'The pressure inside goes up.', 'The hull slowly melts away.'], 3, 'The hull stays strong and then “suddenly breaks open”; it does not melt.'), type: 'except' },
          { ...mc('According to the passage, what does the “leg” of starch do?', ['It keeps the kernel at the bottom of the pan', 'It closes the crack in the hull', 'It makes the kernel jump', 'It lets water into the kernel'], 2, 'It “pushes against the pan and throws the kernel into the air”.'), type: 'detail' },
        ],
      } },
    ],
  },

  // ---------------------------------------------------------- LISTENING --
  listening: {
    m1: [
      { task: 'listening_response', item: { id: 'pt3-l-r1', items: [
        resp('A', 'Does this elevator stop on the third floor?', ['The third one was better.', 'No, you’ll have to take the stairs from two.', 'I stopped there for lunch.', 'Yes, I’ve always lived on the ground floor.'], 1, 'It answers the question and says what to do instead.'),
        resp('B', 'The printer’s out of paper again.', ['I haven’t read the paper today.', 'It prints in color, too.', 'Thanks, I’ll print it later tonight.', 'There’s some more in the cabinet.'], 3, 'The complaint is an indirect request for help; the reply says where to find paper.'),
        resp('A', 'How come you’re not wearing a coat?', ['I didn’t think it would get this cold.', 'I came with my brother.', 'It was on sale last week.', 'I’ll wear it to the party, thank you.'], 0, '“How come” means “why”; the reply gives the reason.'),
        resp('B', 'Would you mind if I opened a window?', ['Yes, it opened last year.', 'I changed my mind.', 'Not at all. It’s stuffy in here.', 'The view from here is beautiful.'], 2, '“Not at all” is how we give permission after “Would you mind…?”'),
        resp('A', 'I think we’ve met before, haven’t we?', ['We meet on Mondays.', 'Yes, at Dana’s party in the spring.', 'No, I haven’t eaten yet.', 'It was nice to meet them last spring.'], 1, 'It confirms the meeting and says where it was.'),
        resp('B', 'Who’s going to take notes for the group?', ['I’ll do it this time.', 'They’re taking the bus.', 'It’s a very small group.', 'I noticed that as well.'], 0, '“Who” asks for a person; the speaker offers.'),
        resp('A', 'My phone’s about to die.', ['I called you twice.', 'It’s about history.', 'I’m sorry for your loss.', 'You can borrow my charger.'], 3, 'A phone that is “about to die” has almost no battery left; the reply offers a charger.'),
        resp('B', 'Are you done with that microscope?', ['It’s done in the lab.', 'Yes, I’ve had one for years.', 'Almost. Give me two more minutes.', 'I couldn’t see the board from there.'], 2, 'The speaker wants to use it next; the reply says how long to wait.'),
      ] } },
      { task: 'listening_conversation', item: {
        id: 'pt3-l-c1', title: 'Music practice rooms', context: 'Listen to a conversation between a student and an employee at the music building.',
        roles: { Student: 'B', Employee: 'A' },
        lines: [
          say('Student', 'Hi. I’d like to use a practice room, but the website won’t let me book one.'),
          say('Employee', 'Are you taking a music course this semester?'),
          say('Student', 'No, I study engineering. I just play the piano for fun.'),
          say('Employee', 'That’s why. Online booking is only for music students. Everyone else has to sign up here, at this desk, on the same day.'),
          say('Student', 'Oh, okay. Is there anything free now?'),
          say('Employee', 'Room six is, but there’s no piano in it. If you can come back at four, room two has one.'),
          say('Student', 'I’ve got a class until three thirty, so four is perfect. Please put me down for that.'),
        ],
        questions: [
          mc('Why can’t the student book a room online?', ['He is not a music student', 'The website is being repaired', 'All of the rooms are taken', 'He tried to book too early'], 0, '“Online booking is only for music students.”'),
          mc('What will the student probably do?', ['Practice in room six right away', 'Miss his class to use a room', 'Return at four to use room two', 'Try the website again tomorrow'], 2, 'He says “four is perfect” and asks to be put down for room two, which has a piano.'),
        ],
      } },
      { task: 'listening_announcement', item: {
        id: 'pt3-l-an1', title: 'Class announcement', context: 'Listen to an announcement at the end of a botany class.',
        roles: { Professor: 'B' },
        lines: [say('Professor', 'One thing before you go. On Thursday we won’t be in this room. We’re doing our plant survey outdoors, so meet me at the footbridge by the river at nine, the usual time. Wear shoes that can get muddy. And please bring a paper notebook. I know most of you type your notes, but I want you to draw the leaves by hand, because drawing makes you look more carefully. If it rains, we go anyway.')],
        questions: [
          mc('What will be different about Thursday’s class?', ['The time it starts', 'The place where it is held', 'The professor who teaches it', 'The number of students in it'], 1, 'Students meet “at the footbridge by the river” and not in the classroom; nine is “the usual time”.'),
          mc('Why does the professor want students to draw the leaves?', ['The drawings will be graded', 'Phones may get wet by the river', 'The leaves may not be taken home', 'It will help them notice details'], 3, '“Drawing makes you look more carefully.”'),
        ],
      } },
      { task: 'listening_academic', item: {
        id: 'pt3-l-t1', title: 'History of technology lecture', context: 'Listen to part of a lecture in a history of technology class.',
        roles: { Professor: 'A' },
        lines: [say('Professor', 'Here’s something odd. A method for keeping food in metal cans was patented in 1810. The first can openers that we know of were patented in the 1850s. So for more than forty years, people had cans but no proper tool for opening them. Soldiers used their knives. One set of instructions simply told you to take a hammer and a chisel. Why did nobody fix this sooner? Well, think about who the customers were. Early cans were made mainly for armies and ships. The metal was thick, and a soldier always had something sharp in his pocket. Ordinary families hardly ever bought them. Later, manufacturers began to use thinner metal, cans moved into the home kitchen, and then a small, simple opener made sense. So remember this pattern, because we’ll see it again: an invention often spreads long before anyone makes it convenient.')],
        questions: [
          mc('What is the lecture mainly about?', ['How soldiers were fed in the 1800s', 'Why can openers appeared long after cans', 'How food was kept safe inside metal cans', 'Why families stopped buying canned food'], 1, 'The professor asks why there was a gap of more than forty years and explains it.'),
          mc('According to the professor, who were the main customers for early cans?', ['Restaurants and hotels', 'Families in large cities', 'Armies and ships', 'Workers in metal factories'], 2, '“Early cans were made mainly for armies and ships.”'),
          mc('Why does the professor mention a hammer and a chisel?', ['To describe how cans were made', 'To explain why cans were expensive', 'To name tools that every family owned', 'To show how hard early cans were to open'], 3, 'It is an example of what people had to use when there was “no proper tool”.'),
          mc('What change helped to create a need for a simple can opener?', ['Cans began to be made of thinner metal', 'Soldiers were no longer given knives', 'The first patent for cans ended', 'Canned food began to taste better'], 0, 'With “thinner metal, cans moved into the home kitchen”, and then a simple opener “made sense”.'),
        ],
      } },
    ],

    hard: [
      { task: 'listening_response', item: { id: 'pt3-l-r2', items: [
        resp('A', 'I was hoping you could look over my draft before noon.', ['I’m in class until two. Is tonight too late?', 'It’s a bit drafty by the window.', 'I hoped so too, but the office was closed.', 'It looked over at noon.'], 0, 'The speaker cannot do it by noon and offers another time.'),
        resp('B', 'So much for our picnic.', ['Thank you so much for coming.', 'About twenty dollars each.', 'We could always eat inside.', 'I picked it myself.'], 2, '“So much for…” means a plan has failed; the reply suggests another way.'),
        resp('A', 'You’re not seriously taking six courses, are you?', ['Six o’clock is fine.', 'No, I didn’t take it seriously.', 'The main course was delicious.', 'I dropped one yesterday, actually.'], 3, 'The speaker is surprised by the number; the reply says it is now lower.'),
        resp('B', 'I’d have called if I’d known you were waiting.', ['I’ll call you when I know.', 'It’s all right. I only just got here.', 'You were waiting there for a long time.', 'Yes, the call was very clear.'], 1, 'It is an indirect apology for a delay; the reply accepts it.'),
        resp('A', 'Is it just me, or was that lecture hard to follow?', ['I followed you to the hall.', 'No, there were a lot of people in there.', 'I got lost about halfway through, too.', 'It’s just the two of us.'], 2, '“Is it just me” asks whether others feel the same; the reply agrees.'),
      ] } },
      { task: 'listening_conversation', item: {
        id: 'pt3-l-c2', title: 'Choosing a paper topic', context: 'Listen to a conversation between a student and a professor.',
        roles: { Student: 'A', Professor: 'B' },
        lines: [
          say('Student', 'Professor Osei, do you have a minute? I’m not sure my topic works. I want to write about the history of street markets.'),
          say('Professor', 'In which country?'),
          say('Student', 'Well, everywhere, really. I’ve already found about thirty books.'),
          say('Professor', 'That’s the trouble. In ten pages you’d have room for one sentence on each. What made you interested in markets in the first place?'),
          say('Student', 'My grandmother sold fabric at one here in town. It closed in the seventies, and nobody seems to know why.'),
          say('Professor', 'Now that’s a question I’d like to read about. The city archive has council records from those years, and hardly any students use them.'),
          say('Student', 'But then I couldn’t use most of my books.'),
          say('Professor', 'Keep two or three for background. The records will do the rest.'),
        ],
        questions: [
          mc('What problem does the professor see in the student’s first idea?', ['There are too few books about it', 'It is too broad for a short paper', 'It is too personal for a history class', 'Other students have already chosen it'], 1, 'The student wants to cover “everywhere” in ten pages, with “room for one sentence on each”.'),
          mc('What does the professor suggest that the student do?', ['Interview people who sold fabric', 'Read all thirty books before writing', 'Study local records of one market', 'Compare markets in several countries'], 2, 'He prefers the question about the market in town and points to “council records” in the city archive.'),
        ],
      } },
      { task: 'listening_academic', item: {
        id: 'pt3-l-t2', title: 'Music history lecture', context: 'Listen to part of a lecture in a music history class.',
        roles: { Professor: 'B' },
        lines: [say('Professor', 'Why are so many pop songs about three minutes long? Part of the answer is a physical object. In the first half of the twentieth century, most popular music was sold on ten-inch discs that spun very fast, and one side held only about three minutes of sound. So musicians adapted. A dance band might play a tune for ten minutes in a club, but in the studio they cut the solos and got to the melody quickly. In 1948, the long-playing record arrived, with more than twenty minutes on a side. You’d expect songs to stretch out, and some jazz musicians did just that. But most pop songs stayed short. By then, radio stations liked short songs, because they could play more of them in an hour, and listeners were used to them. So what began as a limit had turned into a taste.')],
        questions: [
          mc('What is the lecture mainly about?', ['How long-playing records were invented', 'Why dance bands stopped playing in large clubs', 'How recording discs shaped the length of songs', 'Why jazz was less popular than pop music'], 2, 'The professor explains how a three-minute disc led to three-minute songs, even after the limit was gone.'),
          mc('What did dance bands do when they made recordings?', ['They shortened their performances', 'They played their tunes faster than in clubs', 'They recorded one tune on several discs', 'They added more solos'], 0, 'A tune that lasted ten minutes in a club was shortened: “they cut the solos and got to the melody quickly”.'),
          mc('According to the professor, why did radio stations prefer short songs?', ['Short songs cost less to buy', 'Long records were easily damaged', 'Musicians refused to record long ones', 'They could fit more songs into an hour'], 3, '“They could play more of them in an hour.”'),
          mc('What does the professor mean by saying that a limit “had turned into a taste”?', ['People began to prefer what technology had once forced on them', 'Musicians were tired of the rules set by record companies', 'New discs had a better sound than the old ones', 'Listeners wanted songs to become longer'], 0, 'Short songs were first a technical necessity; later people simply “were used to them” and wanted them.'),
        ],
      } },
      { task: 'listening_academic', item: {
        id: 'pt3-l-t3', title: 'Astronomy lecture', context: 'Listen to part of a lecture in an astronomy class.',
        roles: { Professor: 'A' },
        lines: [say('Professor', 'So where did the Moon come from? The leading idea is a collision. Early in its history, the Earth was struck by another young planet, roughly the size of Mars, and the material thrown into space came together to form the Moon. This explains quite a lot. For example, the Moon has only a small iron core, which makes sense if it formed mostly from the rocky outer layers. But there’s a catch. In the standard computer models, most of the Moon comes from the other planet. So Moon rock should be chemically different from Earth rock. When scientists studied the samples that astronauts brought back, the oxygen in them was almost identical to ours. It’s as if a stranger had your fingerprints. Some researchers think the crash was violent enough to mix everything together. Others suggest several smaller impacts. I’d say the basic idea of a collision is in good shape. It’s the details we’re still arguing about.')],
        questions: [
          mc('What is the lecture mainly about?', ['An explanation of the Moon’s origin and a problem with it', 'How astronauts collected and studied rocks from the Moon', 'Why Mars and the Earth are different in size', 'How computer models of planets are made'], 0, 'The professor presents the collision idea, evidence for it, and the “catch”.'),
          mc('What does the collision idea help to explain?', ['Why the Moon has no oxygen', 'Why the Earth is larger than Mars', 'Why the Moon’s iron core is small', 'Why Moon rock is very light in color'], 2, 'A small core “makes sense if it formed mostly from the rocky outer layers”.'),
          mc('Why does the professor say, “It’s as if a stranger had your fingerprints”?', ['To suggest that the samples were mixed up', 'To describe how astronauts identified the rocks', 'To argue that the Moon is older than the Earth', 'To stress how surprising a chemical match is'], 3, 'The rocks were expected to be different, but the oxygen “was almost identical to ours”.'),
          mc('What is the professor’s opinion of the collision idea?', ['It should be replaced by a new one', 'It is probably right, but not fully worked out', 'It has been proved in every detail', 'It is popular only because it is simple to explain'], 1, 'The basic idea “is in good shape”, but “it’s the details we’re still arguing about”.'),
        ],
      } },
    ],

    easy: [
      { task: 'listening_response', item: { id: 'pt3-l-r3', items: [
        resp('A', 'Where did you put the scissors?', ['They’re very sharp.', 'Yesterday evening.', 'I cut the paper.', 'In the top drawer.'], 3, '“Where” asks for a place.'),
        resp('B', 'Can I sit next to you?', ['Next week is fine.', 'Of course. Let me move my bag.', 'I sat there for an hour last year.', 'Yes, it’s a new chair.'], 1, 'It gives permission and makes room.'),
        resp('A', 'What time does the shop close?', ['At seven, I think.', 'It’s close to the bank.', 'I bought some clothes.', 'Every day except Sunday.'], 0, '“What time” asks for an hour.'),
        resp('B', 'I made too much soup.', ['It’s too far away.', 'No, I didn’t make it to class.', 'Great! I’m really hungry.', 'I like your new suit.'], 2, 'The speaker has extra food; the reply is happy to have some.'),
        resp('A', 'Who gave you that book?', ['It’s about animals.', 'My aunt did.', 'I gave it back.', 'On my birthday.'], 1, '“Who” asks for a person.'),
        resp('B', 'Let’s take a short break.', ['It isn’t broken.', 'I took it home.', 'She’s a little short for her age.', 'Good idea. I need some water.'], 3, 'It accepts the suggestion.'),
        resp('A', 'Did you find your gloves?', ['Yes, they were in the car.', 'I found it very interesting, too.', 'I love them, too.', 'They cost ten dollars.'], 0, 'A yes/no question about finding something, answered with the place.'),
      ] } },
      { task: 'listening_conversation', item: {
        id: 'pt3-l-c3', title: 'At a flower shop', context: 'Listen to a conversation in a flower shop.',
        roles: { Customer: 'A', Clerk: 'B' },
        lines: [
          say('Customer', 'Hello. I’m looking for a plant for my roommate. She often forgets to water things.'),
          say('Clerk', 'Then this one is good. It needs water only once a month.'),
          say('Customer', 'Perfect. Does it need a lot of sun?'),
          say('Clerk', 'No, but don’t put it near a heater. That’s bad for it.'),
          say('Customer', 'Okay. How much is it?'),
          say('Clerk', 'Nine dollars, and the pot is free.'),
        ],
        questions: [
          mc('Why does the clerk choose this plant?', ['It is the cheapest one in the shop', 'It grows very fast', 'It does not need much water', 'It has beautiful flowers'], 2, 'The roommate “often forgets to water things”, and this plant needs water “only once a month”.'),
          mc('What should the roommate NOT do?', ['Put the plant near a heater', 'Keep the plant in its pot', 'Keep the plant out of the sun', 'Water the plant once a month'], 0, '“Don’t put it near a heater. That’s bad for it.”'),
        ],
      } },
      { task: 'listening_conversation', item: {
        id: 'pt3-l-c4', title: 'Cooking together', context: 'Listen to a conversation between two friends.',
        roles: { Tom: 'B', Lina: 'A' },
        lines: [
          say('Tom', 'Lina, are we still cooking at your place tonight?'),
          say('Lina', 'Yes, but my oven stopped working this morning. Can we use yours?'),
          say('Tom', 'Sure. Come at six. What should I buy?'),
          say('Lina', 'Nothing. I have the fish and the vegetables. Do you have rice?'),
          say('Tom', 'Yes, a big bag of it.'),
        ],
        questions: [
          mc('Why will they cook at Tom’s place?', ['It is closer to the shop', 'Lina’s oven is broken', 'Tom’s kitchen is bigger', 'Lina will be home late'], 1, '“My oven stopped working this morning. Can we use yours?”'),
          mc('What will Lina bring?', ['A bag of rice', 'Rice and some bread', 'Nothing', 'Fish and vegetables'], 3, '“I have the fish and the vegetables.” Tom already has the rice.'),
        ],
      } },
      { task: 'listening_announcement', item: {
        id: 'pt3-l-an2', title: 'Store announcement', context: 'Listen to an announcement in a supermarket.',
        roles: { Announcer: 'A' },
        lines: [say('Announcer', 'Good evening, shoppers. Our store will close in twenty minutes. That is one hour earlier than usual, because we are counting our products tonight. Please bring the things you want to buy to the front of the store now. Only checkouts one to four are open. Tomorrow we will open at eight, as always. Thank you, and good night.')],
        questions: [
          mc('What are shoppers asked to do now?', ['Leave without paying', 'Go and pay for their things', 'Help to count the products', 'Wait until eight o’clock'], 1, 'They should bring “the things you want to buy” to the front, where the checkouts are.'),
          mc('Why is the store closing early?', ['It is a holiday', 'Some of the checkouts are broken', 'The workers are counting products', 'There are very few shoppers'], 2, '“Because we are counting our products tonight.”'),
        ],
      } },
    ],
  },

  // ------------------------------------------------- WRITING, SPEAKING --
  writing: [
    { task: 'writing_sentence', item: { id: 'pt3-w-bas', items: [
      bas('Salma', 'Is the swimming pool open this week?', 'Bruno', 'No. The sign at the entrance', ['says', 'that', 'it', 'will be', 'closed'], 'until Monday.', 'say', 'A singular subject takes “says”; then “that” and a full clause.'),
      bas('Salma', 'Why does the hallway smell so strange?', 'Bruno', 'The walls', ['are', 'being', 'painted', 'by', 'a group'], 'of volunteers.', 'painting', 'Present continuous passive: are being + past participle.'),
      bas('Salma', 'What should I do with these folding chairs?', 'Bruno', '', ['Could', 'you', 'carry', 'them', 'to'], 'the storage room?', 'carrying', 'A polite request: Could you + base verb.'),
      bas('Salma', 'How long have you been playing the violin?', 'Bruno', 'I', ['have', 'been', 'taking', 'lessons', 'since'], 'I was six.', 'for', '“Since” + the moment something started.'),
      bas('Salma', 'How was the statistics exam?', 'Bruno', 'It was', ['much', 'harder', 'than', 'I', 'had'], 'expected.', 'hardest', 'A comparative before “than”: harder, not hardest.'),
      bas('Salma', 'Why didn’t Leo come to the meeting?', 'Bruno', '', ['He', 'said', 'he', 'had', 'forgotten'], 'all about it.', 'forget', 'Reported speech: said + past perfect.'),
      bas('Salma', 'Where did you get that jacket?', 'Bruno', 'From a little shop', ['that', 'sells', 'nothing', 'but', 'used'], 'clothes.', 'sell', 'A relative clause: a shop that sells. “Nothing but” means “only”.'),
      bas('Salma', 'I can’t decide which history course to take.', 'Bruno', '', ['Why', 'don’t', 'you', 'ask', 'someone'], 'who has taken both?', 'asking', 'A suggestion: Why don’t you + base verb.'),
      bas('Salma', 'Do you know anything about the new physics professor?', 'Bruno', 'Yes, I heard that', ['she', 'used', 'to', 'work', 'at'], 'a space agency.', 'working', '“Used to” + base verb for a past job.'),
      bas('Salma', 'Did the café manager answer your message?', 'Bruno', 'Yes, she', ['asked', 'me', 'whether', 'I', 'could'], 'start next week.', 'did', 'An indirect question: whether + subject + verb, moved into the past.'),
    ] } },
    { task: 'writing_email', item: {
      id: 'pt3-w-email', title: 'A mistake on printed posters',
      scenario: 'You are organizing a student theater performance. You ordered 100 posters from the campus print shop. When you picked them up today, you saw that they show the wrong date, although your order form had the correct one. The performance is in eight days.',
      to: 'Mr. Delgado, print shop manager', subject: 'Wrong date on our theater posters', register: 'formal',
      goals: [
        { text: 'Describe the mistake on the posters', keywords: ['wrong date', 'incorrect', 'mistake', 'error', 'order form', 'posters show'] },
        { text: 'Explain why the problem is urgent', keywords: ['eight days', 'soon', 'performance', 'tickets', 'audience', 'urgent', 'advertise'] },
        { text: 'Say what you would like the print shop to do, and by when', keywords: ['reprint', 'print again', 'new copies', 'replace', 'refund', 'by friday', 'by monday', 'by tomorrow'] },
      ],
      model: { text: 'Dear Mr. Delgado,\n\nI am writing about the 100 posters that I picked up from your shop today for our student theater performance. Unfortunately, they give the date as May 21, while the performance is actually on May 12. The order form I submitted shows May 12, and I have attached a copy of it.\n\nThis is quite urgent for us. The performance is only eight days away, and we cannot put up the posters or start selling tickets with the wrong date on them.\n\nWould it be possible for you to reprint all 100 posters at no extra cost by this Friday? If that is too soon, could you print at least 30 copies by then and finish the rest early next week?\n\nThank you for your help.\nSincerely,\nNoor Rahman', notes: 'Both dates, proof of the correct order, one clear reason for urgency and a request with a backup plan.' },
    } },
    { task: 'writing_discussion', item: {
      id: 'pt3-w-disc', course: 'environmental science',
      professor: { name: 'Professor Adler', text: 'Some towns now dim or switch off many of their streetlights after midnight. Supporters say this saves energy and protects insects, birds and people’s sleep. Others worry that dark streets feel unsafe. Should cities reduce street lighting late at night? Why or why not?' },
      students: [
        { name: 'Tara', text: 'I think they should. Lighting empty streets all night wastes money, and the constant glare disturbs wildlife. Most people are asleep anyway.' },
        { name: 'Felix', text: 'I disagree. Nurses, drivers and students often walk home very late. Saving some electricity is not worth making them feel afraid.' },
      ],
      model: { text: 'In my view, cities should reduce late-night lighting, but they should dim lamps instead of switching them off. Tara is right that empty streets do not need full brightness, and Felix is right that some people must walk home at two in the morning. Both needs can be met. Lamps with motion sensors can stay at a low level and become bright when someone comes near. My neighbor, who works night shifts at a bakery, told me that what frightens her is not soft light but complete darkness between two bright spots. A system like this would save energy for most of the night without leaving anyone in the dark. Busy places such as bus stops and crossings should, of course, stay fully lit.', notes: 'A middle position, both classmates answered, one concrete solution and a personal example.' },
    } },
  ],

  speaking: [
    { task: 'speaking_repeat', item: {
      id: 'pt3-s-lr', scene: 'Aquarium volunteer orientation', icon: '🐠',
      intro: 'A staff member at a city aquarium is training new volunteers.',
      sentences: [
        'Welcome to the city aquarium.',
        'The touch pool is next to the entrance.',
        'Please wash your hands before every shift.',
        'Feeding time for the penguins starts at half past two.',
        'If a visitor feels unwell, call the front desk right away.',
        'Cameras are welcome here, but flash photography can frighten some of the fish.',
        'At the end of the day, return your blue vest and write your hours in the book by the office door.',
      ],
    } },
    { task: 'speaking_interview', item: {
      id: 'pt3-s-iv', topic: 'Photos in everyday life',
      intro: 'A media researcher is interviewing students about how they use photos.',
      questions: [
        'What kinds of things do you usually take pictures of?',
        'Tell me about a photo that is important to you. When was it taken, and why do you keep it?',
        'Should visitors be allowed to take photos in museums? Why or why not?',
        'Some people say that taking many pictures makes us remember less of an experience. Do you agree? Explain your view.',
      ],
    } },
  ],
};
