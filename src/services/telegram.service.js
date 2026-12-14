const { Op } = require('sequelize');
const { telegramConfig } = require('../config/config');
const { Transaction } = require('../model/init-models');
const { TRANSACTION_TYPE } = require('../common/constant');
const { startOfMonthISTDateString } = require('../utils/date');

async function notify(text) {
  if (!telegramConfig.telegramBotToken || !telegramConfig.telegramChatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${telegramConfig.telegramBotToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: telegramConfig.telegramChatId, text }),
    });
  } catch (e) {
    console.error('telegram failed:', e.message);
  }
}

async function monthTotal() {
  const total = await Transaction.sum('amount', {
    where: {
      type: TRANSACTION_TYPE.DEBIT,
      txn_date: { [Op.gte]: startOfMonthISTDateString() },
    },
  });
  return Number(total || 0);
}

module.exports = { notify, monthTotal };