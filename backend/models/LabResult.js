const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const LabOrder = require('./LabOrder');

const LabResult = sequelize.define('LabResult', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  lab_order_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
  result_text: { type: DataTypes.STRING(255) },
  result_value: { type: DataTypes.STRING(50) },
  result_unit: { type: DataTypes.STRING(50) },
  reference_range: { type: DataTypes.STRING(255) },
  file_url: { type: DataTypes.STRING(500) },
  completed_at: { type: DataTypes.DATE }
}, {
  tableName: 'lab_results',
  timestamps: false
});

LabResult.belongsTo(LabOrder, { foreignKey: 'lab_order_id', onDelete: 'CASCADE' });
LabOrder.hasOne(LabResult, { foreignKey: 'lab_order_id' });

module.exports = LabResult;
