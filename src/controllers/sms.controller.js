const smsService = require('../services/sms.service');
const { API } = require('../common/constant');

async function receiveSms(req, res) {
  try {
    const result = await smsService.ingestSms({
      text: req.body?.text,
      sender: req.body?.sender,
    });

    if (result.skipped) {
      return res.json({ skipped: result.skipped });
    }
    if (result.statusCode === API.HTTP_ACCEPTED) {
      return res.status(API.HTTP_ACCEPTED).json({ queued: true });
    }
    return res.json(result);
  } catch (err) {
    if (err.statusCode === 400) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err);
    return res.sendStatus(500);
  }
}

module.exports = { receiveSms };