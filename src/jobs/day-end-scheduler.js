const { telegramConfig } = require('../config/config');
const { formatISTYmd, getISTHourMinute } = require('../utils/date');
const { sendDayEndSummary } = require('../services/day-end-summary.service');

let lastSentYmd = null;

function parseDayEndClock() {
  const raw = telegramConfig.dayEndTime || '23:59';
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) {
    console.warn('Invalid TELEGRAM_DAY_END_TIME, using 23:59 IST');
    return { hour: 23, minute: 59 };
  }
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

function startDayEndScheduler() {
  if (!telegramConfig.dayEndEnabled) {
    console.log('day-end summary: disabled (TELEGRAM_DAY_END_ENABLED=false)');
    return;
  }

  if (!telegramConfig.telegramBotToken || !telegramConfig.telegramChatId) {
    console.warn('day-end summary: set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID');
    return;
  }

  const target = parseDayEndClock();
  const label = `${String(target.hour).padStart(2, '0')}:${String(target.minute).padStart(2, '0')}`;

  setInterval(async () => {
    try {
      const today = formatISTYmd();
      const now = getISTHourMinute();
      if (now.hour === target.hour && now.minute === target.minute && lastSentYmd !== today) {
        await sendDayEndSummary(today);
        lastSentYmd = today;
        console.log('day-end summary sent for', today);
      }
    } catch (err) {
      console.error('day-end summary failed:', err.message);
    }
  }, 60_000);

  console.log(`day-end summary scheduled daily at ${label} IST`);
}

module.exports = { startDayEndScheduler };