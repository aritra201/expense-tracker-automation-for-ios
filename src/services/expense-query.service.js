const { Op } = require('sequelize');
const { Transaction, RawMessage } = require('../model/init-models');
const { TRANSACTION_TYPE, FORMAT } = require('../common/constant');
const { formatISTDateTime, formatPeriodHeading } = require('../utils/date');

const fmt = (n) =>
  Number(n).toLocaleString(FORMAT.AMOUNT_LOCALE, { maximumFractionDigits: 2 });

function debitDateWhere(start, end) {
  return {
    type: TRANSACTION_TYPE.DEBIT,
    txn_date: { [Op.between]: [start, end] },
  };
}

function formatExpenseWhen(row) {
  if (row.received_at) return formatISTDateTime(row.received_at);
  if (row.txn_date) return `${formatISTDateTime(`${row.txn_date}T12:00:00+05:30`)} (SMS date)`;
  return '—';
}

async function listDebitsInPeriod(start, end, limit = 100) {
  const rows = await Transaction.findAll({
    attributes: ['id', 'amount', 'counterparty', 'category', 'txn_date', 'raw_id'],
    include: [
      {
        model: RawMessage,
        as: 'rawMessage',
        attributes: ['received_at'],
        required: false,
      },
    ],
    where: debitDateWhere(start, end),
    order: [
      ['txn_date', 'DESC'],
      ['id', 'DESC'],
    ],
    limit,
  });

  return rows.map((r) => ({
    id: r.id,
    amount: Number(r.amount),
    counterparty: r.counterparty,
    category: r.category,
    txn_date: r.txn_date,
    received_at: r.rawMessage?.received_at ?? null,
  }));
}

async function sumDebitsInPeriod(start, end) {
  const total = await Transaction.sum('amount', { where: debitDateWhere(start, end) });
  const count = await Transaction.count({ where: debitDateWhere(start, end) });
  return { total: Number(total || 0), count };
}

function formatListReply(label, start, end, rows, sumInfo) {
  const heading = formatPeriodHeading(label, start, end);

  if (!rows.length) {
    return `${heading}\nNo debit expenses found in your records.`;
  }

  const lines = rows.map((r, i) => {
    const who = r.counterparty ? ` · ${r.counterparty}` : '';
    const when = formatExpenseWhen(r);
    return `${i + 1}. ₹${fmt(r.amount)}${who}\n   ${r.category} · ${when}`;
  });

  let text = `${heading}\n${rows.length} expense(s) · Total ₹${fmt(sumInfo.total)}\n\n${lines.join('\n\n')}`;
  if (sumInfo.count > rows.length) {
    text += `\n\n(showing ${rows.length} of ${sumInfo.count})`;
  }
  return text;
}

function formatTotalReply(label, start, end, sumInfo) {
  const heading = formatPeriodHeading(label, start, end);
  if (!sumInfo.count) {
    return `${heading}\nTotal ₹0 — no debit expenses found.`;
  }
  return `${heading}\nTotal ₹${fmt(sumInfo.total)} (${sumInfo.count} expense(s))`;
}

async function answerStructuredExpense(intent) {
  const { mode, start, end, label } = intent;
  const sumInfo = await sumDebitsInPeriod(start, end);

  if (mode === 'total') {
    return formatTotalReply(label, start, end, sumInfo);
  }

  const rows = await listDebitsInPeriod(start, end);
  return formatListReply(label, start, end, rows, sumInfo);
}

module.exports = {
  listDebitsInPeriod,
  sumDebitsInPeriod,
  answerStructuredExpense,
};