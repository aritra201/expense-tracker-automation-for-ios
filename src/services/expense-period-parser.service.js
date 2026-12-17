const {
  formatISTYmd,
  addDaysYmd,
  startOfWeekMondayYmd,
  startOfMonthISTDateString,
  previousMonthRange,
  parseDateToken,
} = require('../utils/date');

/** Spend and expense wording are equivalent everywhere below. */
const MONEY_CUE = /\b(spends?|spent|expenses?|spending)\b/i;

const PERIOD_KEYWORDS =
  /today|yesterday|yesterdate|previous\s+day|this\s+week|last\s+week|previous\s+week|this\s+month|last\s+month|previous\s+month|\d{1,2}[/-]\d{1,2}|\d{1,2}\s+[a-z]{3}/i;

const EXTRA_MONEY_CUE =
  /\bdebit\b|\bpayment\b|\btransaction\b|₹|\brs\b|\binr\b|\bhow\s+much\b/i;

function mentionsMoney(text) {
  return MONEY_CUE.test(text) || EXTRA_MONEY_CUE.test(text);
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
  if (MONEY_CUE.test(text)) return 'total';
  return 'list';
}

function periodLabel(name, text) {
  return MONEY_CUE.test(text) ? `${name} spend` : name;
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/\byesterdate\b/g, 'yesterday')
    .replace(/\bexpenses\b/g, 'spend')
    .replace(/\bexpense\b/g, 'spend');
}

function parsePeriod(text) {
  const lower = normalizeText(text);
  const today = formatISTYmd();

  const moneyOn = lower.match(
    /\bspends?\s+(?:on\s+)?(today|yesterday|previous\s+day|this\s+week|last\s+week|previous\s+week|this\s+month|last\s+month|previous\s+month|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-z]{3,9}(?:\s+\d{2,4})?)\b/i
  );
  if (moneyOn) {
    const token = moneyOn[1];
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
    if (/\b(last|previous)\s+week\b/i.test(token)) {
      const thisWeekStart = startOfWeekMondayYmd(today);
      const end = addDaysYmd(thisWeekStart, -1);
      return {
        start: startOfWeekMondayYmd(end),
        end,
        label: 'Previous week spend',
      };
    }
    if (/\bthis\s+month\b/i.test(token)) {
      return {
        start: startOfMonthISTDateString(today),
        end: today,
        label: 'This month spend',
      };
    }
    if (/\b(last|previous)\s+month\b/i.test(token)) {
      const { start, end } = previousMonthRange(today);
      return { start, end, label: 'Previous month spend' };
    }
    const d = parseDateToken(token);
    if (d) return { start: d, end: d, label: `${d} spend` };
  }

  const rangeWithSpend = lower.match(
    /\b(?:from|between)\s+(.+?)\s+(?:to|and|-)\s+(.+?)\s+spend\b/i
  );
  if (rangeWithSpend) {
    const start = parseDateToken(rangeWithSpend[1]);
    const end = parseDateToken(rangeWithSpend[2]);
    if (start && end) {
      return { start, end, label: `Spend ${start} → ${end}` };
    }
  }

  const range =
    lower.match(/\b(?:from|between)\s+(.+?)\s+(?:to|and|-)\s+(.+?)(?:\s|$)/i) ||
    lower.match(/\b(.+?)\s+to\s+(.+?)(?:\s|$)/i);

  if (range) {
    const start = parseDateToken(range[1]);
    const end = parseDateToken(range[2]);
    if (start && end) {
      const label = MONEY_CUE.test(lower)
        ? `Spend ${start} → ${end}`
        : `${start} → ${end}`;
      return { start, end, label };
    }
  }

  if (/\bthis\s+week\b/i.test(lower)) {
    return {
      start: startOfWeekMondayYmd(today),
      end: today,
      label: periodLabel('This week', text),
    };
  }

  if (/\b(last|previous)\s+week\b/i.test(lower)) {
    const thisWeekStart = startOfWeekMondayYmd(today);
    const end = addDaysYmd(thisWeekStart, -1);
    const start = startOfWeekMondayYmd(end);
    return { start, end, label: periodLabel('Previous week', text) };
  }

  if (/\bthis\s+month\b/i.test(lower)) {
    return {
      start: startOfMonthISTDateString(today),
      end: today,
      label: periodLabel('This month', text),
    };
  }

  if (/\b(last|previous)\s+month\b/i.test(lower)) {
    const { start, end } = previousMonthRange(today);
    return { start, end, label: periodLabel('Previous month', text) };
  }

  if (/\btoday\b/i.test(lower)) {
    return { start: today, end: today, label: periodLabel('Today', text) };
  }

  if (/\b(yesterday|previous\s+day)\b/i.test(lower)) {
    const day = addDaysYmd(today, -1);
    return { start: day, end: day, label: periodLabel('Yesterday', text) };
  }

  const dateThenMoney = lower.match(
    /\b(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-z]{3,9}(?:\s+\d{2,4})?)\s+spend\b/i
  );
  if (dateThenMoney) {
    const d = parseDateToken(dateThenMoney[1]);
    if (d) return { start: d, end: d, label: `${d} spend` };
  }

  const onDate = lower.match(
    /\b(?:on\s+)?(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-z]{3,9}(?:\s+\d{2,4})?)\b/i
  );
  if (onDate) {
    const d = parseDateToken(onDate[1]);
    if (d) {
      const label = MONEY_CUE.test(text) ? `${d} spend` : d;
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

  if (!mentionsMoney(trimmed) && !wantsTotal(trimmed)) {
    return null;
  }

  return { mode: resolveMode(trimmed), ...period };
}

module.exports = { parseExpenseIntent };