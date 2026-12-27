// Tabs opened before 22 Dec 2026 ask for screens at /src/views/ and have no reload of their own (src/main.js):
// a paying learner could not open Practice Test 2 in one. vercel.json sends those requests here. Newer tabs use /v/<hash>/.
let last = Date.now();
try { last = +sessionStorage.getItem('tp3:reload'); sessionStorage.setItem('tp3:reload', Date.now()); } catch { /* no storage: no reload, or it could loop */ }
const fresh = Date.now() - last >= 60000;
if (fresh) location.reload();

export default () => {
  if (fresh) return new Promise(() => {}); // the page is loading again
  throw new Error('6climb was updated. Close this tab and open 6climb.com again. Your results are saved.');
};
