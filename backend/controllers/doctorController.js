const { Doctor, Profile, Department, Specialty, User, Role } = require('../models');
const bcrypt = require('bcrypt');

// Tạo bác sĩ + tài khoản User + Profile
exports.createDoctor = async (req, res) => {
  const { sequelize } = require('../config/database');
  const t = await sequelize.transaction(); // Start transaction
  
  try {
    const { 
      email, password, full_name, phone, gender, dob,
      specialty_id, department_id, license_no, bio, avatar_url
    } = req.body;

    console.log('📝 Creating doctor with data:', { email, full_name, specialty_id, department_id });

    if (!email || !password || !full_name) {
      return res.status(400).json({ message: 'Email, password và tên đầy đủ là bắt buộc' });
    }

    // Kiểm tra email đã tồn tại chưa
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      await t.rollback();
      return res.status(400).json({ message: 'Email đã tồn tại' });
    }

    // Hash mật khẩu
    const password_hash = await bcrypt.hash(password, 10);

    // Tạo User với role DOCTOR
    const user = await User.create({
      email,
      password_hash,
      role: 'DOCTOR',
      is_active: true
    }, { transaction: t });
    console.log('✅ User created:', user.id);

    // Tạo Profile
    const profile = await Profile.create({
      user_id: user.id,
      full_name,
      phone: phone || null,
      gender: gender || null,
      dob: dob || null,
      avatar_url: avatar_url || null
    }, { transaction: t });
    console.log('✅ Profile created:', profile.id);

    // Tạo Doctor - chuyển empty string thành null
    const doctor = await Doctor.create({
      profile_id: profile.id,
      specialty_id: specialty_id || null,
      department_id: department_id || null,
      license_no: license_no || null,
      bio: bio || null
    }, { transaction: t });
    console.log('✅ Doctor created:', doctor.id);

    await t.commit(); // Commit transaction
    console.log('✅ Transaction committed successfully');

    res.status(201).json({ 
      message: 'Tạo bác sĩ thành công',
      doctor, 
      profile, 
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    await t.rollback(); // Rollback nếu có lỗi
    console.error('❌ Create doctor error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Lấy danh sách tất cả bác sĩ
exports.getAllDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.findAll({
      include: [{ model: Profile, attributes: ['id','full_name','gender','phone','avatar_url'] }, Department, Specialty]
    });
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Lấy bác sĩ theo ID
exports.getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findByPk(req.params.id, {
      include: [Profile, Department, Specialty]
    });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    res.json(doctor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Cập nhật bác sĩ
exports.updateDoctor = async (req, res) => {
  const { sequelize } = require('../config/database')
  const t = await sequelize.transaction()
  try {
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) {
      await t.rollback()
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const { specialty_id, department_id, license_no, bio, avatar_url } = req.body;
    await doctor.update({ specialty_id, department_id, license_no, bio }, { transaction: t });

    if (avatar_url !== undefined) {
      const profile = await Profile.findByPk(doctor.profile_id)
      if (profile) await profile.update({ avatar_url }, { transaction: t })
    }

    await t.commit()
    // return with fresh profile data
    const updated = await Doctor.findByPk(req.params.id, { include: [{ model: Profile, attributes: ['id','full_name','phone','gender','dob','avatar_url'] }, Department, Specialty] })
    res.json(updated)
  } catch (err) {
    await t.rollback()
    res.status(500).json({ message: err.message });
  }
};

// Xoá bác sĩ
exports.deleteDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findByPk(req.params.id);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    // Xóa luôn User và Profile
    const user = await User.findByPk(doctor.profile_id);
    if (user) await user.destroy();

    await doctor.destroy();
    res.json({ message: 'Doctor deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public list of doctors for patients to view/booking
exports.publicListDoctors = async (req, res) => {
  try {
    const { department_id, specialty_id } = req.query;
    const where = {};
    
    if (department_id) {
      where.department_id = department_id;
    }
    if (specialty_id) {
      where.specialty_id = specialty_id;
    }

    const doctors = await Doctor.findAll({
      where,
      include: [
        { model: Profile, attributes: ['full_name','gender','phone','avatar_url'] },
        { model: Department, attributes: ['id','name'] },
        { model: Specialty, attributes: ['id','name'] }
      ],
      attributes: ['id','license_no','bio']
    });
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};