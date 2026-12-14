const crypto = require('node:crypto');
const { RawMessage } = require('../model/init-models');
const { smsQueue } = require('../config/queue');
const { SMS_REGEX, WEBHOOK, QUEUE, API } = require('../common/constant');

async function ingestSms({ text, sender }) {
  const body = String(text ?? '').trim();
  const from = String(sender ?? '').slice(0, WEBHOOK.SENDER_MAX_LENGTH);

  if (!body) {
    const err = new Error(WEBHOOK.EMPTY_BODY_ERROR);
    err.statusCode = 400;
    throw err;
  }
  if (SMS_REGEX.OTP_WEBHOOK.test(body)) {
    return { skipped: WEBHOOK.SKIPPED_OTP };
  }

  const hash = crypto.createHash('sha256').update(body).digest('hex');

  const [raw, created] = await RawMessage.findOrCreate({
    where: { hash },
    defaults: { sender: from, body },
  });

  if (!created) {
    return { skipped: WEBHOOK.SKIPPED_DUPLICATE };
  }

  const rawId = raw.id;
  await smsQueue.add(
    QUEUE.JOB_PROCESS,
    { rawId },
    { jobId: `${QUEUE.JOB_ID_PREFIX}${rawId}` }
  );
  return { queued: true, statusCode: API.HTTP_ACCEPTED };
}

module.exports = { ingestSms };