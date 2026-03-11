const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const HealthPackage = sequelize.define('HealthPackage', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(255), allowNull: false },
  description: { type: DataTypes.TEXT },
  price: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
  services: { 
    type: DataTypes.JSON, 
    allowNull: true,
    defaultValue: [],
    comment: 'Array of service names included in this package'
  },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  show_on_home: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, {
  tableName: 'health_packages',
  timestamps: false
});

module.exports = HealthPackage;

