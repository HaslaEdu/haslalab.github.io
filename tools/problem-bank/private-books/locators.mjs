// Stable bank locators for the members-only textbooks (problem-bank/private-textbooks.mjs).
// A locator is the book's own chapter and printed number. A number that repeats inside one chapter (Russian
// olympiads append five papers numbered 1-5 again) takes a ~2, ~3 ... suffix in pack order. Pack ordinals are not
// used, because a corrected pack can insert a problem (the Goldstein fix added one) and shift every ordinal after it.
// No book text lives in this repository: the pack itself stays in the private R2 bucket.
export const PRIVATE_BOOKS = ['goldstein', 'guopei', 'savchenko', 'estonian', 'russian', 'general', 'aptitude', 'halliday', 'perfect'];
// Feynman is lectures: the pack has volumes and chapters, no problems.
export const LECTURE_BOOKS = ['feynman'];

const clean = value => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

export function locatorBase(row) {
  const number = clean(row.number);
  if (!number) throw Error('Private textbook row without a printed number: ordinal ' + row.ordinal);
  return (clean(row.chapter) || '-') + '/' + number;
}

// rows in pack order (ordinal ascending) -> the same rows with a locator each
export function withLocators(rows) {
  const seen = new Map();
  return [...rows].sort((a, b) => a.ordinal - b.ordinal).map(row => {
    const base = locatorBase(row), n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return {...row, locator: n === 1 ? base : base + '~' + n};
  });
}
