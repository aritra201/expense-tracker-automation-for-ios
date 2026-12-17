// Database table names
const TABLE = {
  RAW_MESSAGES: 'raw_messages',
  TRANSACTIONS: 'transactions',
};

// `raw_messages.status`
const RAW_MESSAGE_STATUS = {
  PENDING: 'pending',
  DONE: 'done',
  IGNORED: 'ignored',
  FAILED: 'failed',
};

const RAW_MESSAGE_ERRORS = {
  UNRECOGNISED_FORMAT: 'unrecognised format',
};

// Parsed / stored transaction direction
const TRANSACTION_TYPE = {
  DEBIT: 'debit',
  CREDIT: 'credit',
  OTHER: 'other',
};

const TRANSACTION_TYPES_DB = [TRANSACTION_TYPE.DEBIT, TRANSACTION_TYPE.CREDIT];

const TRANSACTION_CLASSIFICATION_TYPES = [
  TRANSACTION_TYPE.DEBIT,
  TRANSACTION_TYPE.CREDIT,
  TRANSACTION_TYPE.OTHER,
];

const TRANSACTION_SOURCE = {
  REGEX: 'regex',
  GEMINI: 'gemini',
};

const DEFAULT_CATEGORY = 'Other';

const TRANSACTION_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Health',
  'Transfer',
  DEFAULT_CATEGORY,
];

// Regex category hints (name → pattern)
const CATEGORY_RULES = [
  ['Food', /swiggy|zomato|dominos|kfc|mcdonald|restaurant|cafe|bakery|hotel|biryani/i],
  ['Travel', /uber|ola|rapido|irctc|redbus|makemytrip|metro|fuel|petrol|indigo|railway/i],
  ['Shopping', /amazon|flipkart|myntra|meesho|ajio|bigbasket|blinkit|zepto|mart/i],
  ['Bills', /airtel|jio|vodafone|vi\b|electric|bescom|wbsedcl|gas|broadband|recharge|insurance|lic/i],
  ['Health', /pharma|apollo|medplus|hospital|clinic|diagnostic|1mg|medical/i],
];

const SMS_MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

// SMS parsing patterns
const SMS_REGEX = {
  OTP_WEBHOOK: /\botp\b|verification code|one.time password/i,
  OTP_PARSER: /\botp\b|verification code|one.time password|do not share/i,
  FAIL: /\b(fail(ed)?|declin(ed)?|reversed|unsuccessful|insufficient|pending)\b/i,
  DEBIT: /\b(debited|spent|paid|sent|withdrawn|purchase)\b/i,
  CREDIT: /\b(credited|received|deposited|refund(ed)?)\b/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
};

//iPhone Shortcut → POST /sms
const WEBHOOK = {
  SECRET_HEADER: 'x-secret',
  SKIPPED_OTP: 'otp',
  SKIPPED_DUPLICATE: 'duplicate',
  EMPTY_BODY_ERROR: 'empty',
  SENDER_MAX_LENGTH: 100,
  JSON_BODY_LIMIT: '50kb',
};

// BullMQ SMS pipeline - used for processing SMS messages
const QUEUE = {
  NAME: 'sms-process',
  JOB_PROCESS: 'process',
  JOB_ID_PREFIX: 'raw-',
  WORKER_CONCURRENCY: 2,
  DEFAULT_JOB_OPTIONS: {
    attempts: 5,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { age: 86400, count: 1000 },
    removeOnFail: { age: 7 * 86400 },
  },
};

const API = {
  TRANSACTIONS_DEFAULT_LIMIT: 50,
  TRANSACTIONS_MAX_LIMIT: 200,
  HTTP_ACCEPTED: 202,
};

const TIME = {
  IST_OFFSET_MS: 5.5 * 3600 * 1000,
  TIMEZONE: 'Asia/Kolkata',
};

const TELEGRAM_LABEL = {
  DEBIT: '🔻 Spent',
  CREDIT: '🔺 Received',
};

const TELEGRAM_BOT = {
  GREETING_RE:
    /^(hi+|hii+|hello+|hey+|yo+|good\s+(morning|afternoon|evening|night)|namaste)[\s!.,?]*$/i,
  THANKS_RE: /^(thanks|thank you|thx|ty)[\s!.,]*$/i,
  HELP_TEXT:
    'Hi! I answer from your saved expenses (SMS → transactions).\n\n' +
    'Examples:\n' +
    '• Today spend / Yesterday spend\n' +
    '• Spend on 16 Dec 2026 · 16 Dec spend\n' +
    '• Today spend list (itemised)\n' +
    '• Give me today all expense\n' +
    '• Today total expense amount\n' +
    '• Yesterday expenses / previous day list\n' +
    '• This week / this month / previous month total\n' +
    '• Expenses on 16 Dec 2026\n' +
    '• From 01-12-2026 to 15-12-2026\n\n' +
    'Other questions search raw SMS (RAG). /clear — forget chat',
};

const FORMAT = {
  AMOUNT_LOCALE: 'en-IN',
};

const API_ERRORS = {
  BAD_CATEGORY: 'bad category',
};

const LIMITS = {
  RAW_MESSAGE_ERROR_MAX_LENGTH: 500,
};

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

module.exports = {
  TABLE,
  RAW_MESSAGE_STATUS,
  RAW_MESSAGE_ERRORS,
  TRANSACTION_TYPE,
  TRANSACTION_TYPES_DB,
  TRANSACTION_CLASSIFICATION_TYPES,
  TRANSACTION_SOURCE,
  DEFAULT_CATEGORY,
  TRANSACTION_CATEGORIES,
  CATEGORY_RULES,
  SMS_MONTHS,
  SMS_REGEX,
  WEBHOOK,
  QUEUE,
  API,
  TIME,
  TELEGRAM_LABEL,
  TELEGRAM_BOT,
  FORMAT,
  API_ERRORS,
  LIMITS,
  DEFAULT_GEMINI_MODEL,
};