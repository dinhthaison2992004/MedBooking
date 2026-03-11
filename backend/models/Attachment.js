const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Attachment = sequelize.define('Attachment', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  owner_type: { type: DataTypes.ENUM('encounter','lab_result','invoice','prescription'), allowNull: false },
  owner_id: { type: DataTypes.BIGINT, allowNull: false },
  file_name: { type: DataTypes.STRING(255), allowNull: false },
  mime_type: { type: DataTypes.STRING(50) },
  size_bytes: { type: DataTypes.BIGINT },
  url: { type: DataTypes.STRING(255) },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'attachments',
  timestamps: false
});

module.exports = Attachment;
