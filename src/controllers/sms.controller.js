const smsService = require('../services/sms.service');
const { success, error } = require('../utils/responseBuilder');

const smsSend = async (req, res) => {
  try {
    // TODO: Implement SMS send logic
    return success.ok(res, result.message || 'SMS sent successfully', result.data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 401) {
      return error.unauthorized(res, err.message);
    }
    if (err.statusCode === 403) {
      return error.forbidden(res, err.message);
    }
    return error.internal(res, "SMS send failed", err);
  }
};



module.exports = {
  smsSend,
};