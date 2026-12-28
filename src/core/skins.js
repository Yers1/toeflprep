// Balloons of the leaderboard. kind: free | pro | story (all three open after one story about 6climb). shown: a locked one that is not blurred. The server reads the list too (api/board.js).
const BODY = 'M60 4c32 0 54 23 54 53 0 27-24 46-36 63H42C30 103 6 84 6 57 6 27 28 4 60 4Z';
const MID = 'M60 4c15 0 25 24 25 53 0 27-10 46-15 63H50c-5-17-15-36-15-63C35 28 45 4 60 4Z';
const plain = (a, b) => `<path d="M0 0h120v125H0Z" fill="${a}"/><path d="${MID}" fill="${b}"/>`;
const plate = '<circle cx="60" cy="56" r="25" fill="#fff"/>';
const stars = [[22, 34, 1.6], [34, 16, 1.1], [52, 12, 1.8], [83, 18, 1.3], [98, 40, 1.9], [101, 66, 1.2], [18, 60, 1.3], [30, 84, 1.8], [48, 98, 1.2], [72, 94, 1.7], [88, 82, 1.2], [60, 112, 1.1], [40, 32, 1], [77, 31, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('');
const swirl = [0, 1, 2, 3, 4, 5].map((i) => `<path transform="rotate(${i * 60} 60 57)" d="M60 57C72 34 66 4 40-24L84-34C98 0 86 36 60 57Z" fill="#e02f44"/>`).join('');
const checks = Array.from({ length: 56 }, (_, i) => ((i % 7) + (i / 7 | 0)) % 2 ? '' : `<path d="M${(i % 7) * 18 - 3} ${(i / 7 | 0) * 16}h18v16h-18Z" fill="#14181f"/>`).join('');
const seeds = [[24, 42, 20], [31, 74, -10], [44, 24, 10], [76, 24, -10], [96, 42, -20], [89, 74, 10], [48, 96, 0], [72, 96, 0]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="4" transform="rotate(${a} ${x} ${y})" fill="#3a1118"/>`).join('');

// art is cut to the balloon's outline; over is drawn on top of it; y and ink place the number.
export const SKINS = {
  mint: { name: 'Mint', kind: 'free', art: plain('#00e2c5', '#00a892') },
  sky: { name: 'Sky', kind: 'free', art: plain('#5b95ea', '#2f6bc4') },
  coral: { name: 'Coral', kind: 'free', art: plain('#ff8f6b', '#d8633d') },
  grape: { name: 'Grape', kind: 'free', art: plain('#a78bfa', '#7c5fd6') },
  rose: { name: 'Rose', kind: 'free', art: plain('#f08fbf', '#cc5f96') },
  navy: { name: 'Navy', kind: 'free', art: plain('#0b3a72', '#031f42') },
  galaxy: { name: 'Galaxy', kind: 'pro', shown: true, art: `<path d="M0 0h120v125H0Z" fill="#140b3d"/><g transform="rotate(-28 60 57)"><ellipse cx="60" cy="57" rx="66" ry="25" fill="#4a2aa8"/><ellipse cx="60" cy="57" rx="50" ry="17" fill="#8a4fe0"/><ellipse cx="60" cy="57" rx="33" ry="10" fill="#e58be8"/></g>${stars}`, plate: '<circle cx="60" cy="56" r="20" fill="#140b3d"/>', ink: '#fff' },
  peaks: { name: 'Peaks', kind: 'pro', art: '<path d="M0 0h120v125H0Z" fill="#ff9d7a"/><path d="M0 0h120v44H0Z" fill="#f26a8d"/><path d="M0 0h120v24H0Z" fill="#a24a9e"/><circle cx="88" cy="34" r="11" fill="#fff" opacity=".9"/><path d="M-4 96 34 40l24 34 22-26 44 50v30H-4Z" fill="#34507f"/><path d="M34 40 21 59l8-3 5 7 7-8 7 5ZM80 48 68 62l8-2 5 5 6-6 6 3Z" fill="#fff"/><path d="M-4 104 26 82l30 20 26-18 42 24v20H-4Z" fill="#0b2447"/>', plate },
  candy: { name: 'Candy', kind: 'pro', art: `<path d="M0 0h120v125H0Z" fill="#fff"/>${swirl}`, plate },
  melon: { name: 'Melon', kind: 'pro', art: `<path d="M0 0h120v125H0Z" fill="#1f7a45"/><path transform="translate(60 60) scale(.9) translate(-60 -60)" d="${BODY}" fill="#e9f7d8"/><path transform="translate(60 59) scale(.82) translate(-60 -60)" d="${BODY}" fill="#f4485b"/>${seeds}` },
  racer: { name: 'Racer', kind: 'pro', art: `<path d="M0 0h120v125H0Z" fill="#fff"/>${checks}<path d="M0 45h120v24H0Z" fill="#e02f44"/>`, plate },
  saturn: { name: 'Saturn', kind: 'pro', art: '<path d="M0 0h120v125H0Z" fill="#f0a36b"/><path d="M0 18q60 14 120 0v13q-60 14-120 0ZM0 84q60 14 120 0v12q-60 14-120 0Z" fill="#d9793f"/><path d="M0 40q60 14 120 0v7q-60 14-120 0Z" fill="#fbd0a8"/>', y: 47, ink: '#031f42', over: '<path d="M7 66C-14 78-12 90 14 88c34-2 78-16 98-31 17-13 11-22-3-20 8 5 3 12-10 20C76 71 40 80 18 80 4 80 0 74 7 66Z" fill="#7c5fd6"/><path d="M3 74c-4 9 6 11 22 9 32-4 66-16 84-29" fill="none" stroke="#c9b8ff" stroke-width="2.4" stroke-linecap="round"/>' },
  penguin: { name: 'Penguin', kind: 'pro', shown: true, art: '<path d="M0 0h120v125H0Z" fill="#17263f"/><path d="M60 30c10-14 38-8 38 18 0 32-18 58-24 74H46C40 106 22 80 22 48c0-26 28-32 38-18Z" fill="#fff"/><ellipse cx="29" cy="58" rx="8" ry="5" fill="#ffb3c1"/><ellipse cx="91" cy="58" rx="8" ry="5" fill="#ffb3c1"/>', y: 80, ink: '#17263f', over: '<circle cx="42" cy="44" r="5.5" fill="#17263f"/><circle cx="78" cy="44" r="5.5" fill="#17263f"/><circle cx="44" cy="42" r="1.8" fill="#fff"/><circle cx="80" cy="42" r="1.8" fill="#fff"/><path d="M49 50q11-7 22 0-5 11-11 11t-11-11Z" fill="#ff8a3d"/>' },
  santa: { name: 'Santa', kind: 'pro', art: '<path d="M0 0h120v125H0Z" fill="#d3263a"/><path d="M52 0h16v125H52Z" fill="#fff"/><path d="M0 86h120v13H0Z" fill="#14181f"/><path d="M47 82h26v21H47Z" fill="#e8edf5"/><path d="M53 88h14v9H53Z" fill="#14181f"/>', y: 53, plate: '<circle cx="60" cy="53" r="22" fill="#fff"/>', over: '<path d="M27 14C36-14 66-26 98-10c-9 0-13 6-13 24Z" fill="#b81c30"/><rect x="19" y="8" width="76" height="13" rx="6.5" fill="#fff"/><circle cx="100" cy="-7" r="8" fill="#fff"/>' },
  aurora: { name: 'Aurora', kind: 'story', art: '<path d="M0 0h120v125H0Z" fill="#0a1f3d"/><path d="M-4 70C10 30 26 58 40 34S72 4 84 26s20 6 42-14v40C104 74 92 44 78 58S52 92 36 78 12 82-4 104Z" fill="#19c79a"/><path d="M-4 84C14 52 26 76 42 56S70 28 84 46s22 6 42-12v24C104 82 92 62 78 74S52 102 36 92 12 94-4 114Z" fill="#7df0c0"/><path d="M-4 104 18 88l8 8 12-16 14 20 10-10 14 14 16-22 12 14 20-10v42H-4Z" fill="#06122a"/><circle cx="24" cy="30" r="1.4" fill="#fff"/><circle cx="46" cy="14" r="1.6" fill="#fff"/><circle cx="66" cy="10" r="1.1" fill="#fff"/><circle cx="100" cy="68" r="1.4" fill="#fff"/><circle cx="16" cy="48" r="1.1" fill="#fff"/>', plate: '<circle cx="60" cy="56" r="21" fill="#0a1f3d"/>', ink: '#fff' },
  donut: { name: 'Donut', kind: 'story', art: `<path d="M0 0h120v125H0Z" fill="#e0a566"/><path d="M0 0h120v66c-7 0-6 14-13 14s-7-9-14-9-6 19-14 19-7-13-14-13-7 17-14 17-6-18-13-18-7 10-14 10-6-14-13-14S7 66 0 66Z" fill="#ff8fc0"/>${[[22, 30, 30, '#fff'], [40, 14, -40, '#5b95ea'], [62, 14, 70, '#fff'], [84, 20, 20, '#00c9ae'], [98, 38, -50, '#fff'], [24, 54, -20, '#00c9ae'], [34, 72, 60, '#fff'], [98, 60, 30, '#5b95ea'], [84, 78, -30, '#fff'], [52, 86, 20, '#5b95ea'], [36, 38, 80, '#7c5fd6'], [86, 38, 60, '#7c5fd6']].map(([x, y, r, c]) => `<rect x="${x - 4.5}" y="${y - 1.7}" width="9" height="3.4" rx="1.7" transform="rotate(${r} ${x} ${y})" fill="${c}"/>`).join('')}`, plate: '<circle cx="60" cy="54" r="21" fill="#fff"/>', y: 54 },
  fox: { name: 'Fox', kind: 'story', art: '<path d="M0 0h120v125H0Z" fill="#f0772e"/><path d="M0 52c20-2 40 14 60 34 20-20 40-36 60-34v73H0Z" fill="#fff"/>', y: 40, over: '<path d="M14 34 10-8 42 12ZM106 34l4-42-32 20Z" fill="#f0772e"/><path d="M18 22 16 2l16 11ZM102 22l2-20-16 11Z" fill="#4a2417"/><circle cx="37" cy="66" r="5" fill="#2b1710"/><circle cx="83" cy="66" r="5" fill="#2b1710"/><circle cx="38.5" cy="64" r="1.6" fill="#fff"/><circle cx="84.5" cy="64" r="1.6" fill="#fff"/><path d="M51 84h18q-1 10-9 11-8-1-9-11Z" fill="#2b1710"/>' },
};
export const FREE_SKINS = Object.keys(SKINS).filter((k) => SKINS[k].kind === 'free');
const known = (id) => (Object.hasOwn(SKINS, id) ? id : 'mint');

/** The balloon as SVG text. n: the number on it; none = a plain picture. */
export function balloon(id, n) {
  const k = known(id), s = SKINS[k];
  const size = String(n ?? '').length > 2 ? 24 : 32;
  return `<svg class="balloon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170" aria-hidden="true"><defs><clipPath id="skin-cut"><path d="${BODY}"/></clipPath></defs>
    <path d="M42 118 50 142M78 118 70 142" stroke="#031f42" stroke-width="2.5"/>${s.kind === 'free' ? '' : '<path class="balloon-fire" d="M60 118c8 9 8 20 0 22-8-2-8-13 0-22Z" fill="#ff7a2f"/>'}
    <g clip-path="url(#skin-cut)">${s.art}${n == null ? '' : s.plate || ''}</g>${s.over || ''}<rect x="47" y="141" width="26" height="22" rx="5" fill="#8a5a3c"/><path d="M47 148h26" stroke="#6b4229" stroke-width="3"/>
    ${n == null ? '' : `<text x="60" y="${(s.y || 56) + size * .36}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="${size}" font-weight="900" fill="${s.ink || (s.plate ? '#031f42' : '#fff')}">${Number(n)}</text>`}</svg>`;
}
