const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const { DEFAULT_GEMINI_MODEL } = require('../common/constant');

const port = Number(process.env.PORT || 3000);

module.exports = {
    port,
    frontendUrl: process.env.FRONTEND_URL,
    backendApiBase: process.env.BACKEND_API_BASE,
    node_env: process.env.NODE_ENV,
    dbConfig: {
        host: process.env.DB_HOST,
        dialect: process.env.DB_DIALECT || 'postgres',
        database: process.env.DB_NAME,
        username: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD,
        logging: process.env.DB_LOGGING === 'true',
        port: process.env.DB_PORT,
        // DB_SYNC=yes or DB_SYNC=true to sync (requires CREATE on schema)
        sync: process.env.DB_SYNC === 'yes' || process.env.DB_SYNC === 'true',
        // DB_ALTER=true or DB_ALTER=yes adds/modifies columns on sync (requires ALTER on schema)
        alter: process.env.DB_ALTER === 'true' || process.env.DB_ALTER === 'yes',

    },

    authConfig: {
        jwtSecret: process.env.JWT_SECRET,
        jwtSecretRefresh: process.env.JWT_SECRET_REFRESH,
        jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY,
        jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY,
        googleClientId: process.env.GOOGLE_CLIENT_ID,
        bypassSecret: process.env.BYPASS_SECRET,
    },

    webhookConfig: {
        webhookSecret: process.env.WEBHOOK_SECRET,
    },

    aicConfig: {
        geminiApiKey: process.env.GEMINI_API_KEY || '',
        geminiModel: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
    },

    telegramConfig: {
        telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
        telegramChatId: process.env.TELEGRAM_CHAT_ID,
        /** Daily spend digest in IST, 24h HH:mm — e.g. 23:59 (11:59 PM) or 11:59 (11:59 AM) */
        dayEndTime: process.env.TELEGRAM_DAY_END_TIME || '23:59',
        dayEndEnabled: process.env.TELEGRAM_DAY_END_ENABLED !== 'false',
    },

    redisConfig: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
    },

    nodemailerConfig: {
        host: process.env.MAIL_HOST,
        port: process.env.MAIL_PORT,
        secure: process.env.MAIL_SECURE === 'true',
        auth: {
            user: process.env.MAIL_USERNAME,
            pass: process.env.MAIL_PASSWORD,
        },
    },

    mailFrom: {
        name: process.env.MAIL_FROM_NAME,
        address: process.env.MAIL_FROM_ADDRESS,
    },


};
