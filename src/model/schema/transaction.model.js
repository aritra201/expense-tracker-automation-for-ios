const {
  TABLE,
  TRANSACTION_TYPES_DB,
  DEFAULT_CATEGORY,
} = require('../../common/constant');

module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'transactions',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.BIGINT,
        allowNull: true,
      },
      raw_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        unique: true,
        references: {
          model: TABLE.RAW_MESSAGES,
          key: 'id',
        },
        onDelete: 'CASCADE',
      },
      type: {
        type: DataTypes.STRING(10),
        allowNull: false,
        validate: {
          isIn: [TRANSACTION_TYPES_DB],
        },
      },
      amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        validate: {
          min: 0.01,
        },
      },
      counterparty: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      account_last4: {
        type: DataTypes.STRING(4),
        allowNull: true,
      },
      category: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: DEFAULT_CATEGORY,
      },
      txn_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      source: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize,
      tableName: TABLE.TRANSACTIONS,
      schema: 'public',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: false,
      indexes: [
        {
          name: 'transactions_pkey',
          unique: true,
          fields: [{ name: 'id' }],
        },
        {
          name: 'transactions_raw_id_key',
          unique: true,
          fields: [{ name: 'raw_id' }],
        },
        {
          name: 'idx_txn_date',
          fields: [{ name: 'txn_date' }],
        },
        {
          name: 'idx_txn_type_date',
          fields: [{ name: 'type' }, { name: 'txn_date' }],
        },
      ],
    }
  );
};