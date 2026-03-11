const { Op, fn, col } = require('sequelize');
const { Appointment, AppointmentSlot, Patient, Profile, FollowUpAppointment, Doctor } = require('../models');

function startOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function endOfDay(d) { const x = new Date(d); x.setHours(23,59,59,999); return x; }

// GET /api/staff/dashboard/today-stats
// Returns count of appointments booked today
exports.getTodayStats = async (req, res) => {
  try {
    const now = new Date();
    const from = startOfDay(now);
    const to = endOfDay(now);

    // Count appointments with slots starting today
    const todayAppointments = await Appointment.count({
      include: [{
        model: AppointmentSlot,
        where: {
          start_at: { [Op.between]: [from, to] }
        },
        required: true
      }]
    });

    // Count by status
    const statusCounts = await Appointment.findAll({
      attributes: [
        'status',
        [fn('COUNT', col('Appointment.id')), 'count']
      ],
      include: [{
        model: AppointmentSlot,
        where: {
          start_at: { [Op.between]: [from, to] }
        },
        attributes: [],
        required: true
      }],
      group: ['Appointment.status'],
      raw: true
    });

    const statusMap = {};
    statusCounts.forEach(s => {
      statusMap[s.status] = parseInt(s.count) || 0;
    });

    res.json({
      total: todayAppointments,
      pending: statusMap.pending || 0,
      confirmed: statusMap.confirmed || 0,
      checked_in: statusMap.checked_in || 0,
      completed: statusMap.completed || 0,
      cancelled: statusMap.cancelled || 0
    });
  } catch (err) {
    console.error('getTodayStats error:', err);
    res.status(500).json({ message: err.message });
  }
};

// GET /api/staff/dashboard/follow-ups
// Returns all follow-up appointments (optionally filtered by status)
exports.getAllFollowUps = async (req, res) => {
  try {
    const { status, from_date, to_date } = req.query;
    
    const where = {};
    
    if (status && status !== 'all') {
      where.status = status;
    }
    
    if (from_date) {
      where.scheduled_date = { [Op.gte]: from_date };
    }
    
    if (to_date) {
      where.scheduled_date = {
        ...where.scheduled_date,
        [Op.lte]: to_date
      };
    }

    const followUps = await FollowUpAppointment.findAll({
      where,
      include: [
        {
          model: Patient,
          include: [{ model: Profile, attributes: ['full_name', 'phone'] }]
        },
        {
          model: Doctor,
          include: [{ model: Profile, attributes: ['full_name'] }]
        }
      ],
      order: [['scheduled_date', 'ASC']]
    });

    // Group by status for summary
    const summary = {
      scheduled: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      no_show: 0
    };
    
    followUps.forEach(fu => {
      if (summary.hasOwnProperty(fu.status)) {
        summary[fu.status]++;
      }
    });

    res.json({
      follow_ups: followUps,
      count: followUps.length,
      summary
    });
  } catch (err) {
    console.error('getAllFollowUps error:', err);
    res.status(500).json({ message: err.message });
  }
};





