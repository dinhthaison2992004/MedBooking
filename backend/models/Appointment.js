const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const SlotSeat = require('./SlotSeat');
const AppointmentSlot = require('./AppointmentSlot');
const Patient = require('./Patient');

const Appointment = sequelize.define('Appointment', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  slot_id: { type: DataTypes.BIGINT, allowNull: false },
  seat_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
  patient_id: { type: DataTypes.BIGINT, allowNull: false },
  status: { 
    type: DataTypes.ENUM('pending','confirmed','checked_in','completed','cancelled','no_show'),
    defaultValue: 'pending'
  },
  reason: { type: DataTypes.STRING },
  cancel_reason: { type: DataTypes.STRING },
  cancelled_at: { type: DataTypes.DATE },
  refund_status: {
    // pending: chờ nhân viên hoàn, refunded: đã xác nhận hoàn, not_required: không cần hoàn
    type: DataTypes.ENUM('pending', 'refunded', 'failed', 'not_required'),
    defaultValue: 'not_required'
  },
  refund_bank_name: { type: DataTypes.STRING },
  refund_account_name: { type: DataTypes.STRING },
  refund_account_number: { type: DataTypes.STRING },
  refund_note: { type: DataTypes.STRING },
  refunded_at: { type: DataTypes.DATE },
  refunded_by: { type: DataTypes.STRING }
}, {
  tableName: 'appointments',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

Appointment.belongsTo(AppointmentSlot, { foreignKey: 'slot_id', onDelete: 'CASCADE' });
AppointmentSlot.hasMany(Appointment, { foreignKey: 'slot_id' });

Appointment.belongsTo(SlotSeat, { foreignKey: 'seat_id', onDelete: 'RESTRICT' });
SlotSeat.hasOne(Appointment, { foreignKey: 'seat_id' });

Appointment.belongsTo(Patient, { foreignKey: 'patient_id', onDelete: 'RESTRICT' });
Patient.hasMany(Appointment, { foreignKey: 'patient_id' });

module.exports = Appointment;
