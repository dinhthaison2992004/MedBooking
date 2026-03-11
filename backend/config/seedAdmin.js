const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Role = require('../models/Role');

const createAdminUser = async () => {
  try {
    // Tạo các role cần thiết
    const roles = [
      { code: 'ADMIN', name: 'Administrator' },
      { code: 'DOCTOR', name: 'Doctor' },
      { code: 'PATIENT', name: 'Patient' },
      { code: 'STAFF', name: 'Staff' }
    ];

    for (const roleData of roles) {
      let role = await Role.findOne({ where: { code: roleData.code } });
      if (!role) {
        role = await Role.create(roleData);
        console.log(`✅ Role ${roleData.code} created`);
      }
    }

    // Kiểm tra user Admin
    const adminEmail = 'admin@healthmate.com';
    let adminUser = await User.findOne({ where: { email: adminEmail } });
    if (!adminUser) {
      const passwordHash = await bcrypt.hash('123456', 10);
      adminUser = await User.create({
        email: adminEmail,
        password_hash: passwordHash,
        role: 'ADMIN',
        is_active: true,
      });
      console.log('✅ Admin user created with ADMIN role');
      console.log(`📧 Email: ${adminEmail}`);
      console.log(`🔑 Password: 123456`);
    } else {
      // Cập nhật role thành ADMIN nếu khác ADMIN
      if (adminUser.role !== 'ADMIN') {
        adminUser.role = 'ADMIN';
        await adminUser.save();
        console.log('✅ Updated existing admin user role to ADMIN');
      } else {
        console.log('✅ Admin user already exists with ADMIN role');
      }
      console.log(`📧 Email: ${adminEmail}`);
      console.log(`🔑 Password: 123456 (nếu cần reset, hãy xóa user và chạy lại script)`);
    }
  } catch (error) {
    console.error('❌ Seed admin failed:', error);
    throw error;
  }
};

// Chạy script nếu được gọi trực tiếp
if (require.main === module) {
  const { connectDB, sequelize } = require('./database');
  connectDB()
    .then(() => createAdminUser())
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

module.exports = createAdminUser;
