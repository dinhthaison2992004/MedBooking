const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Invoice = require('./Invoice');

const InvoiceItem = sequelize.define('InvoiceItem', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  invoice_id: { type: DataTypes.BIGINT, allowNull: false },
  item_type: { type: DataTypes.ENUM('consultation','lab','medication'), allowNull: false },
  ref_id: { type: DataTypes.BIGINT },
  description: { type: DataTypes.STRING(255), allowNull: false },
  quantity: { type: DataTypes.DECIMAL(18,2), allowNull: false },
  unit_price: { type: DataTypes.DECIMAL(18,2), allowNull: false },
  amount: { 
    type: DataTypes.DECIMAL(18,2),
    get() { return this.getDataValue('quantity') * this.getDataValue('unit_price'); }
  }
}, {
  tableName: 'invoice_items',
  timestamps: false
});

InvoiceItem.belongsTo(Invoice, { foreignKey: 'invoice_id', onDelete: 'CASCADE' });
Invoice.hasMany(InvoiceItem, { foreignKey: 'invoice_id' });

module.exports = InvoiceItem;
