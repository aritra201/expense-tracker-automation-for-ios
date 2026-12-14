const transactionService = require('../services/transaction.service');

async function summary(req, res) {
  try {
    const rows = await transactionService.getSummary();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.sendStatus(500);
  }
}

async function list(req, res) {
  try {
    const rows = await transactionService.listTransactions(req.query.limit);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.sendStatus(500);
  }
}

async function patchCategory(req, res) {
  try {
    const ok = await transactionService.patchCategory(req.params.id, req.body?.category);
    if (!ok) return res.sendStatus(404);
    res.sendStatus(200);
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err);
    res.sendStatus(500);
  }
}

module.exports = { summary, list, patchCategory };