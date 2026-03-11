const DoctorSchedule = require('../models/DoctorSchedule');
const AppointmentSlot = require('../models/AppointmentSlot');
const Doctor = require('../models/Doctor');
const Room = require('../models/Room');
const Profile = require('../models/Profile');
const ScheduleRequest = require('../models/ScheduleRequest');
const Department = require('../models/Department');
const Specialty = require('../models/Specialty');
const Appointment = require('../models/Appointment');

// Helper: Tính ngày thứ 2 của tuần sau
function getNextMonday() {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ...
  const nextMonday = new Date(today);

  // Tính số ngày cần thêm để đến thứ 2 tuần sau
  const daysToAdd = (1 + 7 - dayOfWeek) % 7 || 7;
  nextMonday.setDate(today.getDate() + daysToAdd);

  return nextMonday;
}

// Helper: Lấy tất cả các ngày trong tuần (Thứ 2 đến Chủ nhật)
function getWeekDates(startDate) {
  const dates = [];
  const date = new Date(startDate);

  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(date);
    currentDate.setDate(date.getDate() + i);
    dates.push(currentDate.toISOString().split('T')[0]); // Format: YYYY-MM-DD
  }

  return dates;
}

// Helper: Chia khung giờ thành các slot
function generateTimeSlots(startTime, endTime, slotMinutes) {
  const slots = [];
  const start = new Date(`2000-01-01 ${startTime}`);
  const end = new Date(`2000-01-01 ${endTime}`);

  let currentTime = new Date(start);

  while (currentTime < end) {
    const slotStart = new Date(currentTime);
    const slotEnd = new Date(currentTime.getTime() + slotMinutes * 60 * 1000);

    // Nếu slot vượt quá endTime thì dừng
    if (slotEnd > end) break;

    slots.push({
      start: slotStart.toTimeString().slice(0, 5), // HH:MM
      end: slotEnd.toTimeString().slice(0, 5)
    });

    currentTime = slotEnd;
  }

  return slots;
}

// Helper: range of this week (Mon-Sun) for quick filtering
function getThisWeekRange() {
  const now = new Date();
  const day = now.getDay(); // 0 Sun .. 6 Sat
  const monday = new Date(now);
  const diffToMonday = (day === 0 ? -6 : 1 - day); // move back to Monday
  monday.setDate(now.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const from = monday.toISOString().slice(0, 10);
  const to = sunday.toISOString().slice(0, 10);
  return { from, to };
}

// Helper: Tạo Schedule và các Slot cho một ngày (Standard)
async function createScheduleAndSlots(doctorId, roomId, date, startTime, endTime, slotMinutes, capacity, transaction) {
  // Tạo DoctorSchedule
  const schedule = await DoctorSchedule.create({
    doctor_id: doctorId,
    room_id: roomId,
    date: date,
    start_time: startTime,
    end_time: endTime,
    slot_minutes: slotMinutes,
    capacity: capacity
  }, { transaction });

  // Tạo AppointmentSlots
  const timeSlots = generateTimeSlots(startTime, endTime, slotMinutes);
  const slotsToCreate = timeSlots.map(slot => ({
    doctor_id: doctorId,
    schedule_id: schedule.id,
    room_id: roomId,
    start_at: new Date(`${date} ${slot.start}`),
    end_at: new Date(`${date} ${slot.end}`),
    capacity: capacity,
    status: 'open'
  }));

  const createdSlots = await AppointmentSlot.bulkCreate(slotsToCreate, { transaction });
  return { schedule, slotsCount: createdSlots.length };
}

// Đăng ký lịch làm việc tuần tiếp theo
exports.registerWeeklySchedule = async (req, res) => {
  const { sequelize } = require('../config/database');
  const t = await sequelize.transaction();

  try {
    // Kiểm tra role và lấy doctor_id
    if (req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Chỉ bác sĩ mới có thể đăng ký lịch làm việc' });
    }

    // Lấy doctor_id từ profile_id
    const profile = await Profile.findOne({ where: { user_id: req.user.id } }, { transaction: t });
    if (!profile) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ cá nhân' });
    }

    const doctor = await Doctor.findOne({ where: { profile_id: profile.id } }, { transaction: t });
    if (!doctor) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin bác sĩ' });
    }

    const doctorId = doctor.id;

    const {
      weekDates, // Mảng các ngày làm việc
      start_time, // VD: '08:00'
      end_time, // VD: '17:00'
      slot_minutes, // VD: 60
      capacity, // Số bệnh nhân mỗi slot
      room_id
    } = req.body;

    // Kiểm tra dữ liệu đầu vào
    if (!weekDates || !Array.isArray(weekDates) || weekDates.length < 1) {
      return res.status(400).json({
        message: 'Vui lòng chọn ít nhất 1 ngày làm việc trong tuần'
      });
    }

    if (!start_time || !end_time || !slot_minutes || !room_id) {
      return res.status(400).json({
        message: 'Vui lòng điền đầy đủ thông tin: start_time, end_time, slot_minutes, room_id'
      });
    }

    // Slot mặc định 4 người nếu không truyền
    const finalCapacity = capacity ? Number(capacity) : 4;

    // Chỉ cho phép đăng ký cho TUẦN TIẾP THEO
    const nextMonday = getNextMonday(); // helper ở trên
    const mondayIso = nextMonday.toISOString().slice(0, 10);
    const sunday = new Date(nextMonday); sunday.setDate(sunday.getDate() + 6);
    const sundayIso = sunday.toISOString().slice(0, 10);

    const invalidDate = weekDates.find(d => d < mondayIso || d > sundayIso);
    if (invalidDate) {
      return res.status(400).json({
        message: `Chỉ được đăng ký lịch cho tuần tiếp theo (${mondayIso} - ${sundayIso})`
      });
    }

    // Kiểm tra room có tồn tại không
    const room = await Room.findByPk(room_id);
    if (!room) {
      return res.status(404).json({ message: 'Phòng khám không tồn tại' });
    }

    // Kiểm tra xem bác sĩ đã đăng ký lịch cho các ngày trong weekDates chưa
    const existingSchedules = await DoctorSchedule.findAll({
      where: {
        doctor_id: doctorId,
        date: weekDates
      },
      transaction: t
    });

    if (existingSchedules.length > 0) {
      await t.rollback();
      const existingDates = existingSchedules.map(s => s.date).join(', ');
      return res.status(400).json({
        message: `Bạn đã đăng ký lịch cho các ngày: ${existingDates}. Vui lòng cập nhật lịch hiện có hoặc chọn ngày khác.`
      });
    }

    // Tạo Schedule cho từng ngày và tạo AppointmentSlots sử dụng helper
    const createdSchedules = [];
    let totalSlotsCreated = 0;

    for (const date of weekDates) {
      const { schedule, slotsCount } = await createScheduleAndSlots(
        doctorId, room_id, date, start_time, end_time, slot_minutes, finalCapacity, t
      );
      createdSchedules.push(schedule);
      totalSlotsCreated += slotsCount;
    }

    await t.commit();

    res.status(201).json({
      message: 'Đăng ký lịch làm việc thành công',
      schedules: createdSchedules,
      totalSlots: totalSlotsCreated,
      weekDates: weekDates
    });

  } catch (err) {
    await t.rollback();
    console.error('❌ Lỗi đăng ký lịch:', err);
    res.status(500).json({ message: err.message });
  }
};

// Lấy lịch làm việc của bác sĩ
exports.getMySchedules = async (req, res) => {
  try {
    // Kiểm tra role và lấy doctor_id
    if (req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Chỉ bác sĩ mới có thể xem lịch' });
    }

    // Lấy doctor_id từ profile_id
    const profile = await Profile.findOne({ where: { user_id: req.user.id } });
    if (!profile) {
      return res.status(404).json({ message: 'Không tìm thấy profile' });
    }

    const doctor = await Doctor.findOne({ where: { profile_id: profile.id } });
    if (!doctor) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin bác sĩ' });
    }

    const doctorId = doctor.id;

    const { fromDate, toDate } = req.query;

    const whereClause = { doctor_id: doctorId };

    if (fromDate && toDate) {
      whereClause.date = {
        [require('sequelize').Op.between]: [fromDate, toDate]
      };
    }

    const schedules = await DoctorSchedule.findAll({
      where: whereClause,
      include: [Room],
      order: [['date', 'ASC'], ['start_time', 'ASC']]
    });

    res.json(schedules);
  } catch (err) {
    console.error('❌ Get schedules error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Cập nhật/xóa một ngày trong lịch
exports.updateSchedule = async (req, res) => {
  const { sequelize } = require('../config/database');
  const t = await sequelize.transaction();

  try {
    // Kiểm tra role và lấy doctor_id
    if (req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Chỉ bác sĩ mới có thể cập nhật lịch' });
    }

    // Lấy doctor_id từ profile_id
    const profile = await Profile.findOne({ where: { user_id: req.user.id } }, { transaction: t });
    if (!profile) {
      return res.status(404).json({ message: 'Không tìm thấy profile' });
    }

    const doctor = await Doctor.findOne({ where: { profile_id: profile.id } }, { transaction: t });
    if (!doctor) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin bác sĩ' });
    }

    const doctorId = doctor.id;
    const scheduleId = req.params.id;

    // Tìm schedule
    const schedule = await DoctorSchedule.findOne({
      where: { id: scheduleId, doctor_id: doctorId }
    }, { transaction: t });

    if (!schedule) {
      await t.rollback();
      return res.status(404).json({ message: 'Không tìm thấy lịch' });
    }

    const {
      start_time,
      end_time,
      slot_minutes,
      capacity,
      room_id,
      action // 'update' hoặc 'delete'
    } = req.body;

    // Xóa lịch
    if (action === 'delete') {
      // Xóa tất cả AppointmentSlots liên quan
      await AppointmentSlot.destroy({
        where: { schedule_id: scheduleId },
        transaction: t
      });

      await schedule.destroy({ transaction: t });
      await t.commit();

      return res.json({ message: 'Xóa lịch thành công' });
    }

    // Cập nhật lịch
    await schedule.update({
      start_time: start_time || schedule.start_time,
      end_time: end_time || schedule.end_time,
      slot_minutes: slot_minutes || schedule.slot_minutes,
      capacity: capacity || schedule.capacity,
      room_id: room_id || schedule.room_id
    }, { transaction: t });

    // Xóa các slot cũ và tạo slot mới
    await AppointmentSlot.destroy({
      where: { schedule_id: scheduleId },
      transaction: t
    });

    const finalStartTime = start_time || schedule.start_time;
    const finalEndTime = end_time || schedule.end_time;
    const finalSlotMinutes = slot_minutes || schedule.slot_minutes;
    const finalCapacity = capacity || schedule.capacity;

    const timeSlots = generateTimeSlots(finalStartTime, finalEndTime, finalSlotMinutes);

    for (const slot of timeSlots) {
      const start_at = new Date(`${schedule.date} ${slot.start}`);
      const end_at = new Date(`${schedule.date} ${slot.end}`);

      await AppointmentSlot.create({
        doctor_id: doctorId,
        schedule_id: scheduleId,
        room_id: room_id || schedule.room_id,
        start_at,
        end_at,
        capacity: finalCapacity,
        status: 'open'
      }, { transaction: t });
    }

    await t.commit();

    const updatedSchedule = await DoctorSchedule.findByPk(scheduleId, {
      include: [Room]
    });

    res.json({
      message: 'Cập nhật lịch thành công',
      schedule: updatedSchedule
    });

  } catch (err) {
    await t.rollback();
    console.error('❌ Update schedule error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Lấy danh sách các phòng khám
exports.getRooms = async (req, res) => {
  try {
    const rooms = await Room.findAll({
      order: [['code', 'ASC']]
    });

    res.json(rooms);
  } catch (err) {
    console.error('❌ Get rooms error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Admin: get a doctor's schedules (with optional date range)
exports.adminGetDoctorSchedules = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Require admin' });
    const { doctorId } = req.params;
    const { fromDate, toDate } = req.query;
    const whereClause = { doctor_id: doctorId };
    if (fromDate && toDate) {
      whereClause.date = { [require('sequelize').Op.between]: [fromDate, toDate] };
    }
    const rows = await DoctorSchedule.findAll({
      where: whereClause,
      include: [Room],
      order: [['date', 'ASC'], ['start_time', 'ASC']]
    });
    res.json(rows);
  } catch (err) {
    console.error('❌ Admin get doctor schedules error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Admin: get a doctor's appointment slots for a date range
exports.adminGetDoctorSlots = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Require admin' });
    const { doctorId } = req.params;
    const { fromDate, toDate } = req.query;
    const { Op } = require('sequelize');
    const where = { doctor_id: doctorId };
    if (fromDate && toDate) {
      // start_at between from and end of toDate
      where.start_at = { [Op.between]: [new Date(`${fromDate}T00:00:00`), new Date(`${toDate}T23:59:59`)] };
    }
    const rows = await AppointmentSlot.findAll({ where, order: [['start_at', 'ASC']] });
    res.json(rows);
  } catch (err) {
    console.error('❌ Admin get doctor slots error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Public: get a doctor's appointment slots for a date range
exports.publicGetDoctorSlots = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { fromDate, toDate, date } = req.query;
    const { Op, literal } = require('sequelize');
    const where = { doctor_id: doctorId, status: 'open' }; // Chỉ lấy các slot đang mở

    // Support both date range and single date
    if (date) {
      // Single date filter
      const startOfDay = new Date(`${date}T00:00:00`);
      const endOfDay = new Date(`${date}T23:59:59`);
      where.start_at = { [Op.between]: [startOfDay, endOfDay] };
    } else if (fromDate && toDate) {
      // Date range filter
      where.start_at = { [Op.between]: [new Date(`${fromDate}T00:00:00`), new Date(`${toDate}T23:59:59`)] };
    } else {
      // Default: today onwards
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      where.start_at = { [Op.gte]: today };
    }

    // Only return slots that still have remaining seats
    const rows = await AppointmentSlot.findAll({
      where,
      order: [['start_at', 'ASC']],
      attributes: {
        include: [
          [literal(`(
            SELECT COUNT(*) FROM appointments a WHERE a.slot_id = "AppointmentSlot"."id" AND a.status IN ('pending','confirmed')
          )`), 'taken_count']
        ]
      }
    });

    // Format response with taken_count and available count
    const available = rows
      .filter(r => {
        const taken = Number(r.get('taken_count')) || 0;
        return (r.capacity - taken) > 0;
      })
      .map(r => ({
        id: r.id,
        start_at: r.start_at,
        end_at: r.end_at,
        capacity: r.capacity,
        taken_count: Number(r.get('taken_count')) || 0,
        status: r.status,
        room_id: r.room_id
      }));

    res.json(available);
  } catch (err) {
    console.error('❌ Public get doctor slots error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Doctor: get my appointments for today/this week
exports.getMyAppointments = async (req, res) => {
  try {
    const { doctorId } = req.params
    const { Op } = require('sequelize')
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const appointments = await Appointment.findAll({
      include: [
        {
          model: AppointmentSlot,
          where: { doctor_id: doctorId },
          include: [
            { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] },
            { model: Room, attributes: ['name', 'code'] }
          ]
        },
        {
          model: Patient,
          include: [{ model: Profile, attributes: ['full_name', 'phone', 'gender', 'dob'] }]
        }
      ],
      where: {
        status: { [Op.in]: ['pending', 'confirmed'] },
        '$AppointmentSlot.start_at$': { [Op.gte]: today, [Op.lt]: tomorrow }
      },
      order: [['AppointmentSlot', 'start_at', 'ASC']]
    })

    res.json(appointments)
  } catch (err) {
    console.error('❌ Get doctor appointments error:', err)
    res.status(500).json({ message: err.message })
  }
}

// Doctor: list my submitted schedule requests
exports.getMyScheduleRequests = async (req, res) => {
  try {
    if (req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Chỉ bác sĩ mới có thể xem yêu cầu lịch' });
    }
    const profile = await Profile.findOne({ where: { user_id: req.user.id } });
    if (!profile) return res.status(404).json({ message: 'Không tìm thấy profile' });
    const doctor = await Doctor.findOne({ where: { profile_id: profile.id } });
    if (!doctor) return res.status(404).json({ message: 'Không tìm thấy thông tin bác sĩ' });

    const rows = await ScheduleRequest.findAll({
      where: { doctor_id: doctor.id },
      order: [['created_at', 'DESC']]
    });
    res.json(rows);
  } catch (err) {
    console.error('❌ Get my schedule requests error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Admin: Tạo lịch cho bác sĩ trong một tuần
exports.adminCreateScheduleWeek = async (req, res) => {
  const { sequelize } = require('../config/database');
  const t = await sequelize.transaction();
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Yêu cầu quyền Admin' });
    const { doctorId } = req.params;
    const { weekDates, start_time, end_time, slot_minutes, capacity, room_id, day_slots } = req.body;

    if (!doctorId || !Array.isArray(weekDates) || !start_time || !end_time || !slot_minutes || !capacity || !room_id) {
      await t.rollback();
      return res.status(400).json({ message: 'Thiếu dữ liệu bắt buộc' });
    }
    if (weekDates.length < 1) {
      await t.rollback();
      return res.status(400).json({ message: 'Chọn ít nhất 1 ngày' });
    }

    // 1. Check for duplicates (Bác sĩ đã có lịch trong các ngày này chưa?)
    const existingSchedules = await DoctorSchedule.findAll({
      where: {
        doctor_id: doctorId,
        date: weekDates
      },
      transaction: t
    });

    if (existingSchedules.length > 0) {
      await t.rollback();
      const existingDates = existingSchedules.map(s => s.date).join(', ');
      return res.status(400).json({
        message: `Bác sĩ đã có lịch ngày: ${existingDates}. Vui lòng xóa lịch cũ nếu muốn tạo mới.`
      });
    }

    const createdSchedules = [];
    let totalSlots = 0;

    for (const date of weekDates) {
      // Check if there are custom slots for this day
      const dayCustomSlots = day_slots && day_slots[date];

      if (Array.isArray(dayCustomSlots) && dayCustomSlots.length > 0) {
        // Custom slots provided: create Schedule then specific slots
        const schedule = await DoctorSchedule.create({
          doctor_id: doctorId,
          room_id,
          date,
          start_time,
          end_time,
          slot_minutes,
          capacity
        }, { transaction: t });

        let slotsCountForDay = 0;
        for (const s of dayCustomSlots) {
          await AppointmentSlot.create({
            doctor_id: doctorId,
            schedule_id: schedule.id,
            room_id,
            start_at: new Date(`${date} ${s.start}`),
            end_at: new Date(`${date} ${s.end}`),
            capacity,
            status: 'open'
          }, { transaction: t });
          slotsCountForDay++;
        }

        createdSchedules.push(schedule);
        totalSlots += slotsCountForDay;

      } else {
        // Validation: If day_slots was passed but this date has no slots, reject it to prevent accidental full schedule
        // unless day_slots param was NOT passed at all (legacy mode check)
        if (day_slots) {
          await t.rollback();
          return res.status(400).json({
            message: `Ngày ${date} được chọn nhưng không có khung giờ nào. Vui lòng chọn ít nhất 1 khung giờ hoặc bỏ chọn ngày này.`
          });
        }

        // No custom slots: use helper to generate full day slots from start_time to end_time
        const { schedule, slotsCount } = await createScheduleAndSlots(
          doctorId, room_id, date, start_time, end_time, slot_minutes, capacity, t
        );
        createdSchedules.push(schedule);
        totalSlots += slotsCount;
      }
    }

    await t.commit();
    res.status(201).json({ message: 'Đã tạo lịch tuần cho bác sĩ', schedules: createdSchedules, totalSlots });
  } catch (err) {
    await t.rollback();
    console.error('❌ Admin create week schedule error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Doctor submits a weekly schedule request
exports.submitScheduleRequest = async (req, res) => {
  try {
    console.log('📝 Submit schedule request - User:', req.user?.id, 'Role:', req.user?.role);

    if (req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Chỉ bác sĩ mới có thể đăng ký lịch' });
    }

    const profile = await Profile.findOne({ where: { user_id: req.user.id } });
    if (!profile) return res.status(404).json({ message: 'Không tìm thấy profile' });
    const doctor = await Doctor.findOne({ where: { profile_id: profile.id } });
    if (!doctor) return res.status(404).json({ message: 'Không tìm thấy thông tin bác sĩ' });

    const { room_id, week_start_date, week_dates, start_time, end_time, slot_minutes, capacity, reason, day_slots } = req.body;
    console.log('📝 Request body:', { room_id, week_start_date, week_dates, start_time, end_time, slot_minutes, capacity });

    if (!room_id || !Array.isArray(week_dates) || !start_time || !end_time || !slot_minutes) {
      return res.status(400).json({ message: 'Thiếu dữ liệu bắt buộc' });
    }
    // Cho phép đăng ký ít ngày hơn (kể cả 1 ngày) để test - bỏ yêu cầu tối thiểu 6 ngày
    if (week_dates.length < 1) {
      return res.status(400).json({ message: 'Vui lòng chọn ít nhất 1 ngày' });
    }

    // Slot mặc định 4 nếu không truyền
    const finalCapacity = capacity ? Number(capacity) : 4;

    // Chuẩn hóa tuần bắt đầu từ thứ 2 tuần tiếp theo
    const nextMonday = getNextMonday();
    const mondayIso = nextMonday.toISOString().slice(0, 10);

    const reqDoc = await ScheduleRequest.create({
      doctor_id: doctor.id,
      room_id: Number(room_id),
      week_start_date: mondayIso,
      week_dates,
      start_time,
      end_time,
      slot_minutes: Number(slot_minutes),
      capacity: finalCapacity,
      reason: reason || null,
      day_slots: day_slots || null,
      status: 'pending'
    });

    console.log('✅ Schedule request created:', reqDoc.id);
    res.status(201).json({ message: 'Đã gửi yêu cầu lịch', request: reqDoc });
  } catch (err) {
    console.error('❌ Submit schedule request error:', err);
    res.status(500).json({ message: err.message || 'Lỗi server khi tạo yêu cầu lịch' });
  }
};

// Admin reviews schedule requests
exports.listScheduleRequests = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Require admin' });
    const rows = await ScheduleRequest.findAll({ order: [['created_at', 'DESC']] });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.reviewScheduleRequest = async (req, res) => {
  const { sequelize } = require('../config/database');
  const t = await sequelize.transaction();
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Quyền Admin là bắt buộc' });
    const { id } = req.params;
    const { action } = req.body; // 'approve' | 'reject'
    const sr = await ScheduleRequest.findByPk(id, { transaction: t });
    if (!sr) {
      await t.rollback();
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
    }
    if (action === 'reject') {
      await sr.update({ status: 'rejected' }, { transaction: t });
      await t.commit();
      return res.json({ message: 'Đã từ chối yêu cầu' });
    }

    // approve -> tạo lịch và slots
    await sr.update({ status: 'approved' }, { transaction: t });

    for (const date of sr.week_dates) {
      const dayCustomSlots = sr.day_slots && sr.day_slots[date];

      // Nếu có slot tùy chỉnh cho ngày này
      if (Array.isArray(dayCustomSlots) && dayCustomSlots.length > 0) {
        // Tạo manual vì logic khác createScheduleAndSlots một chút (custom time từng slot)
        const schedule = await DoctorSchedule.create({
          doctor_id: sr.doctor_id,
          room_id: sr.room_id,
          date,
          start_time: sr.start_time,
          end_time: sr.end_time,
          slot_minutes: sr.slot_minutes,
          capacity: sr.capacity
        }, { transaction: t });

        for (const s of dayCustomSlots) {
          await AppointmentSlot.create({
            doctor_id: sr.doctor_id,
            schedule_id: schedule.id,
            room_id: sr.room_id,
            start_at: new Date(`${date} ${s.start}`),
            end_at: new Date(`${date} ${s.end}`),
            capacity: sr.capacity,
            status: 'open'
          }, { transaction: t });
        }
      } else {
        // Sử dụng helper cho trường hợp chuẩn (đều đặn theo slot_minutes)
        await createScheduleAndSlots(
          sr.doctor_id, sr.room_id, date, sr.start_time, sr.end_time, sr.slot_minutes, sr.capacity, t
        );
      }
    }
    await t.commit();
    res.json({ message: 'Đã duyệt và tạo lịch', id });
  } catch (err) {
    await t.rollback();
    console.error('❌ Review schedule request error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Public: list doctors who have schedules in a given date range (default: this week)
exports.publicAvailableDoctors = async (req, res) => {
  try {
    const { Op } = require('sequelize');
    const { fromDate, toDate, date, time, departmentId } = req.query;

    // Nếu chỉ có date (không có time), lấy tất cả bác sĩ có lịch làm việc trong ngày đó
    if (date && !time) {
      try {
        const targetDate = date;
        const whereClause = {};
        if (departmentId) {
          whereClause.department_id = departmentId;
        }

        // Lấy tất cả bác sĩ có lịch làm việc trong ngày này
        const rows = await Doctor.findAll({
          include: [
            { model: Profile, attributes: ['full_name', 'gender', 'phone', 'avatar_url'] },
            { model: Department, attributes: ['id', 'name'] },
            { model: Specialty, attributes: ['id', 'name'] },
            {
              model: DoctorSchedule,
              required: true, // chỉ lấy bác sĩ có lịch trong ngày này
              where: { date: targetDate },
              attributes: ['date', 'start_time', 'end_time', 'slot_minutes', 'capacity']
            }
          ],
          attributes: ['id', 'license_no', 'bio'],
          where: whereClause
        });

        return res.json(rows);
      } catch (filterError) {
        console.error('Error filtering by date:', filterError);
        // Fallback to normal query if filter fails
      }
    }

    // Nếu có date và time cụ thể, filter theo đó
    if (date && time) {
      try {
        const targetDateTime = new Date(`${date}T${time}:00`);
        const targetDate = date;
        const targetTimeEnd = new Date(targetDateTime.getTime() + 30 * 60 * 1000); // Assume 30 min slot

        const whereClause = {};
        if (departmentId) {
          whereClause.department_id = departmentId;
        }

        // Tìm các slot khả dụng vào thời gian đó
        const availableSlots = await AppointmentSlot.findAll({
          where: {
            start_at: {
              [Op.gte]: targetDateTime,
              [Op.lt]: targetTimeEnd
            },
            status: 'open'
          },
          include: [
            {
              model: DoctorSchedule,
              required: true,
              where: { date: targetDate },
              attributes: ['id', 'date']
            }
          ],
          attributes: ['id', 'doctor_id', 'start_at', 'capacity']
        });

        // Đếm số appointment đã đặt cho mỗi slot
        const slotIds = availableSlots.map(slot => slot.id);
        const appointments = await Appointment.findAll({
          where: {
            slot_id: { [Op.in]: slotIds },
            status: { [Op.in]: ['pending', 'confirmed'] }
          },
          attributes: ['slot_id'],
          raw: true
        });

        // Tạo map slot_id -> count
        const appointmentCountMap = {};
        appointments.forEach(item => {
          appointmentCountMap[item.slot_id] = (appointmentCountMap[item.slot_id] || 0) + 1;
        });

        // Lọc các slot còn trống
        const freeSlots = availableSlots.filter(slot => {
          const takenCount = appointmentCountMap[slot.id] || 0;
          return takenCount < slot.capacity;
        });

        // Lấy danh sách doctor_id từ các slot còn trống
        const doctorIds = [...new Set(freeSlots.map(slot => slot.doctor_id))];

        if (doctorIds.length === 0) {
          return res.json([]);
        }

        // Lấy thông tin các bác sĩ
        const rows = await Doctor.findAll({
          where: {
            id: { [Op.in]: doctorIds },
            ...whereClause
          },
          include: [
            { model: Profile, attributes: ['full_name', 'gender', 'phone', 'avatar_url'] },
            { model: Department, attributes: ['id', 'name'] },
            { model: Specialty, attributes: ['id', 'name'] },
            {
              model: DoctorSchedule,
              required: false,
              where: { date: targetDate },
              attributes: ['date', 'start_time', 'end_time', 'slot_minutes', 'capacity']
            }
          ],
          attributes: ['id', 'license_no', 'bio']
        });

        return res.json(rows);
      } catch (filterError) {
        console.error('Error filtering by date/time:', filterError);
        // Fallback to normal query if filter fails
      }
    }

    // Logic cũ cho filter theo range
    const range = (fromDate && toDate) ? { from: fromDate, to: toDate } : getThisWeekRange();

    const whereClause = {};
    if (departmentId) {
      whereClause.department_id = departmentId;
    }

    const rows = await Doctor.findAll({
      include: [
        { model: Profile, attributes: ['full_name', 'gender', 'phone', 'avatar_url'] },
        { model: Department, attributes: ['id', 'name'] },
        { model: Specialty, attributes: ['id', 'name'] },
        {
          model: DoctorSchedule,
          required: true, // only doctors having schedules
          where: { date: { [Op.between]: [range.from, range.to] } },
          attributes: ['date', 'start_time', 'end_time', 'slot_minutes', 'capacity']
        }
      ],
      attributes: ['id', 'license_no', 'bio'],
      where: whereClause
    });

    // Log để debug
    console.log(`📅 Found ${rows.length} doctors with schedules from ${range.from} to ${range.to}`);

    // Convert Sequelize instances to plain objects để đảm bảo dữ liệu được serialize đúng
    const plainRows = rows.map(doc => {
      const plain = doc.get({ plain: true })
      const schedules = plain.DoctorSchedules || plain.DoctorSchedule || []
      const scheduleArray = Array.isArray(schedules) ? schedules : []
      console.log(`  Doctor ${plain.id}: ${scheduleArray.length} schedules`, scheduleArray.map(s => s.date))
      return plain
    });

    res.json(plainRows);
  } catch (err) {
    console.error('❌ Public available doctors error:', err);
    res.status(500).json({ message: err.message });
  }
};

