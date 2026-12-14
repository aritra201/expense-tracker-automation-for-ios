const crypto = require('node:crypto');
const { webhookConfig } = require('../config/config');
const { WEBHOOK } = require('../common/constant');

function safeEqual(a, b) {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  if (A.length !== B.length) return false;
  return crypto.timingSafeEqual(A, B);
}

function webhookAuth(req, res, next) {
  const secret = webhookConfig.webhookSecret || '';
  if (!secret) {
    return res.status(500).json({ error: 'WEBHOOK_SECRET not configured' });
  }
  if (!safeEqual(req.get(WEBHOOK.SECRET_HEADER) || '', secret)) {
    return res.sendStatus(401);
  }
  next();
}

module.exports = { webhookAuth };