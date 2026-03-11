const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const Profile = require('./Profile');
const Specialty = require('./Specialty');
const Department = require('./Department');

const Doctor = sequelize.define('Doctor', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  profile_id: { type: DataTypes.BIGINT, unique: true, allowNull: false },
  specialty_id: { type: DataTypes.SMALLINT },
  department_id: { type: DataTypes.SMALLINT },
  license_no: { type: DataTypes.STRING, unique: true },
  bio: { type: DataTypes.STRING }
}, {
  tableName: 'doctors',
  timestamps: false
});

Doctor.belongsTo(Profile, { foreignKey: 'profile_id', onDelete: 'CASCADE' });
Profile.hasOne(Doctor, { foreignKey: 'profile_id' });
Doctor.belongsTo(Specialty, { foreignKey: 'specialty_id' });
Doctor.belongsTo(Department, { foreignKey: 'department_id' });

module.exports = Doctor;
