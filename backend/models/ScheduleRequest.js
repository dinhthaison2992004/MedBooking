const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Doctor = require('./Doctor');
const Room = require('./Room');

const ScheduleRequest = sequelize.define('ScheduleRequest', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  doctor_id: { type: DataTypes.BIGINT, allowNull: false },
  room_id: { type: DataTypes.BIGINT, allowNull: true },
  week_start_date: { type: DataTypes.DATEONLY, allowNull: false },
  week_dates: { type: DataTypes.JSONB, allowNull: false },
  // Optional detailed selection: { "YYYY-MM-DD": [ { start: "08:00", end: "09:00" }, ... ] }
  day_slots: { type: DataTypes.JSONB },
  start_time: { type: DataTypes.TIME, allowNull: false },
  end_time: { type: DataTypes.TIME, allowNull: false },
  slot_minutes: { type: DataTypes.SMALLINT, allowNull: false },
  capacity: { type: DataTypes.SMALLINT, allowNull: false },
  reason: { type: DataTypes.STRING },
  status: { type: DataTypes.ENUM('pending','approved','rejected'), defaultValue: 'pending' }
}, {
  tableName: 'schedule_requests',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

ScheduleRequest.belongsTo(Doctor, { foreignKey: 'doctor_id', onDelete: 'CASCADE' });
Doctor.hasMany(ScheduleRequest, { foreignKey: 'doctor_id' });
ScheduleRequest.belongsTo(Room, { foreignKey: 'room_id' });

module.exports = ScheduleRequest;


