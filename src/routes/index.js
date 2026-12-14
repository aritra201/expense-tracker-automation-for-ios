const express = require('express');
const expenseRoutes = require('./sms.route');

const router = express.Router();

router.use('/', expenseRoutes);

module.exports = router;