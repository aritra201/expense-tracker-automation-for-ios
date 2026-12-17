const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { telegramConfig } = require('./config/config');
const { ragConfig } = require('./config/rag');
const { connectDb } = require('./config/db');
const queryResolverService = require('./services/query-resolver.service');
const expenseIntentService = require('./services/expense-intent.service');
const { TELEGRAM_BOT } = require('./common/constant');
const { startDayEndScheduler } = require('./jobs/day-end-scheduler');

const chatHistory = new Map();

function isCasualChat(text) {
  const t = text.trim();
  if (TELEGRAM_BOT.GREETING_RE.test(t)) return 'greeting';
  if (TELEGRAM_BOT.THANKS_RE.test(t)) return 'thanks';
  return null;
}

function isAllowedChat(chatId) {
  if (!telegramConfig.telegramChatId) return true;
  return String(chatId) === String(telegramConfig.telegramChatId);
}

async function telegramApi(method, body) {
  const url = `https://api.telegram.org/bot${telegramConfig.telegramBotToken}/${method}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function sendText(chatId, text) {
  await telegramApi('sendMessage', {
    chat_id: chatId,
    text: text.slice(0, 4000),
  });
}

async function handleQuestion(chatId, question) {
  try {
    await telegramApi('sendChatAction', { chat_id: chatId, action: 'typing' });

    const structured = await expenseIntentService.tryStructuredAnswer(question);
    if (structured) {
      await sendText(chatId, structured);
      return;
    }

    if (!ragConfig.ENABLED) {
      await sendText(
        chatId,
        'Could not parse that as a date/spend query. Set GEMINI_API_KEY + QDRANT_URL for free-form SMS search.'
      );
      return;
    }

    const history = chatHistory.get(chatId) || [];
    const { answer, history: updated } = await queryResolverService.answerExpenseQuestion(
      question,
      { history, userId: null }
    );
    chatHistory.set(chatId, updated.slice(-10));
    await sendText(chatId, answer);
  } catch (err) {
    console.error('telegram answer error:', err);
    await sendText(chatId, 'Sorry, I could not answer that. Check server logs.');
  }
}

async function pollUpdates(offset = 0) {
  const params = new URLSearchParams({
    timeout: '30',
    offset: String(offset),
    allowed_updates: JSON.stringify(['message']),
  });

  const res = await fetch(
    `https://api.telegram.org/bot${telegramConfig.telegramBotToken}/getUpdates?${params}`
  );
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.description || 'getUpdates failed');
  }

  let nextOffset = offset;
  for (const update of data.result) {
    nextOffset = update.update_id + 1;
    const msg = update.message;
    if (!msg?.text || !msg.chat) continue;
    if (!isAllowedChat(msg.chat.id)) continue;

    const text = msg.text.trim();
    if (text === '/start') {
      await sendText(msg.chat.id, TELEGRAM_BOT.HELP_TEXT);
      continue;
    }
    if (text === '/clear') {
      chatHistory.delete(msg.chat.id);
      await sendText(msg.chat.id, 'Chat history cleared.');
      continue;
    }

    const casual = isCasualChat(text);
    if (casual === 'greeting') {
      await sendText(msg.chat.id, TELEGRAM_BOT.HELP_TEXT);
      continue;
    }
    if (casual === 'thanks') {
      await sendText(msg.chat.id, "You're welcome. Ask anytime about your spend (e.g. today spend).");
      continue;
    }

    await handleQuestion(msg.chat.id, text);
  }

  return nextOffset;
}

async function start() {
  if (!telegramConfig.telegramBotToken) {
    console.error('TELEGRAM_BOT_TOKEN is required');
    process.exit(1);
  }

  await connectDb();
  startDayEndScheduler();
  console.log('telegram RAG bot polling started');

  let offset = 0;
  for (;;) {
    try {
      offset = await pollUpdates(offset);
    } catch (err) {
      console.error('poll error:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

start().catch((err) => {
  console.error('telegram bot failed:', err);
  process.exit(1);
});