// Puts the app files in app.html under /v/<hash>/ (vercel.json maps that back to the real files).
// A new release gets a new address, so a browser never mixes old cached modules with new ones:
// that mix broke the Pro page right after a payment (22 Dec 2026). Run after any change in the app: npm run stamp
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function stamped() {
  const h = createHash('sha256');
  for (const dir of ['content', 'src', 'styles']) {
    for (const f of readdirSync(dir, { recursive: true }).map((x) => `${dir}/${x.replaceAll('\\', '/')}`).filter((x) => /\.(js|css|json)$/.test(x)).sort()) {
      h.update(f).update(readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
    }
  }
  const v = h.digest('hex').slice(0, 10);
  return readFileSync('app.html', 'utf8').replace(/(href|src)="(?:\/v\/\w+\/)?((?:src|styles)\/[^"]+)"/g, `$1="/v/${v}/$2"`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) writeFileSync('app.html', stamped());
