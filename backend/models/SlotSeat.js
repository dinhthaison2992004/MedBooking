const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const AppointmentSlot = require('./AppointmentSlot');

const SlotSeat = sequelize.define('SlotSeat', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  slot_id: { type: DataTypes.BIGINT, allowNull: false },
  seat_no: { type: DataTypes.SMALLINT, allowNull: false }
}, {
  tableName: 'slot_seats',
  timestamps: false
});

SlotSeat.belongsTo(AppointmentSlot, { foreignKey: 'slot_id', onDelete: 'CASCADE' });
AppointmentSlot.hasMany(SlotSeat, { foreignKey: 'slot_id' });

module.exports = SlotSeat;
