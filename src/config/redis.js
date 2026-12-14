const IORedis = require('ioredis');
const { redisConfig } = require('./config');

const connectionOptions = {
  host: redisConfig.host,
  port: redisConfig.port,
  maxRetriesPerRequest: null,
};

if (redisConfig.password) {
  connectionOptions.password = redisConfig.password;
}

const connection = new IORedis(connectionOptions);

module.exports = { connection };