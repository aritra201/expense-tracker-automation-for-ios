const {
  listDebitsInPeriod,
  sumDebitsInPeriod,
} = require('./expense-query.service');
const { notify, monthTotal } = require('./telegram.service');
const { formatISTDisplayDate, formatISTDateTime, formatISTYmd } = require('../utils/date');
const { FORMAT } = require('../common/constant');

const fmt = (n) =>
  Number(n).toLocaleString(FORMAT.AMOUNT_LOCALE, { maximumFractionDigits: 2 });

function formatExpenseLine(row, index) {
  const who = row.counterparty ? ` · ${row.counterparty}` : '';
  const when = row.received_at
    ? formatISTDateTime(row.received_at)
    : formatISTDisplayDate(row.txn_date);
  return `${index}. ₹${fmt(row.amount)}${who}\n   ${row.category} · ${when}`;
}

function buildDayEndMessage(ymd, sumInfo, rows, monthSpend) {
  const dateLabel = formatISTDisplayDate(ymd);
  const lines = [];

  lines.push(`📊 Day end summary — ${dateLabel}`);
  lines.push('');

  if (!sumInfo.count) {
    lines.push("Today you spent ₹0 (no debits recorded).");
  } else {
    lines.push(`Today you spent ₹${fmt(sumInfo.total)} (${sumInfo.count} expense(s)).`);
    lines.push(`This month so far: ₹${fmt(monthSpend)}`);
    lines.push('');
    lines.push('Today’s expenses:');
    rows.forEach((row, i) => lines.push(formatExpenseLine(row, i + 1)));
    if (sumInfo.count > rows.length) {
      lines.push(`\n(showing ${rows.length} of ${sumInfo.count})`);
    }
  }

  return lines.join('\n');
}

async function sendDayEndSummary(forYmd = formatISTYmd()) {
  const sumInfo = await sumDebitsInPeriod(forYmd, forYmd);
  const rows = await listDebitsInPeriod(forYmd, forYmd, 20);
  const monthSpend = await monthTotal();
  const text = buildDayEndMessage(forYmd, sumInfo, rows, monthSpend);
  await notify(text);
}

module.exports = { sendDayEndSummary, buildDayEndMessage };