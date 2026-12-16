const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { Worker } = require('bullmq');
const { connection } = require('./config/redis');
const { QUEUE_NAME } = require('./config/queue');
const { connectDb, sequelize } = require('./config/db');
const { RawMessage, Transaction } = require('./model/init-models');
const { regexParse } = require('./parser/regex');
const { geminiClassify, geminiEnabled } = require('./parser/gemini');
const { notify, monthTotal } = require('./services/telegram.service');
const { embedRawMessageById } = require('./services/sms-embedding.service');
const {
  RAW_MESSAGE_STATUS,
  RAW_MESSAGE_ERRORS,
  TRANSACTION_TYPE,
  TRANSACTION_SOURCE,
  DEFAULT_CATEGORY,
  SMS_REGEX,
  TIME,
  TELEGRAM_LABEL,
  FORMAT,
  QUEUE,
  LIMITS,
} = require('./common/constant');

const { formatISTDateTime } = require('./utils/date');

const fmt = (n) =>
  Number(n).toLocaleString(FORMAT.AMOUNT_LOCALE, { maximumFractionDigits: 2 });

async function processSms(job) {
  const { rawId } = job.data;
  const raw = await RawMessage.findByPk(rawId);
  if (!raw) return;

  try {
    if (!raw.embedded_at) {
      await embedRawMessageById(rawId);
    }
  } catch (embedErr) {
    console.error('SMS embedding failed:', embedErr.message);
  }

  if (raw.status === RAW_MESSAGE_STATUS.DONE) return;

  let parsed = regexParse(raw.body);
  let source = TRANSACTION_SOURCE.REGEX;

  if (parsed === null) {
    if (!geminiEnabled()) {
      await raw.update({
        status: RAW_MESSAGE_STATUS.IGNORED,
        error: RAW_MESSAGE_ERRORS.UNRECOGNISED_FORMAT,
      });
      return;
    }
    parsed = await geminiClassify({ text: raw.body, sender: raw.sender });
    source = TRANSACTION_SOURCE.GEMINI;
  }

  if (parsed.type === TRANSACTION_TYPE.OTHER || !parsed.amount) {
    await raw.update({ status: RAW_MESSAGE_STATUS.IGNORED });
    return;
  }

  const date = SMS_REGEX.ISO_DATE.test(parsed.date || '')
    ? parsed.date
    : new Date(Date.now() + TIME.IST_OFFSET_MS).toISOString().slice(0, 10);

  const [, created] = await Transaction.findOrCreate({
    where: { raw_id: rawId },
    defaults: {
      type: parsed.type,
      amount: parsed.amount,
      counterparty: parsed.counterparty || null,
      account_last4: parsed.account_last4 || null,
      category: parsed.category || DEFAULT_CATEGORY,
      txn_date: date,
      source,
    },
  });

  await raw.update({ status: RAW_MESSAGE_STATUS.DONE, error: null });
  if (!created) return;

  const arrow =
    parsed.type === TRANSACTION_TYPE.DEBIT
      ? TELEGRAM_LABEL.DEBIT
      : TELEGRAM_LABEL.CREDIT;
  const total = await monthTotal();
  const when = formatISTDateTime(raw.received_at) || date;
  await notify(
    `${arrow} ₹${fmt(parsed.amount)}${parsed.counterparty ? ` · ${parsed.counterparty}` : ''}\n` +
      `${parsed.category} · ${when}\nMonth spent: ₹${fmt(total)}`
  );
}

let worker;

async function start() {
  await connectDb();

  worker = new Worker(QUEUE_NAME, processSms, {
    connection,
    concurrency: QUEUE.WORKER_CONCURRENCY,
  });

  worker.on('completed', (job) => console.log('done', job.id));
  worker.on('failed', async (job, err) => {
    console.error(`failed ${job?.id} (attempt ${job?.attemptsMade}):`, err.message);
    if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
      await RawMessage.update(
        {
          status: RAW_MESSAGE_STATUS.FAILED,
          error: err.message.slice(0, LIMITS.RAW_MESSAGE_ERROR_MAX_LENGTH),
        },
        { where: { id: job.data.rawId } }
      );
    }
  });

  console.log('worker started');
}

const shutdown = async () => {
  if (worker) await worker.close();
  await sequelize.close();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start().catch((err) => {
  console.error('worker startup failed:', err);
  process.exit(1);
});