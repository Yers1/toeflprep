// Sets that left the bank. A separate file, so that a tab opened before the change finds it too.
import ets from './bank/ets_writing.js';

export const retired = (task, id) => ets[task]?.find((s) => s.id === id) || null;
