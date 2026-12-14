const { Queue } = require('bullmq');
const { connection } = require('./redis');
const { QUEUE } = require('../common/constant');

const smsQueue = new Queue(QUEUE.NAME, {
  connection,
  defaultJobOptions: QUEUE.DEFAULT_JOB_OPTIONS,
});

module.exports = { QUEUE_NAME: QUEUE.NAME, smsQueue };