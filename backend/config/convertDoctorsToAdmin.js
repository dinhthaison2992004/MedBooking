const User = require('../models/User');

const convertDoctorsToAdmin = async () => {
  try {
    console.log('🔄 Bắt đầu chuyển đổi tài khoản bác sĩ thành admin...');

    // Tìm tất cả user có role DOCTOR
    const doctors = await User.findAll({
      where: { role: 'DOCTOR' }
    });

    if (doctors.length === 0) {
      console.log('ℹ️  Không tìm thấy tài khoản bác sĩ nào');
      return;
    }

    console.log(`📋 Tìm thấy ${doctors.length} tài khoản bác sĩ`);

    for (const doctorUser of doctors) {
      // Đổi role thành ADMIN
      await doctorUser.update({ role: 'ADMIN' });
      console.log(`✅ Đã chuyển ${doctorUser.email} từ DOCTOR sang ADMIN`);
    }

    console.log('✅ Hoàn tất chuyển đổi!');
  } catch (error) {
    console.error('❌ Lỗi khi chuyển đổi:', error);
    throw error;
  }
};

// Chạy script nếu được gọi trực tiếp
if (require.main === module) {
  const { connectDB, sequelize } = require('./database');
  connectDB()
    .then(() => convertDoctorsToAdmin())
    .then(() => {
      console.log('✅ Hoàn tất!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Lỗi:', error);
      process.exit(1);
    })
    .finally(() => {
      sequelize.close();
    });
}

module.exports = convertDoctorsToAdmin;

