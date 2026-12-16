const { Document } = require('@langchain/core/documents');
const { GoogleGenerativeAIEmbeddings } = require('@langchain/google-genai');
const { QdrantVectorStore } = require('@langchain/qdrant');
const { embeddingConfig, vectorStoreConfig } = require('../config/rag');

async function initializeEmbeddings() {
  return new GoogleGenerativeAIEmbeddings({
    apiKey: embeddingConfig.GEMINI_API_KEY,
    model: embeddingConfig.GEMINI_EMBEDDING_MODEL,
  });
}

async function initializeVectorStore(embeddings) {
  return new QdrantVectorStore(embeddings, {
    url: vectorStoreConfig.QDRANT_URL,
    apiKey: vectorStoreConfig.QDRANT_API_KEY,
    collectionName: vectorStoreConfig.QDRANT_COLLECTION_NAME,
  });
}

function buildSmsVectorFilter(userId) {
  if (userId == null) return undefined;
  return {
    must: [
      {
        key: 'metadata.user_id',
        match: { value: Number(userId) },
      },
    ],
  };
}

function buildRawMessageIdFilter(rawMessageId) {
  return {
    must: [
      {
        key: 'metadata.raw_message_id',
        match: { value: Number(rawMessageId) },
      },
    ],
  };
}

async function ensurePayloadIndexes(vectorStore) {
  const fields = ['metadata.user_id', 'metadata.raw_message_id'];
  for (const field_name of fields) {
    try {
      await vectorStore.client.createPayloadIndex(vectorStore.collectionName, {
        field_name,
        field_schema: 'integer',
      });
    } catch {
      // index may already exist
    }
  }
}

function buildSmsDocument(raw) {
  const userId = raw.user_id != null ? Number(raw.user_id) : 0;
  const header = raw.sender ? `Sender: ${raw.sender}\n` : '';
  const received = raw.received_at
    ? `Received: ${new Date(raw.received_at).toISOString()}\n`
    : '';
  return new Document({
    pageContent: `${header}${received}${raw.body}`,
    metadata: {
      raw_message_id: Number(raw.id),
      user_id: userId,
      sender: raw.sender || '',
      status: raw.status,
    },
  });
}

/** Embed one raw_messages row and upsert into Qdrant (stable point id = raw_message id). */
async function embedRawMessageRecord(raw) {
  const embeddings = await initializeEmbeddings();
  const store = await initializeVectorStore(embeddings);
  await ensurePayloadIndexes(store);

  const doc = buildSmsDocument(raw);
  const pointId = Number(raw.id);
  await store.addDocuments([doc], { ids: [pointId] });
}

/** Drop the whole SMS collection so embeddings can be rebuilt from scratch. */
async function clearSmsVectorCollection() {
  const embeddings = await initializeEmbeddings();
  const store = await initializeVectorStore(embeddings);
  try {
    await store.client.deleteCollection(store.collectionName);
    console.log('Qdrant collection deleted:', store.collectionName);
  } catch (err) {
    if (/not found|404|doesn'?t exist/i.test(err.message)) {
      console.log('Qdrant collection already absent:', store.collectionName);
      return;
    }
    throw err;
  }
}

module.exports = {
  initializeEmbeddings,
  initializeVectorStore,
  buildSmsVectorFilter,
  buildRawMessageIdFilter,
  ensurePayloadIndexes,
  embedRawMessageRecord,
  buildSmsDocument,
  clearSmsVectorCollection,
};