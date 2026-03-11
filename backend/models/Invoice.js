const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Encounter = require('./Encounter');
const Patient = require('./Patient');

const Invoice = sequelize.define('Invoice', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING(50), unique: true }, // Mã hóa đơn: INV_2025_00345
  encounter_id: { type: DataTypes.BIGINT },
  patient_id: { type: DataTypes.BIGINT, allowNull: false },
  status: { type: DataTypes.ENUM('unpaid','partially_paid','paid','void'), defaultValue: 'unpaid' },
  subtotal: { type: DataTypes.DECIMAL(18,2), defaultValue: 0 },
  tax_amount: { type: DataTypes.DECIMAL(18,2), defaultValue: 0 },
  total_amount: { type: DataTypes.DECIMAL(18,2), defaultValue: 0 },
  payment_method: { type: DataTypes.ENUM('cash','bank','sepay'), allowNull: true }, // Phương thức thanh toán
  paid_at: { type: DataTypes.DATE, allowNull: true }, // Thời gian thanh toán
  qr_generated: { type: DataTypes.BOOLEAN, defaultValue: false }, // Đã tạo QR chưa
  qr_data: { type: DataTypes.JSONB, allowNull: true }, // Dữ liệu QR (account, content, amount, etc.)
  locked: { type: DataTypes.BOOLEAN, defaultValue: false }, // Khóa hóa đơn sau khi tạo QR
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'invoices',
  timestamps: false
});

Invoice.belongsTo(Encounter, { foreignKey: 'encounter_id', onDelete: 'SET NULL' });
Encounter.hasMany(Invoice, { foreignKey: 'encounter_id' });

Invoice.belongsTo(Patient, { foreignKey: 'patient_id', onDelete: 'CASCADE' });
Patient.hasMany(Invoice, { foreignKey: 'patient_id' });

module.exports = Invoice;
