const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Notification = sequelize.define('Notification', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT, allowNull: false },
  type: { 
    type: DataTypes.ENUM('appointment_created', 'appointment_reminder', 'package_booking_created', 'package_booking_reminder'),
    allowNull: false 
  },
  title: { type: DataTypes.STRING(255), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  related_id: { type: DataTypes.BIGINT, allowNull: true }, // appointment_id hoặc booking_id
  related_type: { type: DataTypes.ENUM('appointment', 'package_booking'), allowNull: true },
  is_read: { type: DataTypes.BOOLEAN, defaultValue: false },
  scheduled_at: { type: DataTypes.DATE }, // Thời gian gửi nhắc nhở
  sent_at: { type: DataTypes.DATE },
  status: { type: DataTypes.ENUM('pending', 'sent', 'failed', 'cancelled'), defaultValue: 'pending' }
}, {
  tableName: 'notifications',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

Notification.belongsTo(User, { foreignKey: 'user_id', onDelete: 'CASCADE' });
User.hasMany(Notification, { foreignKey: 'user_id' });

module.exports = Notification;
