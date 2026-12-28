// TOEFL ITP Level 1, Section 2, practice by part. Our own sentences, not from ETS.
// STRUCTURE items: [skill, sentence with ___, correct, wrong, wrong, wrong, why]
// WRITTEN items:   [skill, sentence with four [[parts]], number of the wrong part (1-4), what it should be, why]
export const STRUCTURE = [
  {
    id: 'st1', title: 'Structure, set 1',
    items: [
      ['Missing verb', 'Basalt ___ when lava cools quickly at the surface.', 'forms', 'forming', 'to form', 'that forms', 'The sentence has a subject (basalt) but no main verb. "Forming" and "to form" cannot be the main verb.'],
      ['Noun clauses', 'Archaeologists are not certain ___ the huge stones of Stonehenge.', 'how ancient builders moved', 'how did ancient builders move', 'how moved ancient builders', 'ancient builders how moved', 'Inside a sentence a question has normal word order: how + subject + verb.'],
      ['Participle phrases', '___ both feathers and teeth, Archaeopteryx is often described as a link between dinosaurs and birds.', 'Having', 'Had', 'It had', 'It has', 'The main clause is complete, so the opening must be a phrase. "It had" would start a second sentence.'],
      ['Inversion', 'Never before 1969 ___ on the surface of the Moon.', 'had a person walked', 'a person had walked', 'a person walked', 'walked a person', 'After "never" at the start, the auxiliary verb comes before the subject.'],
      ['Relative clauses', 'The Rosetta Stone, ___ text is written in three scripts, helped scholars to read Egyptian hieroglyphs.', 'whose', 'its', 'which', 'that', 'The text belongs to the stone, so the clause needs the possessive "whose". "Its" cannot join two clauses.'],
      ['Appositives', 'Ada Lovelace, ___, published notes on Charles Babbage\'s calculating machine in 1843.', 'an English mathematician', 'was an English mathematician', 'she was an English mathematician', 'who an English mathematician', 'A noun phrase between commas can rename the subject. The main verb is already there: "published".'],
      ['Comparisons', 'Jupiter is ___ all the other planets of the solar system combined.', 'more than twice as massive as', 'more than twice as massive', 'more than twice massive as', 'as more than twice massive', 'The pattern is "twice as ... as". Both words "as" are needed.'],
      ['Conjunctions', 'Lighthouses were once tended by keepers, ___ nearly all of them work automatically today.', 'but', 'despite', 'unlike', 'in spite of', 'Two clauses are joined here, so a conjunction is needed. The other choices take a noun.'],
      ['Parallel structure', 'Potters shape wet clay, let it dry, and ___ it in a very hot oven called a kiln.', 'bake', 'baking', 'to bake', 'they baking', 'The three actions have the same form: shape, let, bake.'],
      ['Passive voice', 'Diamonds are so hard that they ___ to cut glass and stone.', 'are used', 'use', 'are using', 'being used', 'People use the diamonds, so the verb is passive: be + past participle.'],
    ],
  },
  {
    id: 'st2', title: 'Structure, set 2',
    items: [
      ['Quantifiers', 'Of the roughly 7,000 languages spoken today, ___ have no standard written form.', 'many', 'much', 'a great deal', 'every', '"Languages" is countable and the verb "have" is plural, so the word is "many".'],
      ['Conditionals', 'If Earth had no atmosphere, the sky ___ black even during the day.', 'would look', 'will look', 'looks', 'looking', 'The situation is not real: if + past form, then "would" + base verb.'],
      ['There is / it is', 'Although Venus and Earth are similar in size, ___ great differences between their climates.', 'there are', 'they are', 'there is', 'it has', '"There are" says that something exists, and "differences" is plural.'],
      ['Such and so', 'Some kinds of bamboo grow ___ that the change can be seen within a day.', 'so quickly', 'such quickly', 'too quickly', 'very quickly', 'The pattern is "so + adverb + that". "Such" goes with a noun.'],
      ['Prepositions', '___ its name, the peanut is not a true nut but a relative of beans and peas.', 'Despite', 'Although', 'Even though', 'However', 'Only a noun phrase follows ("its name"), so a preposition is needed. "Although" and "even though" need a clause.'],
      ['Subjunctive', 'In many countries the law requires that every new medicine ___ tested before it is sold.', 'be', 'to be', 'being', 'been', 'After "require that" the verb can stay in the base form: that it be tested.'],
      ['Inversion', 'On the walls of the Lascaux cave in France ___.', 'are hundreds of painted animals', 'hundreds of painted animals', 'being hundreds of painted animals', 'there hundreds of painted animals', 'When a phrase of place opens the sentence, the verb "be" can come before a long subject. Without a verb the sentence is not complete.'],
      ['Relative clauses', 'Reykjavik, ___ most homes are heated with hot water from underground, is the capital of Iceland.', 'where', 'which', 'there', 'that', 'The clause already has a subject (homes) and gives information about a place, so it needs "where".'],
      ['Participle phrases', 'When ___ under a microscope, grains of table salt look like tiny cubes.', 'viewed', 'viewing', 'view', 'are viewed', 'The full form is "when they are viewed". The short form keeps only the past participle.'],
      ['Noun clauses', '___ made the city of Venice rich was trade with the East.', 'What', 'That', 'It', 'Which', '"What" means "the thing that". The whole clause "What made the city of Venice rich" is the subject of "was".'],
    ],
  },
  {
    id: 'st3', title: 'Structure, set 3',
    items: [
      ['Comparisons', 'Pure aluminum is ___ steel, so other metals are usually added to it.', 'not as strong as', 'not as strong than', 'not stronger as', 'as not strong as', 'The pattern is "not as + adjective + as". "Than" goes with a comparative form such as "stronger".'],
      ['Appositives', '___, Florence Nightingale used charts to show why so many soldiers were dying.', 'A skilled statistician', 'She was a skilled statistician', 'Was a skilled statistician', 'A skilled statistician was', 'The main clause is complete, so only a noun phrase that renames the subject can come before the comma.'],
      ['Passive voice', 'The first Olympic Games of modern times ___ in Athens in 1896.', 'were held', 'held', 'were holding', 'have held', 'Games do not hold anything: people hold them. The verb is passive.'],
      ['Parallel structure', 'Successful farming depends not only on good soil but also ___ a reliable supply of water.', 'on', 'needing', 'is', 'of', 'The words after "not only" and "but also" have the same form: on good soil, on a reliable supply.'],
      ['Relative clauses', 'The scientists ___ the structure of DNA in 1953 relied in part on the X-ray research of Rosalind Franklin.', 'who described', 'described', 'they described', 'whom described', 'The main verb is "relied". The other verb needs "who", because the scientists did the describing.'],
      ['Missing verb', 'The number of people living in cities ___ greatly since 1950.', 'has grown', 'growing', 'having grown', 'which has grown', 'The subject is "the number", and it has no verb. "Living" only describes the people.'],
      ['Conjunctions', '___ the Sun sets, desert sand loses its heat quickly.', 'Once', 'During', 'Following', 'Because of', 'A clause with a subject and a verb follows, so a conjunction is needed. "Once" means "as soon as".'],
      ['Participle phrases', 'The Inca built a network of roads ___ for more than 30,000 kilometers.', 'stretching', 'it stretched', 'stretches', 'was stretching', 'The main verb is "built". "Stretching" is a short form of "that stretched".'],
      ['There is / it is', 'On a dark night ___ possible to see the Andromeda galaxy without a telescope.', 'it is', 'there is', 'is', 'that is', '"It is possible to ..." is the pattern: "it" holds the place of the real subject, "to see the galaxy".'],
      ['Inversion', 'Only by studying fossils ___ how life has changed over millions of years.', 'can scientists learn', 'scientists can learn', 'scientists learn', 'learn scientists', 'After "Only by ..." at the start, the auxiliary verb comes before the subject.'],
    ],
  },
];

export const WRITTEN = [
  {
    id: 'we1', title: 'Written Expression, set 1',
    items: [
      ['Subject-verb agreement', 'The walls [[of]] the Grand Canyon [[reveals]] [[nearly]] two billion years of [[geological]] history.', 2, 'reveal', 'The subject is "walls", not "the Grand Canyon".'],
      ['Singular and plural', '[[Among]] emperor penguins, [[both]] [[parent]] take turns [[feeding]] the young.', 3, 'parents', '"Both" speaks of two, so the noun is plural.'],
      ['Articles', '[[An]] unique feature of the platypus is [[that]] the male [[has]] sharp spurs [[on]] its back legs.', 1, 'A', '"Unique" starts with a consonant sound, like "you".'],
      ['Verb tense', 'More than 4,500 years ago, writing [[was]] already [[in use]] in Egypt when workers [[build]] the [[first]] pyramids.', 3, 'built', '"More than 4,500 years ago" puts the sentence in the past: was in use, built.'],
      ['Pronouns', 'Octopuses can [[change]] the color of [[their]] skin very quickly, and this helps [[it]] to hide [[from]] enemies.', 3, 'them', 'The pronoun stands for "octopuses", which is plural.'],
      ['Prepositions', '[[According]] geologists, the Himalayas [[are still]] rising [[by]] several millimeters [[each]] year.', 1, 'According to', 'The full phrase is "according to".'],
      ['Adjective or adverb', 'Cork is [[light]] and floats [[easy]] because it [[is]] full of tiny pockets [[of]] air.', 2, 'easily', 'An adverb describes the verb "floats".'],
      ['Parallel structure', 'Before refrigerators [[were invented]], people [[kept]] meat from spoiling by [[drying]] it or [[add]] salt.', 4, 'adding', 'Both actions follow "by", so they have the same form: drying, adding.'],
      ['Quantifiers', '[[Many]] of the evidence for early human life [[comes]] from stone tools [[found]] [[in]] East Africa.', 1, 'Much', '"Evidence" is uncountable, so the word is "much".'],
      ['Participles', 'Many modern [[medicines]] contain substances [[that]] were first [[finding]] [[in]] plants.', 3, 'found', 'The substances were found by people: "were" + past participle.'],
    ],
  },
  {
    id: 'we2', title: 'Written Expression, set 2',
    items: [
      ['Word form', 'The ancient Romans [[built]] roads [[that]] became [[famous]] for their [[durable]].', 4, 'durability', 'After "their" a noun is needed. "Durable" is an adjective.'],
      ['Repeated subject', 'The potato, [[which]] was first grown in South America, [[it]] is [[now]] one of [[the most]] important foods in the world.', 2, 'no word here', 'The subject is already there: The potato ... is.'],
      ['Conjunctions', '[[Because of]] limestone [[dissolves]] slowly in rainwater, caves [[often]] form [[in]] it.', 1, 'Because', 'A clause follows, so a conjunction is needed. "Because of" takes a noun.'],
      ['Comparisons', 'The [[smallest]] bone [[in]] the human body is [[more small]] [[than]] a grain of rice.', 3, 'smaller', 'Short adjectives take -er: small, smaller.'],
      ['Subject-verb agreement', 'Each of [[the]] eight planets [[rotate]] on [[its]] own [[axis]].', 2, 'rotates', 'The subject is "each", which is singular.'],
      ['Prepositions', 'The city of Chicago [[was rebuilt]] [[quickly]] after a great fire destroyed [[much]] of it [[on]] 1871.', 4, 'in', 'Years take "in". "On" goes with days and dates.'],
      ['Adjective or adverb', 'Silk is [[soft]] to the touch, but [[its]] threads are [[surprising]] [[strong]].', 3, 'surprisingly', 'An adverb describes an adjective: surprisingly strong.'],
      ['Quantifiers', '[[Almost]] snakes are harmless [[to]] people, but [[a few]] species can [[kill]] a person with one bite.', 1, 'Most', '"Most" goes before a plural noun. "Almost" is an adverb and cannot describe "snakes".'],
      ['Paired conjunctions', 'Frogs take in oxygen both [[through]] their lungs [[or]] through [[their]] [[skin]].', 2, 'and', 'The pair is "both ... and".'],
      ['Infinitives and gerunds', 'Some birds [[wait]] for [[clear]] skies [[before]] they begin [[to flying]] south.', 4, 'to fly', 'After "begin to" the verb stays in the base form.'],
    ],
  },
  {
    id: 'we3', title: 'Written Expression, set 3',
    items: [
      ['Relative clauses', 'Louis Braille was [[still]] a teenager [[when]] he created a system of raised dots [[who]] blind people [[use]] to read.', 3, 'that', '"Who" is for people. A system takes "that" or "which".'],
      ['Participles', '[[Locating]] high in the Andes, the city of Cuzco [[was]] the capital [[of]] the Inca Empire [[until]] the Spanish conquest.', 1, 'Located', 'The city does not locate anything. The fixed form is "located in".'],
      ['Countable and uncountable', 'Weather satellites [[help]] scientists [[to make]] better forecasts [[because]] they collect useful [[informations]].', 4, 'information', '"Information" is uncountable and has no plural form.'],
      ['So ... that', 'Some galaxies are [[so]] far away [[than]] their light [[takes]] billions of years [[to reach]] Earth.', 2, 'that', 'The pattern is "so far away that".'],
      ['Word form', '[[Scientific]] who study insects [[are called]] entomologists, and [[their]] work helps [[farmers]] to protect crops.', 1, 'Scientists', 'The sentence needs a noun as its subject: Scientists ... are called.'],
      ['Infinitives and gerunds', 'The Panama Canal [[allows]] ships [[to travel]] between two oceans without [[go]] [[around]] South America.', 3, 'going', 'After a preposition such as "without" the verb takes -ing.'],
      ['Possessives', 'Beatrix Potter [[wrote]] [[and]] illustrated her [[own]] books, and she left most of [[she]] land to a charity.', 4, 'her', 'The land belonged to Beatrix Potter, so a possessive is needed.'],
      ['Singular and plural', 'A [[spider]] has eight [[leg]] and, in [[most]] species, eight [[eyes]].', 2, 'legs', 'After "eight" the noun is plural.'],
      ['Verb tense', 'By the time the Titanic sank, [[several]] [[other]] ships [[have received]] [[its]] calls for help.', 3, 'had received', 'The calls came before another past event, so the past perfect is needed.'],
      ['Quantifiers', '[[Every]] musicians in an orchestra [[tune]] their instruments to the [[same]] note, usually [[played]] by the oboe.', 1, 'All', '"Every" goes with a singular noun. "Musicians" is plural, so the word is "all".'],
    ],
  },
];
