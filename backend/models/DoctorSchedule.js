const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Doctor = require('./Doctor');
const Room = require('./Room');

const DoctorSchedule = sequelize.define('DoctorSchedule', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  doctor_id: { type: DataTypes.BIGINT, allowNull: false },
  room_id: { type: DataTypes.BIGINT, allowNull: true },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  start_time: { type: DataTypes.TIME, allowNull: false },
  end_time: { type: DataTypes.TIME, allowNull: false },
  slot_minutes: { type: DataTypes.SMALLINT, allowNull: false },
  capacity: { type: DataTypes.SMALLINT, allowNull: false }
}, {
  tableName: 'doctor_schedules',
  timestamps: false
});

DoctorSchedule.belongsTo(Doctor, { foreignKey: 'doctor_id', onDelete: 'CASCADE' });
Doctor.hasMany(DoctorSchedule, { foreignKey: 'doctor_id' });
DoctorSchedule.belongsTo(Room, { foreignKey: 'room_id', onDelete: 'CASCADE' });
Room.hasMany(DoctorSchedule, { foreignKey: 'room_id' });

module.exports = DoctorSchedule;
