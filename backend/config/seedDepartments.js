const Department = require('../models/Department');

const seedDepartments = async () => {
  try {
    const departments = [
      { code: 'TMH', name: 'Tai Mũi Họng' },
      { code: 'MAT', name: 'Mắt' },
      { code: 'RHM', name: 'Răng Hàm Mặt' },
      { code: 'TM', name: 'Tim Mạch' },
      { code: 'THK', name: 'Thần Kinh' },
      { code: 'TIEU_HOA', name: 'Tiêu Hóa' },
      { code: 'NOI_TIET', name: 'Nội Tiết' },
      { code: 'THAN_TIET_NIEU', name: 'Thận Tiết Niệu' },
      { code: 'CO_XUONG_KHOP', name: 'Cơ Xương Khớp' },
      { code: 'DA_LIEU', name: 'Da Liễu' },
      { code: 'SAN_PHU', name: 'Sản Phụ Khoa' },
      { code: 'NHI', name: 'Nhi Khoa' },
      { code: 'UNG_BUOU', name: 'Ung Bướu' },
      { code: 'HO_HAP', name: 'Hô Hấp' },
      { code: 'TAM_THAN', name: 'Tâm Thần' },
      { code: 'NOI_TONG_HOP', name: 'Nội Tổng Hợp' },
      { code: 'NGOAI_TONG_HOP', name: 'Ngoại Tổng Hợp' },
      { code: 'CAP_CUU', name: 'Cấp Cứu' },
      { code: 'CHAM_CUU', name: 'Châm Cứu' },
      { code: 'Y_HOC_CO_TRUYEN', name: 'Y Học Cổ Truyền' },
    ];

    console.log('🌱 Bắt đầu seed dữ liệu khoa...');

    for (const deptData of departments) {
      const [department, created] = await Department.findOrCreate({
        where: { code: deptData.code },
        defaults: { name: deptData.name }
      });

      if (created) {
        console.log(`✅ Đã tạo khoa: ${deptData.name} (${deptData.code})`);
      } else {
        // Cập nhật tên nếu đã tồn tại
        if (department.name !== deptData.name) {
          await department.update({ name: deptData.name });
          console.log(`🔄 Đã cập nhật khoa: ${deptData.name} (${deptData.code})`);
        } else {
          console.log(`⏭️  Khoa đã tồn tại: ${deptData.name} (${deptData.code})`);
        }
      }
    }

    console.log('✅ Hoàn tất seed dữ liệu khoa!');
  } catch (error) {
    console.error('❌ Lỗi khi seed dữ liệu khoa:', error);
    throw error;
  }
};

// Chạy script nếu được gọi trực tiếp
if (require.main === module) {
  const { connectDB, sequelize } = require('./database');
  connectDB()
    .then(() => seedDepartments())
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

module.exports = seedDepartments;

