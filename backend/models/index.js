const { Sequelize } = require('sequelize');
const { sequelize } = require('../config/database');

// Import các model
const User = require('./User');
const Role = require('./Role');
const Profile = require('./Profile');
const Patient = require('./Patient');
const Doctor = require('./Doctor');
const Specialty = require('./Specialty');
const Department = require('./Department');
const Room = require('./Room');
const DoctorSchedule = require('./DoctorSchedule');
const AppointmentSlot = require('./AppointmentSlot');
const ScheduleRequest = require('./ScheduleRequest');
const SlotSeat = require('./SlotSeat');
const Appointment = require('./Appointment');
const Encounter = require('./Encounter');
const Diagnosis = require('./Diagnosis');
const Medication = require('./Medication');
const Prescription = require('./Prescription');
const PrescriptionItem = require('./PrescriptionItem');
const LabOrder = require('./LabOrder');
const LabResult = require('./LabResult');
const LabPackage = require('./LabPackage');
const HealthPackage = require('./HealthPackage');
const PackageBooking = require('./PackageBooking');
const Attachment = require('./Attachment');
const Invoice = require('./Invoice');
const InvoiceItem = require('./InvoiceItem');
const Payment = require('./Payment');
const DeviceToken = require('./DeviceToken');
const Notification = require('./Notification');
const FollowUpAppointment = require('./FollowUpAppointment');
const NewsCategory = require('./NewsCategory');
const News = require('./News');

// Setup associations (quan hệ giữa các bảng)
// User - Profile (1-1)
User.hasOne(Profile, { foreignKey: 'user_id', as: 'profile' });
Profile.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Doctor - Profile (1-1) - Đã có trong Doctor.js
// Patient - Profile (1-1) - Đã có trong Patient.js
// Doctor - Specialty, Department - Đã có trong Doctor.js

// NewsCategory - News (1-N)
NewsCategory.hasMany(News, { foreignKey: 'category_id', as: 'news' });
News.belongsTo(NewsCategory, { foreignKey: 'category_id', as: 'category' });

// User - News (1-N) - Author
User.hasMany(News, { foreignKey: 'author_id', as: 'authoredNews' });
News.belongsTo(User, { foreignKey: 'author_id', as: 'author' });

const db = {
  sequelize,
  Sequelize,
  User,
  Role,
  Profile,
  Patient,
  Doctor,
  Specialty,
  Department,
  Room,
  DoctorSchedule,
  AppointmentSlot,
  ScheduleRequest,
  SlotSeat,
  Appointment,
  Encounter,
  Diagnosis,
  Medication,
  Prescription,
  PrescriptionItem,
  LabOrder,
  LabResult,
  LabPackage,
  HealthPackage,
  PackageBooking,
  Attachment,
  Invoice,
  InvoiceItem,
  Payment,
  DeviceToken,
  Notification,
  FollowUpAppointment,
  NewsCategory,
  News
};

module.exports = db;
