const { Notification, User, Appointment, AppointmentSlot, Doctor, Patient, Profile, PackageBooking, Room } = require('../models')
const { Op } = require('sequelize')

// Tạo thông báo
exports.createNotification = async (userId, type, title, content, relatedId = null, relatedType = null, scheduledAt = null) => {
  try {
    const notification = await Notification.create({
      user_id: userId,
      type,
      title,
      content,
      related_id: relatedId,
      related_type: relatedType,
      scheduled_at: scheduledAt,
      status: scheduledAt ? 'pending' : 'sent',
      sent_at: scheduledAt ? null : new Date()
    })
    return notification
  } catch (error) {
    console.error('❌ createNotification error:', error)
    throw error
  }
}

// Lấy danh sách thông báo của user
exports.getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.id
    const { limit = 50, offset = 0, unread_only = false } = req.query

    const whereClause = { user_id: userId }
    if (unread_only === 'true') {
      whereClause.is_read = false
    }

    const notifications = await Notification.findAndCountAll({
      where: whereClause,
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
      include: [
        {
          model: User,
          attributes: ['id', 'email'],
          required: false
        }
      ]
    })

    res.json({
      notifications: notifications.rows,
      total: notifications.count,
      unread_count: await Notification.count({ where: { user_id: userId, is_read: false } })
    })
  } catch (error) {
    console.error('❌ getUserNotifications error:', error)
    res.status(500).json({ message: error.message || 'Server error' })
  }
}

// Đánh dấu thông báo đã đọc
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const notification = await Notification.findOne({
      where: { id, user_id: userId }
    })

    if (!notification) {
      return res.status(404).json({ message: 'Thông báo không tồn tại' })
    }

    await notification.update({ is_read: true })
    res.json({ message: 'Đã đánh dấu đã đọc', notification })
  } catch (error) {
    console.error('❌ markAsRead error:', error)
    res.status(500).json({ message: error.message || 'Server error' })
  }
}

// Đánh dấu tất cả thông báo đã đọc
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id

    await Notification.update(
      { is_read: true },
      { where: { user_id: userId, is_read: false } }
    )

    res.json({ message: 'Đã đánh dấu tất cả thông báo đã đọc' })
  } catch (error) {
    console.error('❌ markAllAsRead error:', error)
    res.status(500).json({ message: error.message || 'Server error' })
  }
}

// Xóa thông báo
exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const notification = await Notification.findOne({
      where: { id, user_id: userId }
    })

    if (!notification) {
      return res.status(404).json({ message: 'Thông báo không tồn tại' })
    }

    await notification.destroy()
    res.json({ message: 'Đã xóa thông báo' })
  } catch (error) {
    console.error('❌ deleteNotification error:', error)
    res.status(500).json({ message: error.message || 'Server error' })
  }
}

// Gửi thông báo nhắc nhở (scheduled job sẽ gọi)
exports.sendReminderNotifications = async () => {
  try {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const reminderTime = new Date(today)
    reminderTime.setHours(6, 0, 0, 0) // 6:00 AM

    // Tìm các thông báo nhắc nhở cần gửi (scheduled_at = 6:00 hôm nay và status = pending)
    const notifications = await Notification.findAll({
      where: {
        type: { [Op.in]: ['appointment_reminder', 'package_booking_reminder'] },
        scheduled_at: {
          [Op.gte]: reminderTime,
          [Op.lt]: new Date(reminderTime.getTime() + 60 * 60 * 1000) // Trong vòng 1 giờ từ 6:00
        },
        status: 'pending'
      }
    })

    for (const notification of notifications) {
      await notification.update({
        status: 'sent',
        sent_at: new Date()
      })
      console.log(`✅ Đã gửi thông báo nhắc nhở ID: ${notification.id}`)
    }

    return notifications.length
  } catch (error) {
    console.error('❌ sendReminderNotifications error:', error)
    throw error
  }
}

// Tạo thông báo cho bác sĩ khi có appointment mới
exports.notifyDoctorNewAppointment = async (appointmentId) => {
  try {
    const appointment = await Appointment.findByPk(appointmentId, {
      include: [
        {
          model: AppointmentSlot,
          include: [
              {
                model: Doctor,
                include: [
                  { model: Profile, include: [{ model: User, as: 'user' }] }
                ]
              },
            { model: Room }
          ]
        },
        {
          model: Patient,
          include: [{ model: Profile }]
        }
      ]
    })

    if (!appointment || !appointment.AppointmentSlot || !appointment.AppointmentSlot.Doctor) {
      return null
    }

    const doctor = appointment.AppointmentSlot.Doctor
    const doctorProfile = doctor?.Profile
    const doctorUser = doctorProfile?.user
    const patient = appointment.Patient
    const patientName = patient?.Profile?.full_name || 'Bệnh nhân'
    const slot = appointment.AppointmentSlot
    const appointmentDate = new Date(slot.start_at)
    const formattedDate = appointmentDate.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

    if (!doctorUser) {
      console.warn(`⚠️ Doctor ${doctor?.id} không có User account`)
      return null
    }

    // Tạo thông báo cho bác sĩ
    const notification = await this.createNotification(
      doctorUser.id,
      'appointment_created',
      'Có lịch hẹn mới',
      `Bệnh nhân ${patientName} đã đặt lịch khám vào ${formattedDate}`,
      appointmentId,
      'appointment'
    )

    // Tạo thông báo nhắc nhở vào 6:00 ngày đặt lịch
    const reminderDate = new Date(appointmentDate)
    reminderDate.setHours(6, 0, 0, 0)

    if (reminderDate > new Date()) {
      await this.createNotification(
        doctorUser.id,
        'appointment_reminder',
        'Nhắc nhở lịch hẹn',
        `Bạn có lịch hẹn với bệnh nhân ${patientName} vào ${formattedDate}`,
        appointmentId,
        'appointment',
        reminderDate
      )
    }

    return notification
  } catch (error) {
    console.error('❌ notifyDoctorNewAppointment error:', error)
    throw error
  }
}

// Tạo thông báo cho bệnh nhân khi đặt lịch thành công
exports.notifyPatientAppointmentCreated = async (appointmentId) => {
  try {
    const appointment = await Appointment.findByPk(appointmentId, {
      include: [
        {
          model: AppointmentSlot,
          include: [
            {
              model: Doctor,
              include: [{ model: Profile, as: 'Profile' }]
            },
            { model: Room }
          ]
        },
        {
          model: Patient,
          include: [{ model: Profile, include: [{ model: User, as: 'user' }] }]
        }
      ]
    })

    if (!appointment || !appointment.Patient || !appointment.Patient.Profile) {
      return null
    }

    const patientProfile = appointment.Patient.Profile
    const patientUser = patientProfile?.user
    const doctor = appointment.AppointmentSlot.Doctor
    const doctorName = doctor?.Profile?.full_name || 'Bác sĩ'
    const slot = appointment.AppointmentSlot
    const appointmentDate = new Date(slot.start_at)
    const formattedDate = appointmentDate.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

    if (!patientUser) {
      console.warn(`⚠️ Patient ${appointment.Patient.id} không có User account`)
      return null
    }

    // Tạo thông báo cho bệnh nhân
    const notification = await this.createNotification(
      patientUser.id,
      'appointment_created',
      'Đặt lịch thành công',
      `Bạn đã đặt lịch khám với ${doctorName} vào ${formattedDate}`,
      appointmentId,
      'appointment'
    )

    // Tạo thông báo nhắc nhở vào 6:00 ngày đặt lịch
    const reminderDate = new Date(appointmentDate)
    reminderDate.setHours(6, 0, 0, 0)

    if (reminderDate > new Date()) {
      await this.createNotification(
        patientUser.id,
        'appointment_reminder',
        'Nhắc nhở lịch hẹn',
        `Bạn có lịch hẹn với ${doctorName} vào ${formattedDate}. Vui lòng đến đúng giờ.`,
        appointmentId,
        'appointment',
        reminderDate
      )
    }

    return notification
  } catch (error) {
    console.error('❌ notifyPatientAppointmentCreated error:', error)
    throw error
  }
}

// Tạo thông báo cho bệnh nhân khi đặt package thành công
exports.notifyPatientPackageBookingCreated = async (bookingId) => {
  try {
    const booking = await PackageBooking.findByPk(bookingId, {
      include: [
        {
          model: Patient,
          include: [{ model: Profile, include: [{ model: User, as: 'user' }] }]
        }
      ]
    })

    if (!booking || !booking.Patient || !booking.Patient.Profile) {
      return null
    }

    const patientProfile = booking.Patient.Profile
    const patientUser = patientProfile?.user
    const appointmentDate = new Date(booking.appointment_date)
    const formattedDate = appointmentDate.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })

    if (!patientUser) {
      console.warn(`⚠️ Patient ${booking.Patient.id} không có User account`)
      return null
    }

    const packageType = booking.package_type === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'

    // Tạo thông báo cho bệnh nhân
    const notification = await this.createNotification(
      patientUser.id,
      'package_booking_created',
      'Đặt lịch thành công',
      `Bạn đã đặt lịch ${packageType} vào ${formattedDate}`,
      bookingId,
      'package_booking'
    )

    // Tạo thông báo nhắc nhở vào 6:00 ngày đặt lịch
    const reminderDate = new Date(appointmentDate)
    reminderDate.setHours(6, 0, 0, 0)

    if (reminderDate > new Date()) {
      await this.createNotification(
        patientUser.id,
        'package_booking_reminder',
        'Nhắc nhở lịch hẹn',
        `Bạn có lịch ${packageType} vào ${formattedDate}. Vui lòng đến đúng giờ.`,
        bookingId,
        'package_booking',
        reminderDate
      )
    }

    return notification
  } catch (error) {
    console.error('❌ notifyPatientPackageBookingCreated error:', error)
    throw error
  }
}

