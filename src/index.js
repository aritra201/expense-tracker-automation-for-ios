const express = require('express');
const cors = require('cors');
const routes = require('./routes/index');
const errorHandler = require('./middlewares/errorHandler');
const { port } = require('./config/config');
const { connectDb } = require('./config/db');
const { WEBHOOK } = require('./common/constant');

const app = express();

app.set('trust proxy', true);

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH'],
    allowedHeaders: ['Content-Type', WEBHOOK.SECRET_HEADER],
  })
);

app.use(express.json({ limit: WEBHOOK.JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (_req, res) => {
  res.send('Expense Tracker Backend Service API');
});

app.use('/api/v1', routes);
app.use('/', routes);

app.use(errorHandler);

app.listen(port, async () => {
  await connectDb();
  console.log(`Server running at http://localhost:${port}`);
});