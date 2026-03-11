const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Encounter = require('./Encounter');

const Diagnosis = sequelize.define('Diagnosis', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  encounter_id: { type: DataTypes.BIGINT, allowNull: false },
  code: { type: DataTypes.STRING(50) },
  description: { type: DataTypes.STRING },
  is_primary: { type: DataTypes.BOOLEAN, defaultValue: false }
}, {
  tableName: 'diagnoses',
  timestamps: false
});

Diagnosis.belongsTo(Encounter, { foreignKey: 'encounter_id', onDelete: 'CASCADE' });
Encounter.hasMany(Diagnosis, { foreignKey: 'encounter_id' });

module.exports = Diagnosis;
