const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Patient = require('./Patient');

const PackageBooking = sequelize.define('PackageBooking', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  patient_id: { type: DataTypes.BIGINT, allowNull: false },
  package_type: { 
    type: DataTypes.ENUM('lab', 'health'),
    allowNull: false
  },
  package_id: { type: DataTypes.BIGINT, allowNull: false },
  appointment_date: { type: DataTypes.DATEONLY, allowNull: false },
  status: { 
    type: DataTypes.ENUM('pending', 'confirmed', 'completed', 'cancelled'),
    defaultValue: 'pending'
  },
  notes: { type: DataTypes.TEXT }
}, {
  tableName: 'package_bookings',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

PackageBooking.belongsTo(Patient, { foreignKey: 'patient_id', onDelete: 'RESTRICT' });
Patient.hasMany(PackageBooking, { foreignKey: 'patient_id' });

module.exports = PackageBooking;

