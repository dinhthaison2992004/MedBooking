const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Appointment = require('./Appointment');
const Patient = require('./Patient');
const Doctor = require('./Doctor');

const Encounter = sequelize.define('Encounter', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  appointment_id: { type: DataTypes.BIGINT, unique: true },
  patient_id: { type: DataTypes.BIGINT, allowNull: false },
  doctor_id: { type: DataTypes.BIGINT, allowNull: false },
  started_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  ended_at: { type: DataTypes.DATE },
  summary: { type: DataTypes.STRING }
}, {
  tableName: 'encounters',
  timestamps: false
});

Encounter.belongsTo(Appointment, { foreignKey: 'appointment_id', onDelete: 'SET NULL' });
Appointment.hasOne(Encounter, { foreignKey: 'appointment_id' });

Encounter.belongsTo(Patient, { foreignKey: 'patient_id', onDelete: 'CASCADE' });
Patient.hasMany(Encounter, { foreignKey: 'patient_id' });

Encounter.belongsTo(Doctor, { foreignKey: 'doctor_id', onDelete: 'SET NULL' });
Doctor.hasMany(Encounter, { foreignKey: 'doctor_id' });

module.exports = Encounter;
