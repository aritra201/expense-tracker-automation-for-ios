const { GoogleGenAI, Type } = require('@google/genai');
const { aicConfig } = require('../config/config');
const {
  TRANSACTION_CLASSIFICATION_TYPES,
  TRANSACTION_CATEGORIES,
  TIME,
  DEFAULT_GEMINI_MODEL,
} = require('../common/constant');

const ai = aicConfig.geminiApiKey ? new GoogleGenAI({ apiKey: aicConfig.geminiApiKey }) : null;

function geminiEnabled() {
  return Boolean(ai);
}

async function geminiClassify({ text, sender }) {
  const today = new Date(Date.now() + TIME.IST_OFFSET_MS).toISOString().slice(0, 10);

  const res = await ai.models.generateContent({
    model: aicConfig.geminiModel || DEFAULT_GEMINI_MODEL,
    contents: `Today is ${today}. Indian bank/UPI SMS from sender "${sender}":
"${text}"

Classify it:
- debit: money left my account (UPI payment, card spend, ATM, autopay)
- credit: money received (including refunds)
- other: promos, OTPs, balance alerts, failed/pending transactions, telecom/govt notices
Dates like "14Dec26" mean 2026-12-14. Return date as YYYY-MM-DD.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, enum: TRANSACTION_CLASSIFICATION_TYPES },
          amount: { type: Type.NUMBER },
          counterparty: { type: Type.STRING },
          account_last4: { type: Type.STRING },
          date: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: TRANSACTION_CATEGORIES,
          },
        },
        required: ['type'],
      },
    },
  });

  return JSON.parse(res.text);
}

module.exports = { geminiClassify, geminiEnabled };