const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Medication = sequelize.define('Medication', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING(50), unique: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  form: { type: DataTypes.STRING(50) },
  strength: { type: DataTypes.STRING(50) },
  unit: { type: DataTypes.STRING(50) },
  unit_price: { type: DataTypes.DECIMAL(18,2), defaultValue: 0 },
  stock_quantity: { type: DataTypes.DECIMAL(18,2), defaultValue: 0 },
  expiry_date: { type: DataTypes.DATE },
  description: { type: DataTypes.STRING },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
}, {
  tableName: 'medications',
  timestamps: false
});

module.exports = Medication;
