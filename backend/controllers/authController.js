// controllers/authController.js
const { User, Profile, Doctor, Specialty, Department } = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ message: 'Invalid email or password' });

    // Tạo JWT với role
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: process.env.JWT_EXPIRE || '1d' }
    );

    // Trả về token và user info
    res.json({ 
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        is_active: user.is_active
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.register = async (req, res) => {
  const { name, email, password, role = 'PATIENT' } = req.body;

  try {
    // Kiểm tra user đã tồn tại chưa
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Tạo user mới
    const user = await User.create({
      email,
      password_hash: passwordHash,
      role,
      is_active: true,
    });

    // Tạo profile nếu có name
    if (name) {
      const Profile = require('../models/Profile');
      await Profile.create({
        user_id: user.id,
        full_name: name,
      });
    }

    // Tạo JWT
    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '1d' });

    res.status(201).json({ 
      message: 'User created successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET current profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const profile = await Profile.findOne({ 
      where: { user_id: userId },
      include: [
        {
          model: Doctor,
          include: [
            { model: Specialty },
            { model: Department }
          ],
          required: false
        }
      ]
    })
    
    if (!profile) {
      return res.json({})
    }
    
    const profileData = profile.toJSON()
    
    // Nếu là bác sĩ, thêm thông tin doctor
    if (profileData.Doctor) {
      profileData.doctor = {
        id: profileData.Doctor.id,
        specialty_id: profileData.Doctor.specialty_id,
        department_id: profileData.Doctor.department_id,
        license_no: profileData.Doctor.license_no,
        bio: profileData.Doctor.bio,
        specialty: profileData.Doctor.Specialty,
        department: profileData.Doctor.Department
      }
      delete profileData.Doctor
    }
    
    res.json(profileData)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// PUT update profile
exports.updateProfile = async (req, res) => {
  const { sequelize } = require('../config/database')
  const t = await sequelize.transaction()
  try {
    const userId = req.user?.id
    if (!userId) {
      await t.rollback()
      return res.status(401).json({ message: 'Unauthorized' })
    }

    // full_name is required per model; ensure fallback when creating
    const updatable = ['full_name','phone','gender','dob','address','email','national_id', 'avatar_url']
    const data = {}
    for (const k of updatable) if (req.body[k] !== undefined) data[k] = req.body[k]
    // Map frontend 'name' field to 'full_name' for compatibility
    if (!data.full_name && req.body.name) data.full_name = req.body.name

    let profile = await Profile.findOne({ where: { user_id: userId }, transaction: t })
    if (!profile) {
      profile = await Profile.create({ user_id: userId, full_name: data.full_name || 'Unknown', ...data }, { transaction: t })
    } else {
      await profile.update(data, { transaction: t })
    }

    // Nếu là bác sĩ, cập nhật thông tin doctor
    if (req.user.role === 'DOCTOR') {
      const doctorData = {}
      if (req.body.specialty_id !== undefined) doctorData.specialty_id = req.body.specialty_id
      if (req.body.department_id !== undefined) doctorData.department_id = req.body.department_id
      if (req.body.license_no !== undefined) doctorData.license_no = req.body.license_no
      if (req.body.bio !== undefined) doctorData.bio = req.body.bio

      if (Object.keys(doctorData).length > 0) {
        let doctor = await Doctor.findOne({ where: { profile_id: profile.id }, transaction: t })
        if (doctor) {
          await doctor.update(doctorData, { transaction: t })
        }
      }
    }

    await t.commit()

    // Reload với thông tin đầy đủ
    const updatedProfile = await Profile.findOne({ 
      where: { user_id: userId },
      include: [
        {
          model: Doctor,
          include: [
            { model: Specialty },
            { model: Department }
          ],
          required: false
        }
      ]
    })

    const profileData = updatedProfile.toJSON()
    
    // Nếu là bác sĩ, thêm thông tin doctor
    if (profileData.Doctor) {
      profileData.doctor = {
        id: profileData.Doctor.id,
        specialty_id: profileData.Doctor.specialty_id,
        department_id: profileData.Doctor.department_id,
        license_no: profileData.Doctor.license_no,
        bio: profileData.Doctor.bio,
        specialty: profileData.Doctor.Specialty,
        department: profileData.Doctor.Department
      }
      delete profileData.Doctor
    }

    res.json(profileData)
  } catch (err) {
    await t.rollback()
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'Phone or national ID already exists' })
    }
    if (err.name === 'SequelizeValidationError') {
      return res.status(400).json({ message: err.errors?.[0]?.message || 'Validation error' })
    }
    res.status(500).json({ message: err.message })
  }
}