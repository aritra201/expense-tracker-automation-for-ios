const { sequelize } = require('../config/db');

async function health(req, res) {
  try {
    await sequelize.authenticate();
    res.type('text').send('ok');
  } catch {
    res.status(500).type('text').send('db down');
  }
}

module.exports = { health };