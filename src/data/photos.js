// Photos of the people and places in the tasks. Without one, a letter or an icon stands in its place.
// To add a photo: put the file in assets/people/ and one line here. The voice must match the person.
// Free Pexels photos. Its licence: never beside reviews or in ads, as if the people recommend 6climb.
export const PHOTOS = [
  { src: '/assets/people/f-prof.webp', voice: 'A', role: 'prof' },
  { src: '/assets/people/f-staff.webp', voice: 'A', role: 'staff' },
  { src: '/assets/people/f-student1.webp', voice: 'A', role: 'student' },
  { src: '/assets/people/f-student2.webp', voice: 'A', role: 'student' },
  { src: '/assets/people/m-prof.webp', voice: 'B', role: 'prof' },
  { src: '/assets/people/m-staff.webp', voice: 'B', role: 'staff' },
  { src: '/assets/people/m-student1.webp', voice: 'B', role: 'student' },
  { src: '/assets/people/m-student2.webp', voice: 'B', role: 'student' },
];
export const PLACES = {}; // { 'pt1-s-r': 'assets/places/campus.webp' }       by the id of the Listen and Repeat set

// People who only write have no voice, so the name decides. A name that fits both (Sam, Kim, Dana) keeps its letter.
const NAMES = {
  A: 'Mia Ava Maya Nora Ivy Lena Anna Ella Kate Zoe Sara Nina Sofia Grace Claire Nadia Emma Olivia Priya Hannah Amara Ingrid Ana Zara Elena Samira Lina Aisha Mei Anya Chloe Lucia Julia Rosa'.split(' '),
  B: 'Leo Ben Omar Amir Daniel Jon Max Ali Tom Dan Paul Andrew Liam Marcus Tomas Tomás Kenji Jacob Rafael Kevin Jamal Malik Deng Ahmed Lucas Victor Ethan Mateo Ravi Jonas Diego Samir Arjun Hiro Kwame Noah Ken Aiden Jin'.split(' '),
};

// `nth` keeps two speakers of one task apart. A professor who only writes has a surname, so either photo fits.
export function photoOf(name, { voice, nth = 0 } = {}) {
  const v = voice || (NAMES.A.includes(name) ? 'A' : NAMES.B.includes(name) ? 'B' : '');
  const prof = /^(Professor|Dr\.)/.test(name);
  if (!v && !prof) return '';
  const role = prof ? 'prof' : /^(Man|Woman)$/.test(name) ? '' : !voice || name === 'Student' || NAMES[v].includes(name) ? 'student' : 'staff';
  const list = PHOTOS.filter((p) => (!v || p.voice === v) && (!role || p.role === role));
  return list[(v ? nth : name.length) % list.length].src;
}
