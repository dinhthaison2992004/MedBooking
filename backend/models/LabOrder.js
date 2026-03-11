const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Encounter = require('./Encounter');

const LabOrder = sequelize.define('LabOrder', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  encounter_id: { type: DataTypes.BIGINT, allowNull: false },
  test_code: { type: DataTypes.STRING(50), allowNull: false },
  test_name: { type: DataTypes.STRING(255), allowNull: false },
  status: { type: DataTypes.ENUM('ordered','processing','completed','cancelled'), defaultValue: 'ordered' },
  ordered_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'lab_orders',
  timestamps: false
});

LabOrder.belongsTo(Encounter, { foreignKey: 'encounter_id', onDelete: 'CASCADE' });
Encounter.hasMany(LabOrder, { foreignKey: 'encounter_id' });

module.exports = LabOrder;
