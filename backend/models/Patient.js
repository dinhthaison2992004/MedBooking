const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Profile = require('./Profile');

const Patient = sequelize.define('Patient', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  profile_id: { type: DataTypes.BIGINT, allowNull: false, unique: true },
  insurance_no: { type: DataTypes.STRING },
  blood_type: { type: DataTypes.ENUM('A','B','AB','O') },
  note: { type: DataTypes.STRING }
}, {
  tableName: 'patients',
  timestamps: false
});

Patient.belongsTo(Profile, { foreignKey: 'profile_id', onDelete: 'CASCADE' });
Profile.hasOne(Patient, { foreignKey: 'profile_id' });

module.exports = Patient;
