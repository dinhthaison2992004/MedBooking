// controllers/patientController.js
const { User, Profile, Patient } = require('../models');
const { Op } = require('sequelize');

// GET /api/patients/profile - Lấy thông tin profile bệnh nhân
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id; // Từ authMiddleware

    const user = await User.findByPk(userId, {
      include: [
        {
          model: Profile,
          as: 'profile',
          include: [
            {
              model: Patient,
              foreignKey: 'profile_id'
            }
          ]
        }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'Người dùng không tồn tại' });
    }

    // Tìm patient record riêng nếu có profile
    let patient = null;
    if (user.profile) {
      patient = await Patient.findOne({ where: { profile_id: user.profile.id } });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      },
      profile: user.profile,
      patient: patient
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Lỗi server: ' + error.message });
  }
};

// PUT /api/patients/profile - Cập nhật profile bệnh nhân
exports.updateProfile = async (req, res) => {
  const { sequelize } = require('../config/database');
  const t = await sequelize.transaction();

  try {
    const userId = req.user.id;
    let {
      full_name,
      dob,
      gender,
      phone,
      address,
      insurance_no,
      blood_type,
      note
    } = req.body;

    // Chuyển empty string thành null
    dob = dob && dob.trim() !== '' ? dob : null;
    gender = gender && gender.trim() !== '' ? gender : null;
    phone = phone && phone.trim() !== '' ? phone : null;
    address = address && address.trim() !== '' ? address : null;
    insurance_no = insurance_no && insurance_no.trim() !== '' ? insurance_no : null;
    blood_type = blood_type && blood_type.trim() !== '' ? blood_type : null;
    note = note && note.trim() !== '' ? note : null;

    console.log('📝 Updating profile for user:', userId);
    console.log('📋 Data:', { full_name, dob, gender, phone, address, insurance_no, blood_type });

    // Tìm user
    const user = await User.findByPk(userId, {
      include: [{ model: Profile, as: 'profile' }]
    });

    if (!user) {
      await t.rollback();
      return res.status(404).json({ message: 'Người dùng không tồn tại' });
    }

    let profile = user.profile;

    // Nếu chưa có profile thì tạo mới
    if (!profile) {
      console.log('✨ Creating new profile...');
      profile = await Profile.create({
        user_id: userId,
        full_name: full_name || 'Chưa cập nhật',
        dob: dob || null,
        gender: gender || null,
        phone: phone || null,
        address: address || null
      }, { transaction: t });
      console.log('✅ Profile created:', profile.id);
    } else {
      // Cập nhật profile
      console.log('🔄 Updating existing profile:', profile.id);
      const updateData = {};
      if (full_name !== undefined) updateData.full_name = full_name || profile.full_name;
      if (dob !== undefined) updateData.dob = dob;
      if (gender !== undefined) updateData.gender = gender;
      if (phone !== undefined) updateData.phone = phone;
      if (address !== undefined) updateData.address = address;
      
      // Check if phone is being changed to a value that already exists in another profile
      if (phone && phone !== profile.phone) {
        const existingProfile = await Profile.findOne({ 
          where: { phone, id: { [Op.ne]: profile.id } }, 
          transaction: t 
        });
        if (existingProfile) {
          await t.rollback();
          return res.status(409).json({ message: 'Số điện thoại đã được sử dụng bởi người dùng khác' });
        }
      }
      
      await profile.update(updateData, { transaction: t });
      console.log('✅ Profile updated');
    }

    // Tìm hoặc tạo Patient record
    let patient = await Patient.findOne({ where: { profile_id: profile.id } });

    if (!patient) {
      console.log('✨ Creating new patient record...');
      patient = await Patient.create({
        profile_id: profile.id,
        insurance_no: insurance_no || null,
        blood_type: blood_type || null,
        note: note || null
      }, { transaction: t });
      console.log('✅ Patient record created:', patient.id);
    } else {
      console.log('🔄 Updating existing patient record:', patient.id);
      const patientUpdateData = {};
      if (insurance_no !== undefined) patientUpdateData.insurance_no = insurance_no;
      if (blood_type !== undefined) patientUpdateData.blood_type = blood_type;
      if (note !== undefined) patientUpdateData.note = note;
      
      await patient.update(patientUpdateData, { transaction: t });
      console.log('✅ Patient record updated');
    }

    await t.commit();
    console.log('✅ Transaction committed successfully');

    res.json({
      message: 'Cập nhật thông tin thành công',
      profile,
      patient
    });
  } catch (error) {
    await t.rollback();
    console.error('❌ Update profile error:', error);
    
    // Handle specific database errors
    if (error.name === 'SequelizeUniqueConstraintError') {
      // Check which unique field caused the error
      if (error.errors && error.errors.length > 0) {
        const field = error.errors[0].path;
        if (field === 'phone') {
          return res.status(409).json({ message: 'Số điện thoại đã được sử dụng bởi người dùng khác' });
        } else if (field === 'national_id') {
          return res.status(409).json({ message: 'CMND/CCCD đã được đăng ký' });
        }
      }
      return res.status(409).json({ message: 'Dữ liệu bị trùng lặp' });
    }
    
    res.status(500).json({ message: 'Lỗi server: ' + error.message });
  }
};

// PHẦN 2 - Quy trình 2: Bệnh nhân xem lịch sử đơn thuốc
// GET /api/patients/prescriptions/history
exports.getPrescriptionHistory = async (req, res) => {
  try {
    const userId = req.user.id // Từ authMiddleware
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    // Tìm patient record của user hiện tại
    const user = await User.findByPk(userId, {
      include: [
        {
          model: Profile,
          as: 'profile',
          include: [
            {
              model: Patient,
              foreignKey: 'profile_id'
            }
          ]
        }
      ]
    })

    if (!user || !user.profile) {
      return res.status(404).json({ message: 'Không tìm thấy profile của bệnh nhân' })
    }

    const patient = await Patient.findOne({ where: { profile_id: user.profile.id } })
    if (!patient) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin bệnh nhân' })
    }

    // Lấy tất cả encounters của bệnh nhân
    const { Encounter, Prescription, PrescriptionItem, Medication, Diagnosis, Appointment, AppointmentSlot, Doctor, Room, Profile: ProfileModel } = require('../models')

    const encounters = await Encounter.findAll({
      where: { patient_id: patient.id },
      include: [
        {
          model: Prescription,
          include: [
            {
              model: PrescriptionItem,
              include: [{ model: Medication }]
            },
            {
              model: Doctor,
              include: [{ model: ProfileModel, attributes: ['full_name'] }]
            }
          ]
        },
        { model: Diagnosis },
        {
          model: Appointment,
          required: false,
          include: [
            {
              model: AppointmentSlot,
              include: [
                { model: Room },
                { model: Doctor, include: [{ model: ProfileModel, attributes: ['full_name'] }] }
              ]
            }
          ]
        },
        {
          model: Doctor,
          include: [{ model: ProfileModel, attributes: ['full_name'] }]
        }
      ],
      order: [['started_at', 'DESC']],
      limit: 50 // Giới hạn 50 lần khám gần nhất
    })

    // Format response theo từng lần khám
    const treatmentHistory = encounters.map(encounter => {
      const prescriptions = encounter.Prescriptions || []
      const diagnoses = encounter.Diagnoses || []
      const appointment = encounter.Appointment

      return {
        encounter_id: encounter.id,
        visit_date: encounter.started_at,
        completed_date: encounter.ended_at,
        summary: encounter.summary,
        doctor: encounter.Doctor ? {
          id: encounter.Doctor.id,
          name: encounter.Doctor.Profile?.full_name
        } : null,
        appointment: appointment ? {
          id: appointment.id,
          slot: appointment.AppointmentSlot ? {
            start_at: appointment.AppointmentSlot.start_at,
            end_at: appointment.AppointmentSlot.end_at,
            room: appointment.AppointmentSlot.Room?.name || appointment.AppointmentSlot.Room?.code
          } : null
        } : null,
        diagnoses: diagnoses.map(dx => ({
          code: dx.code,
          description: dx.description,
          is_primary: dx.is_primary
        })),
        prescriptions: prescriptions.map(pres => ({
          id: pres.id,
          created_at: pres.created_at,
          note: pres.note,
          doctor: pres.Doctor ? {
            id: pres.Doctor.id,
            name: pres.Doctor.Profile?.full_name
          } : null,
          items: pres.PrescriptionItems ? pres.PrescriptionItems.map(item => ({
            id: item.id,
            medication: {
              id: item.Medication.id,
              name: item.Medication.name,
              unit: item.Medication.unit,
              description: item.Medication.description
            },
            dosage: item.dosage,
            frequency: item.frequency,
            duration_days: item.duration_days,
            quantity: item.quantity,
            unit_price: item.unit_price,
            amount: item.amount
          })) : []
        }))
      }
    })

    res.json({
      patient: {
        id: patient.id,
        profile: {
          full_name: user.profile.full_name,
          phone: user.profile.phone
        }
      },
      treatment_history: treatmentHistory,
      summary: {
        total_visits: encounters.length,
        total_prescriptions: encounters.reduce((sum, enc) => sum + (enc.Prescriptions?.length || 0), 0)
      }
    })
  } catch (error) {
    console.error('Get prescription history error:', error)
    res.status(500).json({ message: 'Lỗi server: ' + error.message })
  }
}

// PHẦN 2 - Quy trình 2: Bệnh nhân xem chi tiết một đơn thuốc
// GET /api/patients/prescriptions/:prescriptionId
exports.getPrescriptionDetail = async (req, res) => {
  try {
    const userId = req.user.id
    const { prescriptionId } = req.params

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    // Tìm patient record của user hiện tại
    const user = await User.findByPk(userId, {
      include: [{ model: Profile, as: 'profile' }]
    })

    if (!user || !user.profile) {
      return res.status(404).json({ message: 'Không tìm thấy profile' })
    }

    const patient = await Patient.findOne({ where: { profile_id: user.profile.id } })
    if (!patient) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin bệnh nhân' })
    }

    // Lấy đơn thuốc và kiểm tra quyền sở hữu
    const { Prescription, PrescriptionItem, Medication, Encounter, Doctor, Profile: ProfileModel } = require('../models')

    const prescription = await Prescription.findOne({
      where: {
        id: prescriptionId,
        patient_id: patient.id
      },
      include: [
        {
          model: PrescriptionItem,
          include: [{ model: Medication }]
        },
        {
          model: Doctor,
          include: [{ model: ProfileModel, attributes: ['full_name', 'phone'] }]
        },
        {
          model: Encounter,
          include: [
            {
              model: Appointment,
              required: false,
              include: [
                {
                  model: AppointmentSlot,
                  include: [{ model: Room }]
                }
              ]
            }
          ]
        }
      ]
    })

    if (!prescription) {
      return res.status(404).json({ message: 'Không tìm thấy đơn thuốc' })
    }

    res.json({
      prescription: {
        id: prescription.id,
        created_at: prescription.created_at,
        note: prescription.note,
        doctor: prescription.Doctor ? {
          id: prescription.Doctor.id,
          name: prescription.Doctor.Profile?.full_name,
          phone: prescription.Doctor.Profile?.phone
        } : null,
        encounter: prescription.Encounter ? {
          id: prescription.Encounter.id,
          visit_date: prescription.Encounter.started_at,
          summary: prescription.Encounter.summary
        } : null,
        items: prescription.PrescriptionItems.map(item => ({
          id: item.id,
          medication: {
            id: item.Medication.id,
            name: item.Medication.name,
            unit: item.Medication.unit,
            description: item.Medication.description
          },
          dosage: item.dosage,
          frequency: item.frequency,
          duration_days: item.duration_days,
          quantity: item.quantity,
          unit_price: item.unit_price,
          amount: item.amount,
          usage_instructions: `${item.dosage}, ${item.frequency}, trong ${item.duration_days} ngày`
        }))
      }
    })
  } catch (error) {
    console.error('Get prescription detail error:', error)
    res.status(500).json({ message: 'Lỗi server: ' + error.message })
  }
}

module.exports = exports;

