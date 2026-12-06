// Tells Bing, Yandex and other IndexNow engines that every sitemap URL changed.
// Bing's index feeds ChatGPT search and Copilot. Run only AFTER the deploy is live:
//   npm run indexnow
// The key file /7903c866905584cf3cbce3bc0cb987d5.txt must be reachable on the site.

import { readFileSync } from 'node:fs';

const KEY = '7903c866905584cf3cbce3bc0cb987d5';
const urlList = [...readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
urlList.push('https://6climb.com/llms.txt', 'https://6climb.com/llms-full.txt');

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: '6climb.com', key: KEY, keyLocation: `https://6climb.com/${KEY}.txt`, urlList }),
});
// 200 = accepted, 202 = accepted, key check pending; anything else is an error.
console.log(res.status, res.statusText, `${urlList.length} urls`);
if (res.status >= 300) process.exit(1);
