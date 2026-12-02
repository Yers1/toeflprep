// /ru: the same landing (index.html already holds RU and EN text), served with a
// Russian <head> so Google shows a Russian title and snippet to Russian searches.
// No copy of the page: it is read from / on each request, so it never drifts.

export const config = { matcher: '/ru', runtime: 'nodejs' };

const TITLE = '6climb — подготовка к TOEFL iBT 2026 с ИИ-разбором';
const DESC = 'Тренажёр нового TOEFL iBT 2026: все 12 типов заданий, адаптивные пробные тесты, ИИ-разбор Writing и Speaking по критериям ETS и трекер повторяющихся ошибок с правилами на русском. Начни бесплатно.';
const OG_DESC = 'Все 12 типов заданий, адаптивные пробные тесты и ИИ-разбор по критериям ETS. Начни бесплатно.';
const URL_RU = 'https://6climb.com/ru';

export function toRussian(html) {
  return html
    .replace('<html lang="en" data-lang="en">', '<html lang="ru" data-lang="ru">')
    .replace(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${DESC}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${TITLE}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${OG_DESC}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${URL_RU}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${URL_RU}`)
    // the page picks its language from the browser; /ru always opens in Russian
    .replace("localStorage.getItem('6c:lang') || (/^(ru|kk|uk|be)/i.test(navigator.language) ? 'ru' : 'en')", "'ru'");
}

export default async function middleware(request) {
  const res = await fetch(new URL('/', request.url));
  if (!res.ok) return res;
  return new Response(toRussian(await res.text()), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=600' },
  });
}
