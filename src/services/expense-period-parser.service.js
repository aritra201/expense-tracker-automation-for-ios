const {
  formatISTYmd,
  addDaysYmd,
  startOfWeekMondayYmd,
  startOfMonthISTDateString,
  previousMonthRange,
  parseDateToken,
} = require('../utils/date');

const PERIOD_KEYWORDS =
  /today|yesterday|previous\s+day|this\s+week|last\s+week|previous\s+week|this\s+month|last\s+month|previous\s+month|\d{1,2}[/-]\d{1,2}|\d{1,2}\s+[a-z]{3}/i;

const EXPENSE_QUERY =
  /expense|spent|spend|spending|debit|payment|transaction|₹|\brs\b|\binr\b|how\s+much/i;

function wantsList(text) {
  return /\b(all|list|show|give\s+me|transactions|breakdown|details)\b/i.test(text);
}

function wantsTotal(text) {
  return /\b(total|amount|how\s+much|sum)\b/i.test(text);
}

function parsePeriod(text) {
  const lower = text.toLowerCase();
  const today = formatISTYmd();

  const range =
    lower.match(
      /\b(?:from|between)\s+(.+?)\s+(?:to|and|-)\s+(.+?)(?:\s|$)/i
    ) || lower.match(/\b(.+?)\s+to\s+(.+?)(?:\s|$)/i);

  if (range) {
    const start = parseDateToken(range[1]);
    const end = parseDateToken(range[2]);
    if (start && end) {
      return { start, end, label: `${start} → ${end}` };
    }
  }

  if (/\bthis\s+week\b/i.test(lower)) {
    const start = startOfWeekMondayYmd(today);
    return { start, end: today, label: 'This week' };
  }

  if (/\b(last|previous)\s+week\b/i.test(lower)) {
    const thisWeekStart = startOfWeekMondayYmd(today);
    const end = addDaysYmd(thisWeekStart, -1);
    const start = startOfWeekMondayYmd(end);
    return { start, end, label: 'Previous week' };
  }

  if (/\bthis\s+month\b/i.test(lower)) {
    const start = startOfMonthISTDateString(today);
    return { start, end: today, label: 'This month' };
  }

  if (/\b(last|previous)\s+month\b/i.test(lower)) {
    const { start, end } = previousMonthRange(today);
    return { start, end, label: 'Previous month' };
  }

  if (/\btoday\b/i.test(lower)) {
    return { start: today, end: today, label: 'Today' };
  }

  if (/\b(yesterday|previous\s+day)\b/i.test(lower)) {
    const day = addDaysYmd(today, -1);
    return { start: day, end: day, label: 'Yesterday' };
  }

  const onDate = lower.match(/\b(?:on\s+)?(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-z]{3,9}(?:\s+\d{2,4})?)\b/i);
  if (onDate) {
    const d = parseDateToken(onDate[1]);
    if (d) return { start: d, end: d, label: d };
  }

  return null;
}

/**
 * @returns {null | { mode: 'list'|'total', start: string, end: string, label: string }}
 */
function parseExpenseIntent(text) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const hasExpenseCue = EXPENSE_QUERY.test(trimmed) || PERIOD_KEYWORDS.test(trimmed);
  if (!hasExpenseCue) return null;

  const period = parsePeriod(trimmed);
  if (!period) return null;

  let mode = 'list';
  if (wantsTotal(trimmed) && !wantsList(trimmed)) mode = 'total';
  else if (wantsList(trimmed)) mode = 'list';
  else if (wantsTotal(trimmed)) mode = 'total';

  return { mode, ...period };
}

module.exports = { parseExpenseIntent };