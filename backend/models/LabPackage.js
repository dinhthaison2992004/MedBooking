const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const LabPackage = sequelize.define('LabPackage', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  description: { type: DataTypes.TEXT },
  price: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
  tests: { 
    type: DataTypes.JSON, 
    allowNull: false,
    comment: 'Array of test codes included in this package'
  },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  show_on_home: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'lab_packages',
  timestamps: false
});

module.exports = LabPackage;

