// Pro that ends within 5 days: Home and the Pro page then offer 30 more, added to the days that are left (api/pro.js).
// A file of its own: a tab opened before this release keeps its old access.js, and a new name in it would break the page.
import { aiQuota } from './store.js';

export function proEnding() {
  const { pro, proUntil } = aiQuota();
  return pro && proUntil - Date.now() < 5 * 864e5 ? proUntil : 0;
}
