const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Invoice = require('./Invoice');

const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  invoice_id: { type: DataTypes.BIGINT, allowNull: false },
  method: { type: DataTypes.ENUM('cash','bank','sepay'), allowNull: false },
  amount: { type: DataTypes.DECIMAL(18,2), allowNull: false },
  status: { type: DataTypes.ENUM('pending','success','failed','refunded'), defaultValue: 'pending' },
  paid_at: { type: DataTypes.DATE },
  // Sepay fields
  sepay_transaction_id: { type: DataTypes.STRING(100), allowNull: true }, // Mã giao dịch từ Sepay
  sepay_content: { type: DataTypes.STRING(255), allowNull: true }, // Nội dung chuyển khoản
  webhook_data: { type: DataTypes.JSONB, allowNull: true }, // Dữ liệu webhook từ Sepay (backup)
  processed_by: { type: DataTypes.STRING(50), allowNull: true } // 'webhook' hoặc 'staff' hoặc 'admin'
}, {
  tableName: 'payments',
  timestamps: false
});

Payment.belongsTo(Invoice, { foreignKey: 'invoice_id', onDelete: 'CASCADE' });
Invoice.hasMany(Payment, { foreignKey: 'invoice_id' });

module.exports = Payment;
