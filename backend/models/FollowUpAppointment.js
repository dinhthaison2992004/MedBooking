const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Encounter = require('./Encounter');
const Patient = require('./Patient');
const Doctor = require('./Doctor');

const FollowUpAppointment = sequelize.define('FollowUpAppointment', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  encounter_id: { type: DataTypes.BIGINT, allowNull: false }, // Lần khám tạo follow-up
  patient_id: { type: DataTypes.BIGINT, allowNull: false },
  doctor_id: { type: DataTypes.BIGINT, allowNull: false },
  scheduled_date: { type: DataTypes.DATEONLY, allowNull: false }, // Ngày hẹn tái khám
  scheduled_time: { type: DataTypes.TIME, allowNull: true }, // Giờ hẹn (optional)
  reason: { type: DataTypes.STRING }, // Lý do tái khám
  status: { 
    type: DataTypes.ENUM('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'),
    defaultValue: 'scheduled'
  },
  notes: { type: DataTypes.STRING }, // Ghi chú của bác sĩ
  appointment_id: { type: DataTypes.BIGINT, allowNull: true }, // Link đến Appointment khi được confirm
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  confirmed_at: { type: DataTypes.DATE, allowNull: true }, // Khi nhân viên xác nhận bệnh nhân đến
  completed_at: { type: DataTypes.DATE, allowNull: true } // Khi hoàn thành tái khám
}, {
  tableName: 'follow_up_appointments',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

FollowUpAppointment.belongsTo(Encounter, { foreignKey: 'encounter_id', onDelete: 'RESTRICT' });
Encounter.hasMany(FollowUpAppointment, { foreignKey: 'encounter_id' });

FollowUpAppointment.belongsTo(Patient, { foreignKey: 'patient_id', onDelete: 'CASCADE' });
Patient.hasMany(FollowUpAppointment, { foreignKey: 'patient_id' });

FollowUpAppointment.belongsTo(Doctor, { foreignKey: 'doctor_id', onDelete: 'SET NULL' });
Doctor.hasMany(FollowUpAppointment, { foreignKey: 'doctor_id' });

const Appointment = require('./Appointment');
FollowUpAppointment.belongsTo(Appointment, { foreignKey: 'appointment_id', onDelete: 'SET NULL' });
Appointment.hasMany(FollowUpAppointment, { foreignKey: 'appointment_id' });

module.exports = FollowUpAppointment;

