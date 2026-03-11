const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Encounter = require('./Encounter');
const Doctor = require('./Doctor');
const Patient = require('./Patient');

const Prescription = sequelize.define('Prescription', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  encounter_id: { type: DataTypes.BIGINT, allowNull: false },
  doctor_id: { type: DataTypes.BIGINT, allowNull: false },
  patient_id: { type: DataTypes.BIGINT, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  note: { type: DataTypes.STRING }
}, {
  tableName: 'prescriptions',
  timestamps: false
});

Prescription.belongsTo(Encounter, { foreignKey: 'encounter_id', onDelete: 'CASCADE' });
Encounter.hasMany(Prescription, { foreignKey: 'encounter_id' });

Prescription.belongsTo(Doctor, { foreignKey: 'doctor_id', onDelete: 'SET NULL' });
Doctor.hasMany(Prescription, { foreignKey: 'doctor_id' });

Prescription.belongsTo(Patient, { foreignKey: 'patient_id', onDelete: 'CASCADE' });
Patient.hasMany(Prescription, { foreignKey: 'patient_id' });

module.exports = Prescription;
