// Prints a Pro code to send to a learner after payment.
// Usage: PRO_SECRET=… node tools/make-pro-code.mjs <days> <id>
// The secret must match PRO_SECRET in the Vercel project.
import { makeProCode } from '../api/evaluate.js';

const [days = '30', id = 'x'] = process.argv.slice(2);
if (!process.env.PRO_SECRET) { console.error('Set PRO_SECRET first.'); process.exit(1); }
console.log(makeProCode(Number(days), id, process.env.PRO_SECRET));
