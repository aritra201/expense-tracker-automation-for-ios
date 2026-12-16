const { RAW_MESSAGE_STATUS, TABLE } = require('../../common/constant');

module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'raw_messages',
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
      hash: {
        type: DataTypes.TEXT,
        allowNull: false,
        unique: true,
      },
      sender: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      body: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: RAW_MESSAGE_STATUS.PENDING,
      },
      error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      received_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      embedded_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      tableName: TABLE.RAW_MESSAGES,
      schema: 'public',
      timestamps: true,
      createdAt: 'received_at',
      updatedAt: false,
      indexes: [
        {
          name: 'raw_messages_pkey',
          unique: true,
          fields: [{ name: 'id' }],
        },
        {
          name: 'raw_messages_hash_key',
          unique: true,
          fields: [{ name: 'hash' }],
        },
      ],
    }
  );
};