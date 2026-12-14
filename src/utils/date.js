const { TIME } = require('../common/constant');

/** First day of current month in Asia/Kolkata (YYYY-MM-DD). */
function startOfMonthISTDateString() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME.TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year').value;
  const month = parts.find((p) => p.type === 'month').value;
  return `${year}-${month}-01`;
}

module.exports = { startOfMonthISTDateString };