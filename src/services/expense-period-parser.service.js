const {
  formatISTYmd,
  addDaysYmd,
  startOfWeekMondayYmd,
  startOfMonthISTDateString,
  previousMonthRange,
  parseDateToken,
} = require('../utils/date');

const PERIOD_KEYWORDS =
  /today|yesterday|yesterdate|previous\s+day|this\s+week|last\s+week|previous\s+week|this\s+month|last\s+month|previous\s+month|\d{1,2}[/-]\d{1,2}|\d{1,2}\s+[a-z]{3}/i;

const SPEND_OR_EXPENSE = /\bspends?\b|\bspent\b|\bexpenses?\b|\bspending\b/i;

const EXPENSE_QUERY =
  /expense|spent|spend|spending|debit|payment|transaction|₹|\brs\b|\binr\b|how\s+much/i;

function mentionsSpendOrExpense(text) {
  return SPEND_OR_EXPENSE.test(text) || EXPENSE_QUERY.test(text);
}

function wantsList(text) {
  return /\b(all|list|show|give\s+me|transactions|breakdown|details)\b/i.test(text);
}

function wantsTotal(text) {
  return /\b(total|amount|how\s+much|sum)\b/i.test(text);
}

function resolveMode(text) {
  if (wantsList(text)) return 'list';
  if (wantsTotal(text)) return 'total';
  // "today spend", "16 dec spend" → total unless user asked for a list
  if (SPEND_OR_EXPENSE.test(text)) return 'total';
  return 'list';
}

function normalizeText(text) {
  return text.toLowerCase().replace(/\byesterdate\b/g, 'yesterday');
}

function parsePeriod(text) {
  const lower = normalizeText(text);
  const today = formatISTYmd();

  const spendOn = lower.match(
    /\bspends?\s+(?:on\s+)?(today|yesterday|previous\s+day|this\s+week|this\s+month|last\s+month|previous\s+month|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-z]{3,9}(?:\s+\d{2,4})?)\b/i
  );
  if (spendOn) {
    const token = spendOn[1];
    if (token === 'today') {
      return { start: today, end: today, label: 'Today spend' };
    }
    if (token === 'yesterday' || token === 'previous day') {
      const day = addDaysYmd(today, -1);
      return { start: day, end: day, label: 'Yesterday spend' };
    }
    if (/\bthis\s+week\b/i.test(token)) {
      return {
        start: startOfWeekMondayYmd(today),
        end: today,
        label: 'This week spend',
      };
    }
    if (/\bthis\s+month\b/i.test(token)) {
      return {
        start: startOfMonthISTDateString(today),
        end: today,
        label: 'This month spend',
      };
    }
    const d = parseDateToken(token);
    if (d) return { start: d, end: d, label: `${d} spend` };
  }

  const range =
    lower.match(/\b(?:from|between)\s+(.+?)\s+(?:to|and|-)\s+(.+?)(?:\s|$)/i) ||
    lower.match(/\b(.+?)\s+to\s+(.+?)(?:\s|$)/i);

  if (range) {
    const start = parseDateToken(range[1]);
    const end = parseDateToken(range[2]);
    if (start && end) {
      return { start, end, label: `Spend ${start} → ${end}` };
    }
  }

  if (/\bthis\s+week\b/i.test(lower)) {
    const start = startOfWeekMondayYmd(today);
    const label = SPEND_OR_EXPENSE.test(lower) ? 'This week spend' : 'This week';
    return { start, end: today, label };
  }

  if (/\b(last|previous)\s+week\b/i.test(lower)) {
    const thisWeekStart = startOfWeekMondayYmd(today);
    const end = addDaysYmd(thisWeekStart, -1);
    const start = startOfWeekMondayYmd(end);
    const label = SPEND_OR_EXPENSE.test(lower) ? 'Previous week spend' : 'Previous week';
    return { start, end, label };
  }

  if (/\bthis\s+month\b/i.test(lower)) {
    const start = startOfMonthISTDateString(today);
    const label = SPEND_OR_EXPENSE.test(lower) ? 'This month spend' : 'This month';
    return { start, end: today, label };
  }

  if (/\b(last|previous)\s+month\b/i.test(lower)) {
    const { start, end } = previousMonthRange(today);
    const label = SPEND_OR_EXPENSE.test(lower) ? 'Previous month spend' : 'Previous month';
    return { start, end, label };
  }

  if (/\btoday\b/i.test(lower)) {
    const label = SPEND_OR_EXPENSE.test(lower) ? 'Today spend' : 'Today';
    return { start: today, end: today, label };
  }

  if (/\b(yesterday|previous\s+day)\b/i.test(lower)) {
    const day = addDaysYmd(today, -1);
    const label = SPEND_OR_EXPENSE.test(lower) ? 'Yesterday spend' : 'Yesterday';
    return { start: day, end: day, label };
  }

  const dateThenSpend = lower.match(
    /\b(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-z]{3,9}(?:\s+\d{2,4})?)\s+spends?\b/i
  );
  if (dateThenSpend) {
    const d = parseDateToken(dateThenSpend[1]);
    if (d) return { start: d, end: d, label: `${d} spend` };
  }

  const onDate = lower.match(
    /\b(?:on\s+)?(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-z]{3,9}(?:\s+\d{2,4})?)\b/i
  );
  if (onDate) {
    const d = parseDateToken(onDate[1]);
    if (d) {
      const label = SPEND_OR_EXPENSE.test(lower) ? `${d} spend` : d;
      return { start: d, end: d, label };
    }
  }

  return null;
}

/**
 * @returns {null | { mode: 'list'|'total', start: string, end: string, label: string }}
 */
function parseExpenseIntent(text) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const period = parsePeriod(trimmed);
  if (!period) return null;

  if (
    !mentionsSpendOrExpense(trimmed) &&
    !EXPENSE_QUERY.test(trimmed) &&
    !wantsTotal(trimmed)
  ) {
    return null;
  }

  return { mode: resolveMode(trimmed), ...period };
}

module.exports = { parseExpenseIntent };