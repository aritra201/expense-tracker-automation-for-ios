const express = require('express')
const routes = require('./routes/index')
const errorHandler = require('./middlewares/errorHandler')
const { port } = require('./config/config');
const { connectDb } = require('./config/db');
const cors = require('cors');

const app = express()

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.urlencoded({ extended: true }));

app.use(express.json({ limit: '100mb' }));


app.get('/', (req, res) => {
  res.send('Welcome To EXPENSE TRACKER System Backend Service API.........')
})

app.use('/api/v1', routes);

app.use(errorHandler);

app.listen(port, () => {
  connectDb()
  console.log(`Server running at http://localhost:${port}`)
})