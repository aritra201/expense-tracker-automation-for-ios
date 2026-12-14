const express = require('express');
const { webhookAuth } = require('../middlewares/webhookAuth');
const smsController = require('../controllers/sms.controller');
const transactionController = require('../controllers/transaction.controller');
const healthController = require('../controllers/health.controller');

const router = express.Router();

router.get('/health', healthController.health);
router.post('/sms', webhookAuth, smsController.receiveSms);
router.get('/summary', webhookAuth, transactionController.summary);
router.get('/transactions', webhookAuth, transactionController.list);
router.patch('/transactions/:id', webhookAuth, transactionController.patchCategory);

module.exports = router;