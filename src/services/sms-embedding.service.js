const { ragConfig } = require('../config/rag');
const vectorStoreService = require('./vector-store.service');
const { RawMessage } = require('../model/init-models');

/** One embed at a time — avoids Qdrant collection races and Gemini rate limits. */
let embedChain = Promise.resolve();

function runExclusive(task) {
  const next = embedChain.then(task);
  embedChain = next.catch(() => {});
  return next;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function embedRawMessageById(rawId) {
  if (!ragConfig.ENABLED) return false;

  return runExclusive(async () => {
    const raw = await RawMessage.findByPk(rawId);
    if (!raw) return false;
    if (raw.embedded_at) return true;

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await vectorStoreService.embedRawMessageRecord(raw);
        await raw.update({ embedded_at: new Date() });
        console.log('embedded raw_messages.id=', rawId);
        return true;
      } catch (err) {
        console.error(
          `embed raw ${rawId} attempt ${attempt}/${maxAttempts}:`,
          err.message
        );
        if (attempt === maxAttempts) throw err;
        await sleep(attempt * 2000);
      }
    }
    return false;
  });
}

module.exports = { embedRawMessageById };