const {
  CATEGORY_RULES,
  SMS_MONTHS,
  SMS_REGEX,
  TRANSACTION_TYPE,
  DEFAULT_CATEGORY,
  TIME,
} = require('../common/constant');

function guessCategory(name = '') {
  for (const [cat, re] of CATEGORY_RULES) if (re.test(name)) return cat;
  return DEFAULT_CATEGORY;
}

function todayIST() {
  return new Date(Date.now() + TIME.IST_OFFSET_MS).toISOString().slice(0, 10);
}

function parseAmount(t) {
  const m =
    t.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i) ||
    t.match(/(?:debited|credited)\s+(?:by|with|for)\s+([\d,]+(?:\.\d{1,2})?)/i);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

function parseDate(t) {
  let m = t.match(/\b(\d{1,2})[-/ ]?([A-Za-z]{3})[-/ ]?(\d{2,4})\b/);
  if (m && SMS_MONTHS[m[2].toLowerCase()]) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${String(SMS_MONTHS[m[2].toLowerCase()]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  m = t.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return null;
}

function parseAccount(t) {
  const m = t.match(/(?:a\/c|ac|account)\s*(?:no\.?)?\s*[xX*]*\s*(\d{4})\b/i);
  return m ? m[1] : null;
}

function parseCounterparty(t, type) {
  const stop = String.raw`(?=\s+(?:on|via|ref|upi|utr|not|if|call|avl|bal)\b|[.,;]|$)`;
  const name = String.raw`([A-Za-z0-9][A-Za-z0-9 .&'@_-]{1,40}?)`;
  const re =
    type === TRANSACTION_TYPE.DEBIT
      ? new RegExp(String.raw`\b(?:to|at)\s+(?!a\/c)${name}${stop}`, 'i')
      : new RegExp(String.raw`\bfrom\s+(?!a\/c)${name}${stop}`, 'i');
  const m = t.match(re);
  return m ? m[1].trim().replace(/\s+/g, ' ') : null;
}

function regexParse(text) {
  const t = text.replace(/\s+/g, ' ').trim();

  if (SMS_REGEX.OTP_PARSER.test(t) || SMS_REGEX.FAIL.test(t)) {
    return { type: TRANSACTION_TYPE.OTHER };
  }

  const isDebit = SMS_REGEX.DEBIT.test(t);
  const isCredit = SMS_REGEX.CREDIT.test(t);
  if (isDebit === isCredit) return null;

  const type = isDebit ? TRANSACTION_TYPE.DEBIT : TRANSACTION_TYPE.CREDIT;
  const amount = parseAmount(t);
  if (!amount) return null;

  const counterparty = parseCounterparty(t, type);
  return {
    type,
    amount,
    counterparty,
    account_last4: parseAccount(t),
    date: parseDate(t) || todayIST(),
    category:
      type === TRANSACTION_TYPE.DEBIT ? guessCategory(counterparty || t) : DEFAULT_CATEGORY,
  };
}

module.exports = { regexParse, guessCategory };