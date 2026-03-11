const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Prescription = require('./Prescription');
const Medication = require('./Medication');

const PrescriptionItem = sequelize.define('PrescriptionItem', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  prescription_id: { type: DataTypes.BIGINT, allowNull: false },
  medication_id: { type: DataTypes.BIGINT, allowNull: false },
  dosage: { type: DataTypes.STRING(50) },
  frequency: { type: DataTypes.STRING(50) },
  time_of_day: { type: DataTypes.JSON, allowNull: true }, // ['morning', 'afternoon', 'evening']
  duration_days: { type: DataTypes.INTEGER, allowNull: false },
  quantity: { type: DataTypes.DECIMAL(18,2), allowNull: false },
  unit_price: { type: DataTypes.DECIMAL(18,2), allowNull: false },
  amount: { 
    type: DataTypes.DECIMAL(18,2),
    get() { 
      return this.getDataValue('quantity') * this.getDataValue('unit_price'); 
    }
  }
}, {
  tableName: 'prescription_items',
  timestamps: false
});

PrescriptionItem.belongsTo(Prescription, { foreignKey: 'prescription_id', onDelete: 'CASCADE' });
Prescription.hasMany(PrescriptionItem, { foreignKey: 'prescription_id' });

PrescriptionItem.belongsTo(Medication, { foreignKey: 'medication_id' });
Medication.hasMany(PrescriptionItem, { foreignKey: 'medication_id' });

module.exports = PrescriptionItem;
