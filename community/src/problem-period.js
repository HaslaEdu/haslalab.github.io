// The storage column remains `week` so existing problems and submissions keep their ids.
export const CURRENT_MONTHLY_PERIOD = '2026-11';
export const LEGACY_MONTHLY_PERIOD = '2026-W44';
// Exclusive cutoff: 2026-12-01 00:00:00 Asia/Seoul (November 30 remains open in full).
export const MONTHLY_CLOSES_AT = Date.parse('2026-12-01T00:00:00+09:00') / 1000;
// The November set was extended to the end of December: exclusive cutoff 2027-01-01 00:00:00 Asia/Seoul
// (December 31 remains open in full). Applied once to the stored rows by extendMonthlyDeadline.
export const MONTHLY_EXTENDED_CLOSES_AT = Date.parse('2027-01-01T00:00:00+09:00') / 1000;
// Extended once more to the end of February: exclusive cutoff 2027-03-01 00:00:00 Asia/Seoul (February 28 remains open in
// full). Applied once to the stored rows by extendMonthlyToFebruary.
export const MONTHLY_FEBRUARY_CLOSES_AT = Date.parse('2027-03-01T00:00:00+09:00') / 1000;
export const isMonthPeriod = value => /^\d{4}-(?:0[1-9]|1[0-2])$/.test(value || '');
export const isProblemPeriod = value => isMonthPeriod(value) || /^\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$/.test(value || '');
export const canonicalProblemPeriod = value => value === LEGACY_MONTHLY_PERIOD ? CURRENT_MONTHLY_PERIOD : value;
export function isoMonth(t) {
  const date = new Date((t + 9 * 3600) * 1000);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}
