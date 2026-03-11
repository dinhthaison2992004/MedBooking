const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const DeviceToken = sequelize.define('DeviceToken', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT, allowNull: false },
  platform: { type: DataTypes.ENUM('ios','android','web') },
  token: { type: DataTypes.STRING(255), allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'device_tokens',
  timestamps: false,
  uniqueKeys: {
    token_unique: { fields: ['user_id','token'] }
  }
});

DeviceToken.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
User.hasMany(DeviceToken, { foreignKey: 'user_id' });

module.exports = DeviceToken;
