const { aicConfig } = require('./config');
const { DEFAULT_GEMINI_MODEL } = require('../common/constant');

const embeddingConfig = {
  GEMINI_API_KEY: aicConfig.geminiApiKey,
  GEMINI_EMBEDDING_MODEL: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
  GEMINI_CHAT_MODEL: process.env.GEMINI_CHAT_MODEL || DEFAULT_GEMINI_MODEL,
};

const vectorStoreConfig = {
  QDRANT_URL: process.env.QDRANT_URL || 'http://localhost:6333',
  QDRANT_API_KEY: process.env.QDRANT_API_KEY || undefined,
  QDRANT_COLLECTION_NAME: process.env.QDRANT_COLLECTION_NAME || 'expense_sms',
};

const ragConfig = {
  TOP_K: Number(process.env.RAG_TOP_K) || 8,
  ENABLED:
    Boolean(embeddingConfig.GEMINI_API_KEY) &&
    Boolean(process.env.QDRANT_URL || vectorStoreConfig.QDRANT_URL),
};

module.exports = {
  embeddingConfig,
  vectorStoreConfig,
  ragConfig,
};