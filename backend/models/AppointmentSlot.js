const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Doctor = require('./Doctor');
const DoctorSchedule = require('./DoctorSchedule');
const Room = require('./Room');

const AppointmentSlot = sequelize.define('AppointmentSlot', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  doctor_id: { type: DataTypes.BIGINT, allowNull: false },
  schedule_id: { type: DataTypes.BIGINT, allowNull: false },
  room_id: { type: DataTypes.BIGINT, allowNull: true },
  start_at: { type: DataTypes.DATE, allowNull: false },
  end_at: { type: DataTypes.DATE, allowNull: false },
  capacity: { type: DataTypes.SMALLINT, allowNull: false },
  status: { type: DataTypes.ENUM('open','closed','blocked'), defaultValue: 'open' }
}, {
  tableName: 'appointment_slots',
  timestamps: false
});

AppointmentSlot.belongsTo(Doctor, { foreignKey: 'doctor_id', onDelete: 'CASCADE' });
Doctor.hasMany(AppointmentSlot, { foreignKey: 'doctor_id' });

AppointmentSlot.belongsTo(DoctorSchedule, { foreignKey: 'schedule_id', onDelete: 'CASCADE' });
DoctorSchedule.hasMany(AppointmentSlot, { foreignKey: 'schedule_id' });

AppointmentSlot.belongsTo(Room, { foreignKey: 'room_id', onDelete: 'CASCADE' });
Room.hasMany(AppointmentSlot, { foreignKey: 'room_id' });

module.exports = AppointmentSlot;
