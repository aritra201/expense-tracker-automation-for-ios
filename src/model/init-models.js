const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db_conn');

const RawMessage = require('./schema/rawMessage.model')(sequelize, DataTypes);
const Transaction = require('./schema/transaction.model')(sequelize, DataTypes);

Transaction.belongsTo(RawMessage, { foreignKey: 'raw_id', as: 'rawMessage' });
RawMessage.hasOne(Transaction, { foreignKey: 'raw_id', as: 'transaction' });

module.exports = {
  RawMessage,
  Transaction,
};