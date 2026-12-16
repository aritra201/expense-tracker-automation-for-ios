const { TIME, SMS_MONTHS } = require('../common/constant');

function formatISTYmd(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME.TIMEZONE }).format(date);
}

function getISTHourMinute(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME.TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  return {
    hour: Number(parts.find((p) => p.type === 'hour').value),
    minute: Number(parts.find((p) => p.type === 'minute').value),
  };
}

/** e.g. 16 Dec 2026, 7:45 pm (IST) */
function formatISTDateTime(value) {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: TIME.TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(dt);
}

/** e.g. 16 Dec 2026 from YYYY-MM-DD */
function formatISTDisplayDate(ymd) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: TIME.TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

function formatPeriodHeading(label, start, end) {
  if (start === end) {
    return `${label} (${formatISTDisplayDate(start)})`;
  }
  return `${label} (${formatISTDisplayDate(start)} – ${formatISTDisplayDate(end)})`;
}

/** @param {string} ymd YYYY-MM-DD @param {number} days */
function addDaysYmd(ymd, days) {
  const [y, m, d] = ymd.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}

function startOfWeekMondayYmd(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const sinceMonday = (dow + 6) % 7;
  return addDaysYmd(ymd, -sinceMonday);
}

function endOfMonthYmd(ymd) {
  const [y, m] = ymd.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

function startOfMonthISTDateString(refYmd = formatISTYmd()) {
  const [y, m] = refYmd.split('-');
  return `${y}-${m}-01`;
}

function previousMonthRange(refYmd = formatISTYmd()) {
  const [y, m] = refYmd.split('-').map(Number);
  const prev = m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 };
  const start = `${prev.y}-${String(prev.m).padStart(2, '0')}-01`;
  const end = endOfMonthYmd(start);
  return { start, end };
}

/** Parse 16 Dec 2026 / 16-12-2026 / 2026-12-16 from a substring */
function parseDateToken(token) {
  const t = token.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;

  m = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  }

  m = t.match(/^(\d{1,2})\s*([A-Za-z]{3,9})(?:\s+(\d{2,4}))?$/i);
  if (m) {
    const mon = SMS_MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (!mon) return null;
    const y = m[3]
      ? m[3].length === 2
        ? 2000 + Number(m[3])
        : Number(m[3])
      : Number(formatISTYmd().slice(0, 4));
    return `${y}-${String(mon).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  }

  return null;
}

module.exports = {
  formatISTYmd,
  getISTHourMinute,
  formatISTDateTime,
  formatISTDisplayDate,
  formatPeriodHeading,
  addDaysYmd,
  startOfWeekMondayYmd,
  endOfMonthYmd,
  startOfMonthISTDateString,
  previousMonthRange,
  parseDateToken,
};