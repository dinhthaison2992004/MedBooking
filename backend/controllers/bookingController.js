const { Appointment, AppointmentSlot, SlotSeat, Patient, Profile, User, Doctor, Room, PackageBooking, LabPackage, HealthPackage } = require('../models')
const { Op } = require('sequelize')
const notificationController = require('./notificationController')

const ACTIVE_APPOINTMENT_STATUSES = ['pending', 'confirmed', 'checked_in', 'completed']

function getCancelDeadline(startAt) {
  // deadline = start time - 24h
  const start = new Date(startAt)
  return new Date(start.getTime() - 24 * 60 * 60 * 1000)
}

// Book appointment with Sepay payment
exports.bookAppointmentWithSepay = async (req, res) => {
  const { sequelize } = require('../config/database')
  const { generateInvoiceCode } = require('./billingController')
  const { generateQRCode } = require('../utils/sepay')
  const { Invoice, InvoiceItem } = require('../models')
  const { Transaction } = require('sequelize')
  const t = await sequelize.transaction({
    isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ
  })
  try {
    const { slot_id, patient_name, patient_phone, patient_note } = req.body

    if (!slot_id) {
      await t.rollback()
      return res.status(400).json({ message: 'slot_id là bắt buộc' })
    }

    // Kiểm tra user đã đăng nhập
    if (!req.user || req.user.role !== 'PATIENT') {
      await t.rollback()
      return res.status(403).json({ message: 'Chỉ tài khoản bệnh nhân đã đăng nhập mới được đặt lịch' })
    }

    // Lấy profile của user
    const userProfile = await Profile.findOne({ where: { user_id: req.user.id }, transaction: t })
    if (!userProfile || !userProfile.full_name || !userProfile.phone) {
      await t.rollback()
      return res.status(400).json({ message: 'Vui lòng cập nhật hồ sơ (họ tên, số điện thoại) trước khi đặt lịch' })
    }

    // Tìm hoặc tạo Patient record
    let patient = await Patient.findOne({ where: { profile_id: userProfile.id }, transaction: t })
    if (!patient) {
      patient = await Patient.create({ profile_id: userProfile.id }, { transaction: t })
    }

    // Lock slot first to prevent concurrent bookings on the same slot
    const slot = await AppointmentSlot.findByPk(slot_id, { 
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (!slot) {
      await t.rollback()
      return res.status(404).json({ message: 'Slot không tồn tại' })
    }
    if (slot.status === 'closed' || slot.status === 'blocked') {
      await t.rollback()
      return res.status(409).json({ message: 'Slot không khả dụng' })
    }

    // Chặn đặt trùng: nếu bệnh nhân đã có lịch với cùng slot (chưa hủy) thì không cho đặt thêm
    const existingAppointment = await Appointment.findOne({
      where: {
        slot_id,
        patient_id: patient.id,
        status: { [Op.in]: ['pending', 'confirmed', 'completed'] }
      },
      transaction: t
    })
    if (existingAppointment) {
      await t.rollback()
      return res.status(409).json({ message: 'Bạn đã có lịch trong khung giờ này rồi, không thể đặt trùng.' })
    }

    // Kiểm tra ghế còn trống - lock tất cả seats và appointments của slot này
    let seats = await SlotSeat.findAll({ 
      where: { slot_id }, 
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (!seats.length) {
      for (let i = 1; i <= slot.capacity; i++) {
        await SlotSeat.create({ slot_id, seat_no: i }, { transaction: t })
      }
      // Reload seats after creation
      seats = await SlotSeat.findAll({ 
        where: { slot_id }, 
        transaction: t,
        lock: t.LOCK.UPDATE
      })
    }
    
    // Lock ALL appointments for this slot to prevent race conditions
    // Check all appointments (including cancelled) because seat_id has unique constraint
    const allAppointmentsWithSeats = await Appointment.findAll({ 
      where: { slot_id }, 
      attributes: ['id', 'seat_id'],
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    const takenSeatIds = new Set(allAppointmentsWithSeats.map(a => a.seat_id).filter(id => id != null))
    
    // Find first free seat
    const freeSeat = seats.find(s => !takenSeatIds.has(s.id))
    if (!freeSeat) {
      await t.rollback()
      return res.status(409).json({ message: 'Không còn chỗ trống' })
    }
    
    // Final verification: check if this specific seat_id is already taken (globally, not just in this slot)
    // This is critical because seat_id has unique constraint across all slots
    const globalSeatCheck = await Appointment.findOne({ 
      where: { 
        seat_id: freeSeat.id
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (globalSeatCheck) {
      await t.rollback()
      return res.status(409).json({ message: 'Ghế đã được sử dụng, vui lòng thử lại' })
    }

    // Tạo appointment với status pending
    const appointment = await Appointment.create({
      slot_id,
      seat_id: freeSeat.id,
      patient_id: patient.id,
      status: 'pending',
      reason: patient_note || 'Thanh toán Sepay'
    }, { transaction: t })

    // Tạo invoice cho appointment - giá cố định 100.000 VND
    const invoiceCode = await generateInvoiceCode()
    const appointmentPrice = 100000 // Giá cố định 100.000 VND

    const invoice = await Invoice.create({
      code: invoiceCode,
      patient_id: patient.id,
      subtotal: appointmentPrice,
      tax_amount: 0,
      total_amount: appointmentPrice,
      status: 'unpaid',
      qr_generated: false
    }, { transaction: t })

    // Tạo invoice item
    await InvoiceItem.create({
      invoice_id: invoice.id,
      item_type: 'consultation', // Loại consultation
      ref_id: appointment.id,
      description: `Phí khám bác sĩ - Lịch hẹn #${appointment.id}`,
      quantity: 1,
      unit_price: appointmentPrice,
      amount: appointmentPrice
    }, { transaction: t })

    // Tạo QR code Sepay
    const qrContent = invoiceCode
    const qrData = await generateQRCode({
      amount: appointmentPrice,
      content: qrContent,
      invoiceCode: invoiceCode
    })

    // Cập nhật invoice với QR data
    await invoice.update({
      qr_generated: true,
      qr_data: qrData,
      payment_method: 'sepay'
    }, { transaction: t })

    await t.commit()

    // Tạo thông báo cho bệnh nhân
    try {
      await notificationController.notifyPatientAppointmentCreated(appointment.id)
    } catch (notifError) {
      console.error('❌ Error creating notifications:', notifError)
    }

    res.status(201).json({
      message: 'Đặt lịch thành công, vui lòng thanh toán',
      appointment: {
        id: appointment.id,
        slot_id,
        status: 'pending'
      },
      invoice: {
        id: invoice.id,
        code: invoiceCode,
        total_amount: appointmentPrice
      },
      payment: {
        qr_code: qrData.qr_code,
        qr_data_url: qrData.qr_data_url,
        account_number: qrData.account_number,
        account_name: qrData.account_name,
        amount: appointmentPrice,
        content: qrContent
      }
    })
  } catch (err) {
    await t.rollback()
    console.error('❌ bookAppointmentWithSepay error:', err)
    console.error('Error stack:', err.stack)
    res.status(500).json({ 
      message: err.message || 'Server error',
      error: process.env.NODE_ENV === 'development' ? err.stack : undefined
    })
  }
}

// Quick book with BHYT: reserve first available seat, mark confirmed
// Yêu cầu: bệnh nhân đã đăng nhập và đã cập nhật hồ sơ (full_name + phone)
exports.quickBookWithInsurance = async (req, res) => {
  const { sequelize } = require('../config/database')
  const { Transaction } = require('sequelize')
  const t = await sequelize.transaction({
    isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ
  })
  try {
    const { slot_id, patient_name, patient_phone, patient_note } = req.body
    if (!slot_id) {
      await t.rollback(); return res.status(400).json({ message: 'slot_id is required' })
    }
    // Lock slot first to prevent concurrent bookings on the same slot
    const slot = await AppointmentSlot.findByPk(slot_id, { 
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (!slot) { await t.rollback(); return res.status(404).json({ message: 'Slot not found' }) }
    if (slot.status === 'closed' || slot.status === 'blocked') {
      await t.rollback(); return res.status(409).json({ message: 'Slot is not available' })
    }
    
    // Ensure seats exist - lock seats to prevent concurrent access
    let seats = await SlotSeat.findAll({ 
      where: { slot_id }, 
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (!seats.length) {
      for (let i=1;i<=slot.capacity;i++) {
        await SlotSeat.create({ slot_id, seat_no: i }, { transaction: t })
      }
      // Reload seats after creation
      seats = await SlotSeat.findAll({ 
        where: { slot_id }, 
        transaction: t,
        lock: t.LOCK.UPDATE
      })
    }
    
    // Lock ALL appointments for this slot to prevent race conditions
    // Check all appointments (including cancelled) because seat_id has unique constraint
    const allAppointmentsWithSeats = await Appointment.findAll({ 
      where: { slot_id }, 
      attributes: ['id', 'seat_id'],
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    const takenSeatIds = new Set(allAppointmentsWithSeats.map(a => a.seat_id).filter(id => id != null))
    
    // Find first free seat
    const freeSeat = seats.find(s => !takenSeatIds.has(s.id))
    if (!freeSeat) { await t.rollback(); return res.status(409).json({ message: 'No seat available' }) }
    
    // Final verification: check if this specific seat_id is already taken (globally, not just in this slot)
    // This is critical because seat_id has unique constraint across all slots
    const globalSeatCheck = await Appointment.findOne({ 
      where: { 
        seat_id: freeSeat.id
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (globalSeatCheck) {
      await t.rollback()
      return res.status(409).json({ message: 'Ghế đã được sử dụng, vui lòng thử lại' })
    }

    // Chỉ cho phép bệnh nhân đã đăng nhập và có hồ sơ đầy đủ đặt lịch
    if (!req.user || req.user.role !== 'PATIENT') {
      await t.rollback();
      return res.status(403).json({ message: 'Chỉ tài khoản bệnh nhân đã đăng nhập mới được đặt lịch' })
    }

    const userProfile = await Profile.findOne({ where: { user_id: req.user.id }, transaction: t })
    if (!userProfile || !userProfile.full_name || !userProfile.phone) {
      await t.rollback();
      return res.status(400).json({ message: 'Vui lòng cập nhật hồ sơ (họ tên, số điện thoại) trước khi đặt lịch' })
    }

    // Tìm hoặc tạo Patient record từ profile hiện tại
    let patient = await Patient.findOne({ where: { profile_id: userProfile.id }, transaction: t })
    if (!patient) {
      patient = await Patient.create({ profile_id: userProfile.id }, { transaction: t })
    }
    const patientId = patient.id

    // Khi đặt lịch với BHYT, status luôn là 'confirmed' (không cần chờ thanh toán)
    const appt = await Appointment.create({ 
      slot_id, 
      seat_id: freeSeat.id, 
      patient_id: patientId, 
      status: 'confirmed', // BHYT luôn confirmed ngay lập tức
      reason: patient_note || 'BHYT' 
    }, { transaction: t })
    // if slot is now full, optionally mark closed
    const takenNow = await Appointment.count({ where: { slot_id, status: { [Op.in]: ACTIVE_APPOINTMENT_STATUSES } }, transaction: t })
    if (takenNow >= slot.capacity) {
      await slot.update({ status: 'closed' }, { transaction: t })
    }
    await t.commit()
    
    // Tạo thông báo cho bác sĩ và bệnh nhân
    try {
      await notificationController.notifyDoctorNewAppointment(appt.id)
      await notificationController.notifyPatientAppointmentCreated(appt.id)
    } catch (notifError) {
      console.error('❌ Error creating notifications:', notifError)
      // Không fail request nếu notification lỗi
    }
    
    // reload with details (bao gồm ghế để tính STT)
    try {
      const full = await Appointment.findByPk(appt.id, {
        include: [
          { 
            model: AppointmentSlot, 
            include: [ 
              { model: Room },
              { 
                model: Doctor, 
                include: [{ 
                  model: Profile, 
                  attributes: ['id', 'full_name', 'phone', 'gender', 'dob', 'avatar_url'] 
                }] 
              }
            ] 
          },
          { model: Patient, include: [ { model: Profile } ] },
          { model: SlotSeat }
        ]
      })
      res.status(201).json({ message: 'Đặt lịch thành công (BHYT)', appointment: full })
    } catch (reloadError) {
      console.error('❌ Error reloading appointment:', reloadError)
      // Nếu reload lỗi, vẫn trả về appointment cơ bản
      res.status(201).json({ message: 'Đặt lịch thành công (BHYT)', appointment: appt })
    }
  } catch (err) {
    await t.rollback()
    console.error('❌ quickBookWithInsurance error:', err)
    console.error('Error stack:', err.stack)
    res.status(500).json({ 
      message: err.message || 'Server error',
      error: process.env.NODE_ENV === 'development' ? err.stack : undefined
    })
  }
}

// Get appointment receipt details (kèm STT và giờ khám dự kiến)
exports.getAppointment = async (req, res) => {
  try {
    const { id } = req.params
    const row = await Appointment.findByPk(id, { 
      include: [ 
        { 
          model: AppointmentSlot, 
          include: [ 
            { model: Room },
            { 
              model: Doctor, 
              include: [{ 
                model: Profile, 
                attributes: ['id', 'full_name', 'phone', 'gender', 'dob', 'avatar_url'] 
              }] 
            }
          ] 
        }, 
        { model: Patient, include: [ { model: Profile } ] },
        { model: SlotSeat }
      ] 
    })
    if (!row) return res.status(404).json({ message: 'Appointment not found' })

    // Kiểm tra quyền truy cập: PATIENT chỉ xem được appointment của mình
    if (req.user && req.user.role === 'PATIENT') {
      const userProfile = await Profile.findOne({ where: { user_id: req.user.id } })
      if (!userProfile) {
        return res.status(403).json({ message: 'Không có quyền truy cập' })
      }
      
      const patient = await Patient.findOne({ where: { profile_id: userProfile.id } })
      if (!patient || row.patient_id !== patient.id) {
        return res.status(403).json({ message: 'Bạn chỉ có thể xem phiếu đặt lịch của chính mình' })
      }
    }

    const json = row.toJSON()
    const slot = json.AppointmentSlot
    const seat = json.SlotSeat

    let orderNo = null
    let examTime = null

    if (slot && seat && typeof seat.seat_no === 'number') {
      orderNo = seat.seat_no
      const start = new Date(slot.start_at)
      const end = new Date(slot.end_at)
      const durationMs = end.getTime() - start.getTime()
      const cap = slot.capacity || 1
      const intervalMs = durationMs / cap
      const examDate = new Date(start.getTime() + intervalMs * (orderNo - 1))
      examTime = examDate.toISOString()
    }

    res.json({
      ...json,
      order_no: orderNo,
      exam_time: examTime
    })
  } catch (err) {
    console.error('❌ getAppointment error:', err)
    res.status(500).json({ message: err.message })
  }
}

// List all appointments with joined slot, patient, doctor
exports.listAppointments = async (req, res) => {
  try {
    // Nếu là ADMIN hoặc STAFF, trả về tất cả appointments
    // Nếu là PATIENT, chỉ trả về appointments của họ
    let whereClause = {}
    
    if (req.user && req.user.role === 'PATIENT') {
      // Tìm patient_id từ user_id
      const userProfile = await Profile.findOne({ where: { user_id: req.user.id } })
      if (!userProfile) {
        return res.json([])
      }
      
      const patient = await Patient.findOne({ where: { profile_id: userProfile.id } })
      if (!patient) {
        return res.json([])
      }
      
      whereClause.patient_id = patient.id
    } else if (req.user && (req.user.role === 'ADMIN' || req.user.role === 'STAFF')) {
      // Admin và Staff xem được tất cả
      whereClause = {}
    } else {
      // Không đăng nhập hoặc role khác, không trả về gì
      return res.json([])
    }
    
    const rows = await Appointment.findAll({
      where: whereClause,
      include: [
        { 
          model: AppointmentSlot, 
          include: [ 
            { model: Room },
            { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] }
          ] 
        },
        { model: Patient, include: [{ model: Profile, attributes: ['full_name'] }] }
      ],
      order: [['created_at','DESC']]
    })
    res.json(rows)
  } catch (err) {
    console.error('❌ listAppointments error:', err)
    res.status(500).json({ message: err.message })
  }
}

// Update appointment status (staff/admin)
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body
    const allowed = ['pending','confirmed','completed','cancelled']
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' })
    const appt = await Appointment.findByPk(id)
    if (!appt) return res.status(404).json({ message: 'Appointment not found' })
    await appt.update({ status })
    res.json({ id: appt.id, status: appt.status })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// Staff books appointment for walk-in patient (PHẦN 1 - Quy trình 2)
// Tìm bệnh nhân theo số điện thoại/CCCD, đặt lịch thay bệnh nhân
exports.staffBookForPatient = async (req, res) => {
  const { sequelize } = require('../config/database')
  const { Op, Transaction } = require('sequelize')
  const t = await sequelize.transaction({
    isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ
  })
  try {
    const { slot_id, patient_phone, patient_national_id, patient_name, reason } = req.body

    if (!slot_id) {
      await t.rollback()
      return res.status(400).json({ message: 'slot_id is required' })
    }

    if (!patient_phone && !patient_national_id) {
      await t.rollback()
      return res.status(400).json({ message: 'patient_phone hoặc patient_national_id (CCCD) là bắt buộc' })
    }

    // Tìm bệnh nhân theo số điện thoại hoặc CCCD
    let profile = null
    if (patient_phone) {
      profile = await Profile.findOne({ where: { phone: patient_phone }, transaction: t })
    }
    if (!profile && patient_national_id) {
      profile = await Profile.findOne({ where: { national_id: patient_national_id }, transaction: t })
    }

    let patientId = null

    if (profile) {
      // Tìm hoặc tạo Patient record từ Profile có sẵn
      let patient = await Patient.findOne({ where: { profile_id: profile.id }, transaction: t })
      if (!patient) {
        patient = await Patient.create({ profile_id: profile.id }, { transaction: t })
      }
      patientId = patient.id
    } else {
      // Tạo mới Profile và Patient nếu chưa có
      const newProfile = await Profile.create({
        full_name: patient_name || 'Bệnh nhân',
        phone: patient_phone || null,
        national_id: patient_national_id || null
      }, { transaction: t })
      const newPatient = await Patient.create({ profile_id: newProfile.id }, { transaction: t })
      patientId = newPatient.id
    }

    // Lock slot first to prevent concurrent bookings on the same slot
    const slot = await AppointmentSlot.findByPk(slot_id, { 
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (!slot) {
      await t.rollback()
      return res.status(404).json({ message: 'Slot not found' })
    }
    if (slot.status === 'closed' || slot.status === 'blocked') {
      await t.rollback()
      return res.status(409).json({ message: 'Slot is not available' })
    }

    // Đảm bảo seats tồn tại - lock seats to prevent concurrent access
    let seats = await SlotSeat.findAll({ 
      where: { slot_id }, 
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (!seats.length) {
      for (let i = 1; i <= slot.capacity; i++) {
        await SlotSeat.create({ slot_id, seat_no: i }, { transaction: t })
      }
      // Reload seats after creation
      seats = await SlotSeat.findAll({ 
        where: { slot_id }, 
        transaction: t,
        lock: t.LOCK.UPDATE
      })
    }

    // Lock ALL appointments for this slot to prevent race conditions
    // Check all appointments (including cancelled) because seat_id has unique constraint
    const allAppointmentsWithSeats = await Appointment.findAll({ 
      where: { slot_id }, 
      attributes: ['id', 'seat_id'],
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    const takenSeatIds = new Set(allAppointmentsWithSeats.map(a => a.seat_id).filter(id => id != null))
    
    // Find first free seat
    const freeSeat = seats.find(s => !takenSeatIds.has(s.id))

    if (!freeSeat) {
      await t.rollback()
      return res.status(409).json({ message: 'No seat available' })
    }
    
    // Final verification: check if this specific seat_id is already taken (globally, not just in this slot)
    // This is critical because seat_id has unique constraint across all slots
    const globalSeatCheck = await Appointment.findOne({ 
      where: { 
        seat_id: freeSeat.id
      },
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (globalSeatCheck) {
      await t.rollback()
      return res.status(409).json({ message: 'Ghế đã được sử dụng, vui lòng thử lại' })
    }

    // Tạo appointment với status confirmed (nhân viên đặt là confirmed luôn)
    const appointment = await Appointment.create({
      slot_id,
      seat_id: freeSeat.id,
      patient_id: patientId,
      status: 'confirmed',
      reason: reason || 'Đặt tại quầy'
    }, { transaction: t })

    // Đóng slot nếu đã full
    const takenNow = await Appointment.count({ where: { slot_id }, transaction: t })
    if (takenNow >= slot.capacity) {
      await slot.update({ status: 'closed' }, { transaction: t })
    }

    await t.commit()

    // Reload với thông tin đầy đủ
    const fullAppointment = await Appointment.findByPk(appointment.id, {
      include: [
        { model: AppointmentSlot, include: [{ model: Room }, { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] }] },
        { model: Patient, include: [{ model: Profile }] }
      ]
    })

    res.status(201).json({
      message: 'Đặt lịch thành công',
      appointment: fullAppointment
    })
  } catch (err) {
    await t.rollback()
    console.error('❌ staffBookForPatient error:', err)
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ message: 'Ghế đã được đặt, vui lòng chọn khung giờ khác' })
    }
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// Tìm bệnh nhân theo số điện thoại hoặc CCCD (helper cho nhân viên)
exports.findPatientByPhoneOrNationalId = async (req, res) => {
  try {
    const { phone, national_id } = req.query

    if (!phone && !national_id) {
      return res.status(400).json({ message: 'phone hoặc national_id là bắt buộc' })
    }

    let profile = null
    if (phone) {
      profile = await Profile.findOne({ where: { phone } })
    }
    if (!profile && national_id) {
      profile = await Profile.findOne({ where: { national_id } })
    }

    if (!profile) {
      return res.status(404).json({ message: 'Không tìm thấy bệnh nhân' })
    }

    const patient = await Patient.findOne({
      where: { profile_id: profile.id },
      include: [{ model: Profile }]
    })

    if (!patient) {
      return res.json({
        found: false,
        profile: {
          id: profile.id,
          full_name: profile.full_name,
          phone: profile.phone,
          national_id: profile.national_id,
          dob: profile.dob,
          gender: profile.gender
        },
        patient: null
      })
    }

    res.json({
      found: true,
      profile: {
        id: profile.id,
        full_name: profile.full_name,
        phone: profile.phone,
        national_id: profile.national_id,
        dob: profile.dob,
        gender: profile.gender
      },
      patient: {
        id: patient.id,
        insurance_no: patient.insurance_no,
        blood_type: patient.blood_type
      }
    })
  } catch (err) {
    console.error('❌ findPatientByPhoneOrNationalId error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// Book package (lab or health)
exports.bookPackage = async (req, res) => {
  const { sequelize } = require('../config/database')
  const t = await sequelize.transaction()
  try {
    const { package_type, package_id, appointment_date, notes } = req.body

    if (!package_type || !['lab', 'health'].includes(package_type)) {
      await t.rollback()
      return res.status(400).json({ message: 'package_type phải là "lab" hoặc "health"' })
    }

    if (!package_id) {
      await t.rollback()
      return res.status(400).json({ message: 'package_id là bắt buộc' })
    }

    if (!appointment_date) {
      await t.rollback()
      return res.status(400).json({ message: 'appointment_date là bắt buộc' })
    }

    // Kiểm tra package tồn tại
    let packageModel = package_type === 'lab' ? LabPackage : HealthPackage
    const pkg = await packageModel.findByPk(package_id, { transaction: t })
    if (!pkg) {
      await t.rollback()
      return res.status(404).json({ message: 'Gói không tồn tại' })
    }

    if (!pkg.is_active) {
      await t.rollback()
      return res.status(400).json({ message: 'Gói này hiện không khả dụng' })
    }

    // Kiểm tra user đã đăng nhập
    if (!req.user || req.user.role !== 'PATIENT') {
      await t.rollback()
      return res.status(403).json({ message: 'Chỉ tài khoản bệnh nhân đã đăng nhập mới được đặt lịch' })
    }

    // Lấy profile của user
    const userProfile = await Profile.findOne({ where: { user_id: req.user.id }, transaction: t })
    if (!userProfile || !userProfile.full_name || !userProfile.phone) {
      await t.rollback()
      return res.status(400).json({ message: 'Vui lòng cập nhật hồ sơ (họ tên, số điện thoại) trước khi đặt lịch' })
    }

    // Tìm hoặc tạo Patient record
    let patient = await Patient.findOne({ where: { profile_id: userProfile.id }, transaction: t })
    if (!patient) {
      patient = await Patient.create({ profile_id: userProfile.id }, { transaction: t })
    }

    // Tạo package booking
    const booking = await PackageBooking.create({
      patient_id: patient.id,
      package_type,
      package_id,
      appointment_date,
      status: 'pending',
      notes: notes || `Đặt lịch ${package_type === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'}: ${pkg.name}`
    }, { transaction: t })

    await t.commit()

    // Load với thông tin đầy đủ
    const fullBooking = await PackageBooking.findByPk(booking.id, {
      include: [
        { model: Patient, include: [{ model: Profile }] }
      ]
    })

    // Tạo thông báo cho bệnh nhân
    try {
      await notificationController.notifyPatientPackageBookingCreated(booking.id)
    } catch (notifError) {
      console.error('❌ Error creating notifications:', notifError)
      // Không fail request nếu notification lỗi
    }

    res.status(201).json({ 
      message: 'Đặt lịch thành công', 
      id: fullBooking.id,
      booking: fullBooking 
    })
  } catch (err) {
    await t.rollback()
    console.error('❌ bookPackage error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// Book package with Sepay payment
exports.bookPackageWithSepay = async (req, res) => {
  const { sequelize } = require('../config/database')
  const { generateInvoiceCode } = require('./billingController')
  const { generateQRCode } = require('../utils/sepay')
  const { Invoice, InvoiceItem } = require('../models')
  const t = await sequelize.transaction()
  try {
    console.log('📦 bookPackageWithSepay called:', {
      user: req.user,
      body: req.body,
      headers: req.headers.authorization ? 'Token present' : 'No token'
    })

    const { package_type, package_id, appointment_date, appointment_time, notes } = req.body

    if (!package_type || !['lab', 'health'].includes(package_type)) {
      await t.rollback()
      return res.status(400).json({ message: 'package_type phải là "lab" hoặc "health"' })
    }

    if (!package_id || !appointment_date) {
      await t.rollback()
      return res.status(400).json({ message: 'package_id và appointment_date là bắt buộc' })
    }

    // Kiểm tra user đã đăng nhập
    if (!req.user) {
      await t.rollback()
      console.error('❌ No user in request')
      return res.status(403).json({ message: 'Chưa đăng nhập' })
    }
    if (req.user.role !== 'PATIENT') {
      await t.rollback()
      console.error('❌ User role is not PATIENT:', req.user.role)
      return res.status(403).json({ message: 'Chỉ tài khoản bệnh nhân đã đăng nhập mới được đặt lịch' })
    }

    // Lấy profile của user
    const userProfile = await Profile.findOne({ where: { user_id: req.user.id }, transaction: t })
    if (!userProfile || !userProfile.full_name || !userProfile.phone) {
      await t.rollback()
      return res.status(400).json({ message: 'Vui lòng cập nhật hồ sơ (họ tên, số điện thoại) trước khi đặt lịch' })
    }

    // Tìm hoặc tạo Patient record
    let patient = await Patient.findOne({ where: { profile_id: userProfile.id }, transaction: t })
    if (!patient) {
      patient = await Patient.create({ profile_id: userProfile.id }, { transaction: t })
    }

    // Kiểm tra package tồn tại
    let packageModel = package_type === 'lab' ? LabPackage : HealthPackage
    const pkg = await packageModel.findByPk(package_id, { transaction: t })
    if (!pkg) {
      await t.rollback()
      return res.status(404).json({ message: 'Gói không tồn tại' })
    }

    if (!pkg.is_active) {
      await t.rollback()
      return res.status(400).json({ message: 'Gói này hiện không khả dụng' })
    }

    // Tạo package booking
    const booking = await PackageBooking.create({
      patient_id: patient.id,
      package_type,
      package_id,
      appointment_date,
      status: 'pending',
      notes: notes || `Đặt lịch ${package_type === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'}: ${pkg.name}`
    }, { transaction: t })

    // Tạo invoice cho package booking
    const invoiceCode = await generateInvoiceCode()
    const packagePrice = Number(pkg.price || pkg.price_vnd || 0)
    
    const invoice = await Invoice.create({
      code: invoiceCode,
      patient_id: patient.id,
      subtotal: packagePrice,
      tax_amount: 0,
      total_amount: packagePrice,
      status: 'unpaid',
      qr_generated: false
    }, { transaction: t })

    // Tạo invoice item
    // InvoiceItem.item_type ENUM chỉ có 'lab', không có 'health'
    // Nên luôn dùng 'lab' cho package bookings
    await InvoiceItem.create({
      invoice_id: invoice.id,
      item_type: 'lab', // Luôn dùng 'lab' vì ENUM không có 'health'
      ref_id: booking.id,
      description: `Gói ${package_type === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'}: ${pkg.name}`,
      quantity: 1,
      unit_price: packagePrice,
      amount: packagePrice
    }, { transaction: t })

    // Tạo QR code Sepay
    const qrContent = invoiceCode // Dùng mã hóa đơn làm nội dung chuyển khoản
    const qrData = await generateQRCode({
      amount: packagePrice,
      content: qrContent,
      invoiceCode: invoiceCode
    })

    // Cập nhật invoice với QR data
    await invoice.update({
      qr_generated: true,
      qr_data: qrData,
      payment_method: 'sepay'
    }, { transaction: t })

    await t.commit()

    // Tạo thông báo cho bệnh nhân
    try {
      await notificationController.notifyPatientPackageBookingCreated(booking.id)
    } catch (notifError) {
      console.error('❌ Error creating notifications:', notifError)
    }

    res.status(201).json({
      message: 'Đặt lịch thành công, vui lòng thanh toán',
      booking: {
        id: booking.id,
        package_type,
        package_id,
        appointment_date,
        appointment_time,
        status: 'pending'
      },
      invoice: {
        id: invoice.id,
        code: invoiceCode,
        total_amount: packagePrice
      },
      payment: {
        qr_code: qrData.qr_code,
        qr_data_url: qrData.qr_data_url,
        account_number: qrData.account_number,
        account_name: qrData.account_name,
        amount: packagePrice,
        content: qrContent
      }
    })
  } catch (err) {
    await t.rollback()
      console.error('❌ bookPackageWithSepay error:', err)
      res.status(500).json({ message: err.message || 'Server error' })
    }
  }

// Get package booking by ID
exports.getPackageBooking = async (req, res) => {
  try {
    const { id } = req.params
    
    if (!req.user || req.user.role !== 'PATIENT') {
      return res.status(403).json({ message: 'Chỉ tài khoản bệnh nhân mới được xem' })
    }

    const booking = await PackageBooking.findByPk(id, {
      include: [
        { model: Patient, include: [{ model: Profile }] }
      ]
    })

    if (!booking) {
      return res.status(404).json({ message: 'Không tìm thấy đặt lịch' })
    }

    // Kiểm tra booking thuộc về user hiện tại
    const userProfile = await Profile.findOne({ where: { user_id: req.user.id } })
    if (!userProfile || booking.Patient.profile_id !== userProfile.id) {
      return res.status(403).json({ message: 'Bạn không có quyền xem đặt lịch này' })
    }

    res.json({ booking })
  } catch (err) {
    console.error('❌ getPackageBooking error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// List package bookings for current user
exports.listPackageBookings = async (req, res) => {
  try {
    console.log('📦 listPackageBookings called, user:', req.user?.id, 'role:', req.user?.role)
    
    if (!req.user || req.user.role !== 'PATIENT') {
      console.log('⚠️ Not a patient user, returning empty array')
      return res.json([])
    }

    // Tìm patient_id từ user_id
    const userProfile = await Profile.findOne({ where: { user_id: req.user.id } })
    if (!userProfile) {
      console.log('⚠️ No user profile found')
      return res.json([])
    }
    
    const patient = await Patient.findOne({ where: { profile_id: userProfile.id } })
    if (!patient) {
      console.log('⚠️ No patient record found')
      return res.json([])
    }

    console.log('🔍 Finding package bookings for patient_id:', patient.id)
    const rows = await PackageBooking.findAll({
      where: { patient_id: patient.id },
      include: [
        { model: Patient, include: [{ model: Profile, attributes: ['full_name', 'phone'] }] }
      ],
      order: [['appointment_date', 'DESC'], ['created_at', 'DESC']]
    })

    console.log('✅ Found', rows.length, 'package bookings')

    // Load package info (LabPackage hoặc HealthPackage)
    const enrichedRows = await Promise.all(rows.map(async (booking) => {
      try {
        const bookingData = booking.get ? booking.get({ plain: true }) : booking
        let packageInfo = null
        
        if (booking.package_type === 'lab') {
          packageInfo = await LabPackage.findByPk(booking.package_id)
        } else if (booking.package_type === 'health') {
          packageInfo = await HealthPackage.findByPk(booking.package_id)
        }
        
        return {
          ...bookingData,
          package_info: packageInfo ? (packageInfo.get ? packageInfo.get({ plain: true }) : packageInfo) : null
        }
      } catch (itemErr) {
        console.error('❌ Error processing booking item:', booking.id, itemErr)
        // Return booking data without package info if error
        const bookingData = booking.get ? booking.get({ plain: true }) : booking
        return {
          ...bookingData,
          package_info: null
        }
      }
    }))

    console.log('✅ Returning', enrichedRows.length, 'enriched bookings')
    res.json(enrichedRows)
  } catch (err) {
    console.error('❌ listPackageBookings error:', err)
    console.error('Error stack:', err.stack)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// List all package bookings for staff/admin
exports.listAllPackageBookings = async (req, res) => {
  try {
    const { status, package_type, date_from, date_to } = req.query
    
    const whereClause = {}
    if (status) {
      whereClause.status = status
    }
    if (package_type) {
      whereClause.package_type = package_type
    }
    if (date_from || date_to) {
      whereClause.appointment_date = {}
      if (date_from) {
        whereClause.appointment_date[Op.gte] = date_from
      }
      if (date_to) {
        whereClause.appointment_date[Op.lte] = date_to
      }
    }

    const rows = await PackageBooking.findAll({
      where: whereClause,
      include: [
        { 
          model: Patient, 
          include: [{ 
            model: Profile, 
            attributes: ['full_name', 'phone', 'national_id', 'email'] 
          }] 
        }
      ],
      order: [['appointment_date', 'DESC'], ['created_at', 'DESC']]
    })

    // Load package info (LabPackage hoặc HealthPackage)
    const enrichedRows = await Promise.all(rows.map(async (booking) => {
      try {
        const bookingData = booking.get ? booking.get({ plain: true }) : booking
        let packageInfo = null
        
        if (booking.package_type === 'lab') {
          packageInfo = await LabPackage.findByPk(booking.package_id)
        } else if (booking.package_type === 'health') {
          packageInfo = await HealthPackage.findByPk(booking.package_id)
        }
        
        return {
          ...bookingData,
          package_info: packageInfo ? (packageInfo.get ? packageInfo.get({ plain: true }) : packageInfo) : null
        }
      } catch (itemErr) {
        console.error('❌ Error processing booking item:', booking.id, itemErr)
        const bookingData = booking.get ? booking.get({ plain: true }) : booking
        return {
          ...bookingData,
          package_info: null
        }
      }
    }))

    res.json(enrichedRows)
  } catch (err) {
    console.error('❌ listAllPackageBookings error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}

// Update package booking status (staff/admin only)
exports.updatePackageBookingStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Status không hợp lệ' })
    }

    const booking = await PackageBooking.findByPk(id, {
      include: [
        { model: Patient, include: [{ model: Profile }] }
      ]
    })

    if (!booking) {
      return res.status(404).json({ message: 'Không tìm thấy booking' })
    }

    await booking.update({ status })

    // Reload với thông tin đầy đủ
    const updated = await PackageBooking.findByPk(id, {
      include: [
        { model: Patient, include: [{ model: Profile }] }
      ]
    })

    res.json({ message: 'Cập nhật trạng thái thành công', booking: updated })
  } catch (err) {
    console.error('❌ updatePackageBookingStatus error:', err)
    res.status(500).json({ message: err.message || 'Server error' })
  }
}


// Hủy lịch khám (bệnh nhân hoặc nhân viên), rule: phải trước 24h so với giờ bắt đầu
exports.cancelAppointment = async (req, res) => {
  const { sequelize } = require('../config/database')
  const t = await sequelize.transaction()
  try {
    const { id } = req.params
    const { reason, refund_bank_name, refund_account_name, refund_account_number } = req.body || {}

    // Khóa bản ghi appointment (không join) để tránh lỗi FOR UPDATE on outer join
    const appt = await Appointment.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    })
    if (!appt) {
      await t.rollback()
      return res.status(404).json({ message: 'Không tìm thấy phiếu khám' })
    }

    // Quyền: bệnh nhân sở hữu hoặc staff/admin
    const role = req.user?.role
    if (role === 'PATIENT') {
      const userProfile = await Profile.findOne({ where: { user_id: req.user.id }, transaction: t })
      const patient = userProfile ? await Patient.findOne({ where: { profile_id: userProfile.id }, transaction: t }) : null
      if (!patient || patient.id !== appt.patient_id) {
        await t.rollback()
        return res.status(403).json({ message: 'Bạn chỉ được hủy phiếu của chính mình' })
      }
    } else if (!(role === 'ADMIN' || role === 'STAFF')) {
      await t.rollback()
      return res.status(403).json({ message: 'Không có quyền hủy phiếu' })
    }

    // Chặn các trạng thái không được hủy
    if (['checked_in', 'completed', 'cancelled'].includes(appt.status)) {
      await t.rollback()
      return res.status(400).json({ message: 'Phiếu không thể hủy ở trạng thái hiện tại' })
    }

    // Nếu đã gửi yêu cầu hủy trước đó
    if (appt.refund_status === 'pending') {
      await t.rollback()
      return res.status(409).json({ message: 'Phiếu đã gửi yêu cầu hủy, đang chờ xử lý' })
    }

    const slot = await AppointmentSlot.findByPk(appt.slot_id, { transaction: t })
    if (!slot) {
      await t.rollback()
      return res.status(404).json({ message: 'Không tìm thấy slot của phiếu' })
    }

    // Yêu cầu thông tin ngân hàng khi hủy
    if (!refund_bank_name || !refund_account_name || !refund_account_number) {
      await t.rollback()
      return res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ thông tin ngân hàng để hoàn tiền' })
    }
    // Kiểm tra tên tài khoản khớp tên bệnh nhân
    const patientProfile = await Patient.findByPk(appt.patient_id, {
      include: [{ model: Profile }],
      transaction: t
    })
    const patientName = patientProfile?.Profile?.full_name?.trim()?.toLowerCase() || ''
    const accountName = refund_account_name?.trim()?.toLowerCase() || ''
    if (patientName && accountName && patientName !== accountName) {
      await t.rollback()
      return res.status(400).json({ message: 'Tên chủ tài khoản phải trùng với tên bệnh nhân' })
    }

    const now = new Date()
    const deadline = getCancelDeadline(slot.start_at)
    if (now > deadline) {
      await t.rollback()
      return res.status(400).json({ message: 'Không thể hủy. Vui lòng liên hệ quầy tiếp nhận.' })
    }

    // Đánh dấu yêu cầu hủy: không giải phóng slot, không đổi status ngay
    await appt.update({
      cancel_reason: reason || 'Người dùng yêu cầu hủy',
      refund_bank_name,
      refund_account_name,
      refund_account_number,
      refund_status: 'pending'
    }, { transaction: t })

    await t.commit()

    // Thông báo đơn giản (log); có thể tích hợp notificationController nếu cần
    try {
      await notificationController.notifyDoctorAppointmentCancelled?.(appt.id)
    } catch (notifErr) {
      console.error('❌ notify cancel error:', notifErr)
    }

    return res.json({
      message: 'Đã gửi yêu cầu hủy, đang chờ nhân viên xử lý',
      appointment: {
        id: appt.id,
        refund_status: 'pending',
        cancel_reason: reason || 'Người dùng yêu cầu hủy'
      }
    })
  } catch (err) {
    await t.rollback()
    console.error('❌ cancelAppointment error:', err)
    return res.status(500).json({ message: err.message || 'Server error' })
  }
}

// Nhân viên xác nhận đã hoàn tiền thủ công cho phiếu đã hủy
exports.confirmManualRefund = async (req, res) => {
  try {
    const { id } = req.params
    const { note } = req.body || {}

    if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'STAFF')) {
      return res.status(403).json({ message: 'Chỉ nhân viên hoặc admin được xác nhận hoàn tiền' })
    }

    const appt = await Appointment.findByPk(id)
    if (!appt) {
      return res.status(404).json({ message: 'Không tìm thấy phiếu khám' })
    }
    if (appt.refund_status !== 'pending') {
      return res.status(400).json({ message: 'Phiếu này chưa gửi yêu cầu hủy hoặc đã xử lý' })
    }

    await appt.update({
      status: 'cancelled',
      cancelled_at: new Date(),
      refund_status: 'refunded',
      refund_note: note || 'Nhân viên xác nhận đã hoàn tiền',
      refunded_at: new Date(),
      refunded_by: req.user?.email || req.user?.id?.toString() || 'staff'
    })

    // Giải phóng slot nếu cần (sau khi hủy thành công)
    const slot = await AppointmentSlot.findByPk(appt.slot_id)
    if (slot) {
      const activeCount = await Appointment.count({
        where: { slot_id: appt.slot_id, status: { [Op.in]: ACTIVE_APPOINTMENT_STATUSES } }
      })
      if (activeCount < (slot.capacity || 1) && slot.status === 'closed') {
        await slot.update({ status: 'open' })
      }
    }

    // Có thể gửi thông báo cho bệnh nhân tại đây
    try {
      await notificationController.notifyPatientRefundCompleted?.(appt.id)
    } catch (notifErr) {
      console.error('❌ notify refund completed error:', notifErr)
    }

    return res.json({
      message: 'Đã xác nhận hoàn tiền',
      appointment: {
        id: appt.id,
        refund_status: 'refunded',
        refund_note: note || 'Nhân viên xác nhận đã hoàn tiền'
      }
    })
  } catch (err) {
    console.error('❌ confirmManualRefund error:', err)
    return res.status(500).json({ message: err.message || 'Server error' })
  }
}

// Nhân viên từ chối yêu cầu hủy, giữ lịch
exports.rejectCancelRequest = async (req, res) => {
  try {
    const { id } = req.params
    const { note } = req.body || {}

    if (!req.user || (req.user.role !== 'ADMIN' && req.user.role !== 'STAFF')) {
      return res.status(403).json({ message: 'Chỉ nhân viên hoặc admin được từ chối hủy' })
    }

    const appt = await Appointment.findByPk(id)
    if (!appt) {
      return res.status(404).json({ message: 'Không tìm thấy phiếu khám' })
    }

    if (appt.refund_status !== 'pending') {
      return res.status(400).json({ message: 'Phiếu này không ở trạng thái chờ hủy' })
    }

    await appt.update({
      refund_status: 'not_required',
      refund_note: note || 'Nhân viên từ chối hủy',
      cancel_reason: null // reset yêu cầu hủy
    })

    // Có thể gửi thông báo cho bệnh nhân: yêu cầu hủy bị từ chối
    try {
      await notificationController.notifyPatientCancelRejected?.(appt.id)
    } catch (notifErr) {
      console.error('❌ notify cancel rejected error:', notifErr)
    }

    return res.json({
      message: 'Đã từ chối yêu cầu hủy, giữ lịch',
      appointment: {
        id: appt.id,
        status: appt.status,
        refund_status: 'not_required',
        refund_note: note || 'Nhân viên từ chối hủy'
      }
    })
  } catch (err) {
    console.error('❌ rejectCancelRequest error:', err)
    return res.status(500).json({ message: err.message || 'Server error' })
  }
}


