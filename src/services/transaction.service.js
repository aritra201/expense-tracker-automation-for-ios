const { Op, fn, col, literal } = require('sequelize');
const { Transaction } = require('../model/init-models');
const {
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPE,
  API,
  API_ERRORS,
} = require('../common/constant');
const { startOfMonthISTDateString } = require('../utils/date');

const monthDebitWhere = () => ({
  type: TRANSACTION_TYPE.DEBIT,
  txn_date: { [Op.gte]: startOfMonthISTDateString() },
});

async function getSummary() {
  const rows = await Transaction.findAll({
    attributes: [
      'category',
      [fn('SUM', col('amount')), 'total'],
      [fn('COUNT', col('id')), 'count'],
    ],
    where: monthDebitWhere(),
    group: ['category'],
    order: [[literal('total'), 'DESC']],
    raw: true,
  });

  return rows.map((row) => ({
    category: row.category,
    total: Number(row.total),
    count: Number(row.count),
  }));
}

async function listTransactions(limit = API.TRANSACTIONS_DEFAULT_LIMIT) {
  const capped = Math.min(
    Number(limit) || API.TRANSACTIONS_DEFAULT_LIMIT,
    API.TRANSACTIONS_MAX_LIMIT
  );

  const rows = await Transaction.findAll({
    attributes: [
      'id',
      'type',
      'amount',
      'counterparty',
      'account_last4',
      'category',
      'txn_date',
      'source',
    ],
    order: [
      ['txn_date', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: capped,
    raw: true,
  });

  return rows.map((row) => ({
    ...row,
    amount: Number(row.amount),
  }));
}

async function patchCategory(id, category) {
  if (!TRANSACTION_CATEGORIES.includes(category)) {
    const err = new Error(API_ERRORS.BAD_CATEGORY);
    err.statusCode = 400;
    throw err;
  }
  const updated = await Transaction.update({ category }, { where: { id } });
  return updated[0] > 0;
}

module.exports = {
  getSummary,
  listTransactions,
  patchCategory,
  TRANSACTION_CATEGORIES,
};