const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Profile = sequelize.define('Profile', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.BIGINT, unique: true },
  full_name: { type: DataTypes.STRING, allowNull: false },
  dob: { type: DataTypes.DATEONLY, validate: { isBefore: new Date().toISOString().split('T')[0] } },
  gender: { type: DataTypes.ENUM('MALE','FEMALE','OTHER') }, // Fixed: uppercase
  phone: { type: DataTypes.STRING, unique: true },
  national_id: { type: DataTypes.STRING, unique: true },
  email: { type: DataTypes.STRING },
  avatar_url: { type: DataTypes.STRING },
  address: { type: DataTypes.STRING },
}, {
  tableName: 'profiles',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

// Associations are defined in models/index.js

module.exports = Profile;
