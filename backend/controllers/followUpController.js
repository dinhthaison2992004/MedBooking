const { sequelize } = require('../config/database')
const { Op } = require('sequelize')
const { FollowUpAppointment, Encounter, Patient, Doctor, Profile, Appointment, AppointmentSlot } = require('../models')

async function resolveDoctorId(userId) {
  const profile = await Profile.findOne({ where: { user_id: userId } })
  if (!profile) return null
  const doctor = await Doctor.findOne({ where: { profile_id: profile.id } })
  return doctor?.id || null
}

// PHẦN 3 - Quy trình 1: Bác sĩ tạo lịch hẹn tái khám sau khi khám xong
// POST /api/follow-up
exports.createFollowUp = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const userId = req.user?.id
    if (!userId) {
      await t.rollback()
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const doctorId = await resolveDoctorId(userId)
    if (!doctorId) {
      await t.rollback()
      return res.status(404).json({ message: 'Doctor not found' })
    }

    const { encounter_id, scheduled_date, scheduled_time, reason, notes } = req.body

    if (!encounter_id || !scheduled_date) {
      await t.rollback()
      return res.status(400).json({ message: 'encounter_id và scheduled_date là bắt buộc' })
    }

    // Kiểm tra encounter có tồn tại và thuộc về doctor này không
    const encounter = await Encounter.findByPk(encounter_id, { transaction: t })
    if (!encounter) {
      await t.rollback()
      return res.status(404).json({ message: 'Encounter not found' })
    }

    if (encounter.doctor_id !== doctorId) {
      await t.rollback()
      return res.status(403).json({ message: 'Không có quyền tạo follow-up cho encounter này' })
    }

    // Tạo follow-up appointment
    const followUp = await FollowUpAppointment.create({
      encounter_id: encounter.id,
      patient_id: encounter.patient_id,
      doctor_id: doctorId,
      scheduled_date: scheduled_date,
      scheduled_time: scheduled_time || null,
      reason: reason || null,
      notes: notes || null,
      status: 'scheduled'
    }, { transaction: t })

    await t.commit()

    // Reload với thông tin đầy đủ
    const fullFollowUp = await FollowUpAppointment.findByPk(followUp.id, {
      include: [
        { model: Encounter },
        { model: Patient, include: [{ model: Profile }] },
        { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] }
      ]
    })

    res.status(201).json({
      message: 'Đã tạo lịch hẹn tái khám',
      follow_up: fullFollowUp
    })
  } catch (err) {
    await t.rollback()
    console.error('❌ createFollowUp error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// PHẦN 3 - Quy trình 2: Nhân viên xác nhận bệnh nhân đến tái khám
// PATCH /api/follow-up/:id/confirm
exports.confirmFollowUp = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const { id } = req.params
    const { appointment_id } = req.body // Optional: link đến Appointment nếu đã đặt lịch

    const followUp = await FollowUpAppointment.findByPk(id, { transaction: t })
    if (!followUp) {
      await t.rollback()
      return res.status(404).json({ message: 'Follow-up appointment not found' })
    }

    // Kiểm tra status
    if (followUp.status === 'completed') {
      await t.rollback()
      return res.status(400).json({ message: 'Follow-up đã hoàn thành' })
    }

    if (followUp.status === 'cancelled') {
      await t.rollback()
      return res.status(400).json({ message: 'Follow-up đã bị hủy' })
    }

    // Link đến appointment nếu có
    if (appointment_id) {
      const appointment = await Appointment.findByPk(appointment_id, { transaction: t })
      if (!appointment) {
        await t.rollback()
        return res.status(404).json({ message: 'Appointment not found' })
      }
      
      // Kiểm tra appointment thuộc về patient này
      if (appointment.patient_id !== followUp.patient_id) {
        await t.rollback()
        return res.status(400).json({ message: 'Appointment không thuộc về bệnh nhân này' })
      }

      await followUp.update({ 
        appointment_id: appointment_id,
        status: 'confirmed',
        confirmed_at: new Date()
      }, { transaction: t })
    } else {
      // Chỉ xác nhận đến, chưa có appointment
      await followUp.update({ 
        status: 'confirmed',
        confirmed_at: new Date()
      }, { transaction: t })
    }

    await t.commit()

    // Reload với thông tin đầy đủ
    const fullFollowUp = await FollowUpAppointment.findByPk(followUp.id, {
      include: [
        { model: Encounter },
        { model: Patient, include: [{ model: Profile }] },
        { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] },
        { model: Appointment, required: false, include: [{ model: AppointmentSlot }] }
      ]
    })

    res.json({
      message: 'Đã xác nhận bệnh nhân đến tái khám',
      follow_up: fullFollowUp
    })
  } catch (err) {
    await t.rollback()
    console.error('❌ confirmFollowUp error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// PHẦN 3 - Quy trình 2: Nhân viên xem danh sách follow-up cần xác nhận
// GET /api/follow-up/pending
exports.getPendingFollowUps = async (req, res) => {
  try {
    const { date } = req.query // Optional: filter theo ngày
    const where = {
      status: { [Op.in]: ['scheduled', 'confirmed'] }
    }

    if (date) {
      where.scheduled_date = date
    } else {
      // Mặc định lấy các follow-up trong ngày hôm nay
      const today = new Date().toISOString().split('T')[0]
      where.scheduled_date = { [Op.gte]: today }
    }

    const followUps = await FollowUpAppointment.findAll({
      where,
      include: [
        { model: Encounter },
        { 
          model: Patient, 
          include: [{ model: Profile, attributes: ['full_name', 'phone', 'national_id'] }] 
        },
        { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] },
        { 
          model: Appointment, 
          required: false,
          include: [{ model: AppointmentSlot }]
        }
      ],
      order: [['scheduled_date', 'ASC'], ['scheduled_time', 'ASC']]
    })

    res.json({
      follow_ups: followUps,
      count: followUps.length
    })
  } catch (err) {
    console.error('❌ getPendingFollowUps error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// PHẦN 3 - Bác sĩ xem danh sách follow-up của mình
// GET /api/follow-up/doctor
exports.getDoctorFollowUps = async (req, res) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })

    const doctorId = await resolveDoctorId(userId)
    if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { date, status } = req.query
    const where = { doctor_id: doctorId }

    if (date) {
      where.scheduled_date = date
    }

    // Filter theo status nếu có
    // Nếu không có filter, hiển thị TẤT CẢ follow-up (bao gồm cả completed)
    // để bác sĩ thấy toàn bộ lịch hẹn, không bị ẩn sau khi hoàn thành encounter
    if (status) {
      where.status = status
    }
    // Nếu không có filter status, không filter → hiển thị tất cả

    const followUps = await FollowUpAppointment.findAll({
      where,
      include: [
        { model: Encounter, required: false }, // required: false để không filter theo encounter status
        { 
          model: Patient, 
          include: [{ model: Profile, attributes: ['full_name', 'phone'] }] 
        },
        { 
          model: Appointment, 
          required: false,
          include: [{ model: AppointmentSlot }]
        }
      ],
      order: [['scheduled_date', 'ASC'], ['scheduled_time', 'ASC']]
    })

    res.json({
      follow_ups: followUps,
      count: followUps.length
    })
  } catch (err) {
    console.error('❌ getDoctorFollowUps error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// PHẦN 3 - Bệnh nhân xem danh sách follow-up của mình
// GET /api/follow-up/patient
exports.getPatientFollowUps = async (req, res) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })

    // Tìm patient record của user
    const profile = await Profile.findOne({ where: { user_id: userId } })
    if (!profile) return res.status(404).json({ message: 'Profile not found' })

    const patient = await Patient.findOne({ where: { profile_id: profile.id } })
    if (!patient) return res.status(404).json({ message: 'Patient not found' })

    const { status } = req.query
    const where = { patient_id: patient.id }

    if (status) {
      where.status = status
    } else {
      // Mặc định chỉ lấy các follow-up chưa hoàn thành
      where.status = { [Op.in]: ['scheduled', 'confirmed'] }
    }

    const followUps = await FollowUpAppointment.findAll({
      where,
      include: [
        { model: Encounter },
        { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] },
        { 
          model: Appointment, 
          required: false,
          include: [{ model: AppointmentSlot, include: [{ model: Room }] }]
        }
      ],
      order: [['scheduled_date', 'DESC'], ['scheduled_time', 'DESC']]
    })

    res.json({
      follow_ups: followUps,
      count: followUps.length
    })
  } catch (err) {
    console.error('❌ getPatientFollowUps error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// PHẦN 3 - Đánh dấu follow-up đã hoàn thành
// PATCH /api/follow-up/:id/complete
exports.completeFollowUp = async (req, res) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })

    const doctorId = await resolveDoctorId(userId)
    if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { id } = req.params
    const followUp = await FollowUpAppointment.findByPk(id)

    if (!followUp) {
      return res.status(404).json({ message: 'Follow-up appointment not found' })
    }

    if (followUp.doctor_id !== doctorId) {
      return res.status(403).json({ message: 'Không có quyền hoàn thành follow-up này' })
    }

    await followUp.update({
      status: 'completed',
      completed_at: new Date()
    })

    const fullFollowUp = await FollowUpAppointment.findByPk(followUp.id, {
      include: [
        { model: Encounter },
        { model: Patient, include: [{ model: Profile }] },
        { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] }
      ]
    })

    res.json({
      message: 'Đã hoàn thành tái khám',
      follow_up: fullFollowUp
    })
  } catch (err) {
    console.error('❌ completeFollowUp error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

