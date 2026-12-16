const { GoogleGenAI } = require('@google/genai');
const { embeddingConfig, ragConfig } = require('../config/rag');
const vectorStoreService = require('./vector-store.service');
const { RAG_SYSTEM_INSTRUCTION } = require('../common/rag-prompts');

const ai = embeddingConfig.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: embeddingConfig.GEMINI_API_KEY })
  : null;

async function convertQueryToEmbedding(question) {
  const embeddings = await vectorStoreService.initializeEmbeddings();
  return embeddings.embedQuery(question);
}

async function searchRelevantSms(queryVector, topK = ragConfig.TOP_K, userId) {
  const embeddings = await vectorStoreService.initializeEmbeddings();
  const store = await vectorStoreService.initializeVectorStore(embeddings);
  const filter = vectorStoreService.buildSmsVectorFilter(userId);
  await vectorStoreService.ensurePayloadIndexes(store);

  const results = await store.similaritySearchVectorWithScore(queryVector, topK, filter);
  return results.map(([doc, score]) => ({
    text: doc.pageContent,
    metadata: doc.metadata,
    score,
  }));
}

function buildContextFromMatches(matches) {
  return matches
    .map((match, i) => `[${i + 1}] (score ${match.score.toFixed(3)})\n${match.text}`)
    .join('\n\n---\n\n');
}

function buildSystemInstruction(context) {
  return RAG_SYSTEM_INSTRUCTION(context);
}

async function generateAnswer(question, context, history = []) {
  const contents = [...history, { role: 'user', parts: [{ text: question }] }];

  const response = await ai.models.generateContent({
    model: embeddingConfig.GEMINI_CHAT_MODEL,
    contents,
    config: {
      systemInstruction: buildSystemInstruction(context),
    },
  });

  const answer = response.text;
  const updatedHistory = [
    ...history,
    { role: 'user', parts: [{ text: question }] },
    { role: 'model', parts: [{ text: answer }] },
  ];

  return { answer, history: updatedHistory };
}

async function answerExpenseQuestion(question, { topK = ragConfig.TOP_K, history = [], userId } = {}) {
  const queryVector = await convertQueryToEmbedding(question);
  const matches = await searchRelevantSms(queryVector, topK, userId);
  const context = buildContextFromMatches(matches);
  const { answer, history: updatedHistory } = await generateAnswer(question, context, history);

  return {
    answer,
    context,
    matches,
    history: updatedHistory,
  };
}

module.exports = {
  convertQueryToEmbedding,
  searchRelevantSms,
  buildContextFromMatches,
  generateAnswer,
  answerExpenseQuestion,
};