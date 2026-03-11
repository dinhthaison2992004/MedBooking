const { Op } = require('sequelize');
const { Appointment, AppointmentSlot, Patient, Profile, Room, Doctor } = require('../models');

function startOfDay(d) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function endOfDay(d) { const x = new Date(d); x.setHours(23,59,59,999); return x; }
function startOfWeek(d) { const x = new Date(d); const day = x.getDay(); const diff = (day === 0 ? -6 : 1 - day); x.setDate(x.getDate()+diff); x.setHours(0,0,0,0); return x; }
function endOfWeek(d) { const s = startOfWeek(d); const e = new Date(s); e.setDate(s.getDate()+6); e.setHours(23,59,59,999); return e; }

async function resolveDoctorId(userId) {
  const profile = await Profile.findOne({ where: { user_id: userId } });
  if (!profile) return null;
  const doctor = await Doctor.findOne({ where: { profile_id: profile.id } });
  return doctor?.id || null;
}

exports.getToday = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' });

    const now = new Date();
    const from = startOfDay(now); const to = endOfDay(now);

    const rows = await Appointment.findAll({
      include: [
        { model: AppointmentSlot, where: { doctor_id: doctorId, start_at: { [Op.between]: [from, to] } }, include: [{ model: Room }] },
        { model: Patient, include: [{ model: Profile, attributes: ['full_name','phone'] }] }
      ],
      where: { status: { [Op.in]: ['pending','confirmed'] } },
      order: [[ AppointmentSlot, 'start_at', 'ASC' ]]
    });

    const data = rows.map(r => ({
      id: r.id,
      status: r.status,
      patient: r.Patient?.Profile?.full_name || 'Bệnh nhân',
      patient_id: r.Patient?.id || null,
      phone: r.Patient?.Profile?.phone || null,
      start_at: r.AppointmentSlot?.start_at,
      end_at: r.AppointmentSlot?.end_at,
      room: r.AppointmentSlot?.Room?.name || r.AppointmentSlot?.Room?.code || null
    }));
    res.json(data);
  } catch (err) {
    console.error('doctor getToday error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.getWeek = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' });

    const now = new Date();
    const weekStart = req.query.weekStart ? new Date(req.query.weekStart) : startOfWeek(now);
    const weekEnd = endOfWeek(weekStart);

    const rows = await Appointment.findAll({
      include: [ 
        { model: AppointmentSlot, where: { doctor_id: doctorId, start_at: { [Op.between]: [weekStart, weekEnd] }, end_at: { [Op.gt]: now } }, include: [{ model: Room }] },
        { model: Patient, include: [{ model: Profile, attributes: ['full_name','phone'] }] }
      ],
      where: { status: { [Op.not]: 'cancelled' } }, // Loại bỏ các appointment đã hủy
      order: [[ AppointmentSlot, 'start_at', 'ASC' ]]
    });

    // Build summary by day
    const summary = {};
    for (let i=0;i<7;i++) { const d = new Date(weekStart); d.setDate(weekStart.getDate()+i); const k=d.toISOString().slice(0,10); summary[k] = { date:k, pending:0, confirmed:0, completed:0, cancelled:0 }; }
    rows.forEach(r => { const d=new Date(r.AppointmentSlot?.start_at||0).toISOString().slice(0,10); if(summary[d]) { summary[d][r.status]=(summary[d][r.status]||0)+1; } });

    res.json({
      byDay: Object.values(summary),
      appointments: rows.map(r => ({ 
        id:r.id, 
        status:r.status, 
        start_at:r.AppointmentSlot?.start_at, 
        end_at:r.AppointmentSlot?.end_at,
        room: r.AppointmentSlot?.Room?.name || null,
        patient: r.Patient?.Profile?.full_name || 'Bệnh nhân',
        patient_id: r.Patient?.id || null,
        phone: r.Patient?.Profile?.phone || null
      }))
    });
  } catch (err) {
    console.error('doctor getWeek error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Get all appointments history (không giới hạn tuần)
exports.getAll = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' });

    const { Encounter } = require('../models');
    
    const rows = await Appointment.findAll({
      include: [
        { model: AppointmentSlot, where: { doctor_id: doctorId }, include: [{ model: Room }] },
        { model: Patient, include: [{ model: Profile, attributes: ['full_name','phone'] }] },
        { model: Encounter, required: false, attributes: ['id'] }
      ],
      where: { status: { [Op.not]: 'cancelled' } }, // Loại bỏ các appointment đã hủy
      order: [[ AppointmentSlot, 'start_at', 'DESC' ]],
      limit: 500 // Giới hạn 500 ca gần nhất
    });

    const data = rows.map(r => ({
      id: r.id,
      status: r.status,
      patient: r.Patient?.Profile?.full_name || 'Bệnh nhân',
      patient_id: r.Patient?.id || null,
      phone: r.Patient?.Profile?.phone || null,
      start_at: r.AppointmentSlot?.start_at,
      end_at: r.AppointmentSlot?.end_at,
      room: r.AppointmentSlot?.Room?.name || r.AppointmentSlot?.Room?.code || null,
      payment_method: r.reason || 'Chưa xác định', // Lấy từ field reason
      has_encounter: !!r.Encounter, // Đã có encounter chưa
      encounter_id: r.Encounter?.id || null
    }));

    res.json(data);
  } catch (err) {
    console.error('doctor getAll error:', err);
    res.status(500).json({ message: err.message });
  }
};

// Doctor updates status of an appointment that belongs to their slot
exports.updateStatus = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' });

    const { id } = req.params;
    const { status } = req.body;
    const allowed = ['confirmed','completed','cancelled'];
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid status' });

    const appt = await Appointment.findByPk(id, { include: [{ model: AppointmentSlot }] });
    if (!appt || appt.AppointmentSlot?.doctor_id !== doctorId) {
      return res.status(404).json({ message: 'Appointment not found for this doctor' });
    }

    await appt.update({ status });
    return res.json({ id: appt.id, status: appt.status });
  } catch (err) {
    console.error('doctor updateStatus error:', err);
    res.status(500).json({ message: err.message });
  }
};
