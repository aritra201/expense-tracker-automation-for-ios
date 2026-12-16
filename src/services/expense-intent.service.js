const { parseExpenseIntent } = require('./expense-period-parser.service');
const { answerStructuredExpense } = require('./expense-query.service');

async function tryStructuredAnswer(message) {
  const intent = parseExpenseIntent(message);
  if (!intent) return null;
  return answerStructuredExpense(intent);
}

module.exports = { tryStructuredAnswer, parseExpenseIntent };