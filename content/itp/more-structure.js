// TOEFL ITP Level 1, Section 2, more practice by part. Our own sentences, not from ETS.
// Rules and facts with links: sources-more-structure.md
// STRUCTURE items: [skill, sentence with ___, correct, wrong, wrong, wrong, why]
// WRITTEN items:   [skill, sentence with four [[parts]], number of the wrong part (1-4), what it should be, why]
export const STRUCTURE = [
  {
    id: 'st4', title: 'Structure, set 4',
    items: [
      ['Missing verb', 'The outer layer of a tooth, called enamel, ___ the hardest substance in the human body.', 'is', 'being', 'it is', 'which is', 'The subject is "the outer layer of a tooth". "Called enamel" only describes it, so the main verb is missing.'],
      ['Noun clauses', 'The fact ___ ice floats on water is explained by the lower density of ice.', 'that', 'which', 'what', 'because', '"The fact that" is followed by a complete clause. "Which" and "what" would need a gap in the clause.'],
      ['Participle phrases', '___ near the foot of Mount Vesuvius, the city of Pompeii was buried by volcanic ash in the year 79.', 'Built', 'Building', 'It was built', 'Was built', 'The main clause is complete, so the opening must be a phrase. People built the city, so the participle is passive.'],
      ['Inversion', 'Not only ___ the largest animals alive today, but they are also among the loudest.', 'are blue whales', 'blue whales are', 'do blue whales', 'blue whales', 'After "not only" at the start, the verb "be" comes before the subject.'],
      ['Relative clauses', 'Seahorses are among the few animals ___ the male carries the young before birth.', 'in which', 'which', 'in that', 'whose', 'The clause already has a subject and an object, so it needs a preposition with "which". "That" cannot follow a preposition here.'],
      ['Appositives', 'Pumice, ___, is light enough to float on water.', 'a rock full of tiny holes', 'is a rock full of tiny holes', 'it is a rock full of tiny holes', 'a rock is full of tiny holes', 'A noun phrase between commas can rename the subject. The main verb is already there: "is light".'],
      ['Comparisons', 'Sunlight takes ___ to reach Uranus as it does to reach Earth.', 'about nineteen times as long', 'about nineteen times longer', 'about nineteen times long', 'as about nineteen times long', 'The sentence continues with "as it does", so the pattern is "nineteen times as long as". "Longer" would need "than".'],
      ['Conjunctions', '___ they look like plants, sea anemones are animals that catch and eat small fish.', 'Even though', 'In spite of', 'Nevertheless', 'Despite', 'Two clauses are joined here, so a conjunction is needed. "Despite" and "in spite of" take a noun, and "nevertheless" cannot join clauses.'],
      ['Parallel structure', 'The skin protects the body from germs, helps to control its temperature, and ___ a person to feel heat and cold.', 'allows', 'allowing', 'it allowing', 'to be allowed', 'The three verbs have the same subject and the same form: protects, helps, allows.'],
      ['Passive voice', 'The Eiffel Tower ___ about every seven years to protect its iron from rust.', 'is repainted', 'repaints', 'is repainting', 'repainting', 'People repaint the tower, so the verb is passive: be + past participle.'],
    ],
  },
  {
    id: 'st5', title: 'Structure, set 5',
    items: [
      ['Quantifiers', '___ of the two moons of Mars is large enough to be round.', 'Neither', 'Both', 'No', 'Not', '"Neither of the two" means "not one and not the other" and takes a singular verb here. "Both" needs a plural verb, and "no" cannot come before "of".'],
      ['Conditionals', 'If all the salt in the ocean ___ spread over the land, it would form a layer more than 150 meters thick.', 'were', 'is', 'will be', 'being', 'The situation is not real: "if" + past form, then "would" + base verb.'],
      ['There is / it is', '___ the chlorophyll in leaves that makes them green.', 'It is', 'There are', 'What', 'Because of', 'The pattern "it is ... that" puts one part of the sentence in focus: chlorophyll makes leaves green.'],
      ['Such and so', 'The dwarf planet Pluto has ___ orbit that it is sometimes closer to the Sun than Neptune is.', 'such an elongated', 'so an elongated', 'such elongated an', 'a such elongated', 'The word order is "such + a/an + adjective + noun", followed by "that".'],
      ['Prepositions', 'Coffee plants grow well in the mountains of many warm countries ___ the equator.', 'near', 'close', 'nearly', 'next', 'A noun follows, so a preposition is needed. "Close" and "next" need "to", and "nearly" means "almost".'],
      ['Subjunctive', 'Dentists recommend that a person ___ a toothbrush every three or four months.', 'replace', 'replacing', 'to replace', 'be replaced', 'After "recommend that" the verb can stay in the base form. The person does the action, so the verb is active.'],
      ['Inversion', 'So bright ___ that people could see it during the day for about three weeks.', 'was the supernova of 1054', 'did the supernova of 1054', 'the supernova of 1054', 'the supernova of 1054 being', 'When "so + adjective" opens the sentence, the verb "be" comes before the subject.'],
      ['Relative clauses', 'Mary Shelley, ___ most readers know as the author of Frankenstein, also wrote books about her travels.', 'whom', 'whose', 'which', 'she', 'Readers know her, so the pronoun is the object of "know". "Which" is not used for people.'],
      ['Participle phrases', 'Hunting mainly at night, ___.', 'many owls depend on their sharp hearing', 'sharp hearing is needed by many owls', 'the sharp hearing of many owls is used', 'it is sharp hearing that many owls need', 'The subject after the comma must be the one that hunts. Owls hunt; their hearing does not.'],
      ['Noun clauses', 'Historians cannot say with certainty ___ made the first eyeglasses.', 'who', 'whom', 'that', 'him', 'The clause needs a question word that is the subject of "made". "Whom" is an object form.'],
    ],
  },
];

export const WRITTEN = [
  {
    id: 'we4', title: 'Written Expression, set 4',
    items: [
      ['Subject-verb agreement', 'The [[eyes]] of the tarsier, a small animal of Southeast Asia, [[is]] [[each]] about as large [[as]] its brain.', 2, 'are', 'The subject is "eyes", not "the tarsier".'],
      ['Singular and plural', 'A baby [[has]] almost 300 bones at birth, but [[some]] of them later [[join]] together, and an adult has only 206 [[bone]].', 4, 'bones', 'After a number larger than one the noun is plural.'],
      ['Articles', '[[An]] barometer is [[an]] instrument [[that]] measures [[the]] pressure of the air.', 1, 'A', '"Barometer" starts with a consonant sound, so the article is "a".'],
      ['Verb tense', 'In 1783 the Montgolfier brothers [[filled]] a [[large]] balloon [[with]] hot air and [[send]] it into the sky.', 4, 'sent', '"In 1783" puts both actions in the past: filled, sent.'],
      ['Pronouns', 'Camels [[store]] fat in [[its]] humps [[and]] can live on [[it]] when food is hard to find.', 2, 'their', 'The humps belong to "camels", which is plural.'],
      ['Prepositions', 'Pearls [[form]] [[inside]] oysters and are made [[by]] the same material [[as]] the inside of the shell.', 3, 'of', 'The phrase is "made of" when we name a material.'],
      ['Adjective or adverb', 'Hummingbirds beat [[their]] wings so [[rapid]] [[that]] the wings make a [[humming]] sound.', 2, 'rapidly', 'An adverb describes the verb "beat".'],
      ['Parallel structure', 'Vinegar is [[used]] for [[flavoring]] food, for preserving vegetables, and [[to clean]] [[the house]].', 3, 'for cleaning', 'The three uses have the same form: for flavoring, for preserving, for cleaning.'],
      ['Quantifiers', 'Only [[a little]] metals, [[such as]] iron and nickel, [[are]] strongly attracted [[to]] magnets.', 1, 'a few', '"Metals" is countable and plural, so the phrase is "a few".'],
      ['Participles', '[[Covering]] in white marble, the Taj Mahal [[was]] [[completed]] in the middle of [[the]] seventeenth century.', 1, 'Covered', 'The Taj Mahal does not cover anything. It is covered in marble, so the past participle is needed.'],
    ],
  },
  {
    id: 'we5', title: 'Written Expression, set 5',
    items: [
      ['Word form', 'The [[popular]] of tea in Britain [[grew]] [[quickly]] in [[the]] eighteenth century.', 1, 'popularity', 'After "the" and before "of" a noun is needed.'],
      ['Repeated subject', 'Flamingos [[that]] live in zoos [[they]] can lose [[their]] pink color without [[the right]] food.', 2, 'no word here', 'The subject is already there: Flamingos ... can lose.'],
      ['Conjunctions', 'Although a whale shark can be [[as long as]] a bus, [[but]] it [[feeds]] mainly [[on]] very small sea creatures.', 2, 'no word here', '"Although" already joins the two clauses, so "but" is not needed.'],
      ['Comparisons', 'The Pacific Ocean [[covers]] a [[larger]] part of [[Earth\'s]] surface [[as]] all the land combined.', 4, 'than', 'After a comparative such as "larger" the word is "than".'],
      ['Subject-verb agreement', 'One of the [[oldest]] board games [[still]] played today [[are]] Go, [[which]] began in China.', 3, 'is', 'The subject is "one", which is singular.'],
      ['Paired conjunctions', 'Whales [[must come]] [[to]] the surface to breathe, whether they are awake [[and]] [[asleep]].', 3, 'or', 'The pair is "whether ... or".'],
      ['Infinitives and gerunds', 'A newborn kangaroo, [[only]] a few centimeters long, manages [[climbing]] into [[its mother\'s]] pouch [[without]] help.', 2, 'to climb', 'After "manage" the verb takes "to".'],
      ['Relative clauses', 'The Danube, [[what]] begins in Germany, [[flows]] [[through]] several capital cities before it [[reaches]] the Black Sea.', 1, 'which', '"What" cannot refer to a noun before it. A river takes "which".'],
      ['Countable and uncountable', 'For more than two centuries, almanacs in the United States [[have given]] readers [[advices]] [[about]] gardening and [[predictions]] about the weather.', 2, 'advice', '"Advice" is uncountable and has no plural form.'],
      ['Word choice', 'As yeast [[feeds]] on [[the sugars]] in bread dough, it [[gives off]] gas, and the dough [[raises]].', 4, 'rises', '"Rise" means "go up" and takes no object. "Raise" needs an object: raise your hand.'],
    ],
  },
];
