const { Op } = require('sequelize')
const { Patient, Profile, Appointment, AppointmentSlot, Room, Doctor, Diagnosis, Encounter, Prescription, PrescriptionItem, Medication, LabOrder, LabResult, FollowUpAppointment } = require('../models')

async function resolveDoctorId(userId) {
  const { Doctor: DoctorModel, Profile: ProfileModel } = require('../models')
  const profile = await ProfileModel.findOne({ where: { user_id: userId } })
  if (!profile) return null
  const doctor = await DoctorModel.findOne({ where: { profile_id: profile.id } })
  return doctor?.id || null
}

exports.getMedicalRecord = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const patientId = req.params.patientId
    const patient = await Patient.findByPk(patientId, { include: [{ model: Profile, attributes: ['full_name','phone','gender','dob','address'] }] })
    if (!patient) return res.status(404).json({ message: 'Patient not found' })

    // Recent appointments (limit 20)
    const appointments = await Appointment.findAll({
      where: { patient_id: patientId },
      include: [ { model: AppointmentSlot, include: [ { model: Room }, { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] } ] } ],
      order: [[AppointmentSlot, 'start_at', 'DESC']],
      limit: 20
    })

    // Encounters with diagnoses, prescriptions, labs, doctor
    const { Profile: ProfileModel } = require('../models')
    const encounters = await Encounter.findAll({
      where: { patient_id: patientId },
      include: [
        { model: Diagnosis },
        { model: Prescription, include: [ { model: PrescriptionItem, include: [ Medication ] } ] },
        { model: LabOrder, include: [ LabResult ] },
        { model: Doctor, include: [{ model: ProfileModel, attributes: ['full_name'] }] }
      ],
      order: [['started_at','DESC']],
      limit: 10
    })

    // Lấy tất cả follow-up appointments của bệnh nhân (bao gồm cả chưa hoàn thành)
    const followUps = await FollowUpAppointment.findAll({
      where: { patient_id: patientId },
      include: [
        { model: Encounter },
        { 
          model: Appointment, 
          required: false,
          include: [{ model: AppointmentSlot, include: [{ model: Room }] }]
        }
      ],
      order: [['scheduled_date', 'DESC']],
      limit: 20
    })

    res.json({ 
      patient, 
      appointments, 
      encounters,
      follow_ups: followUps // PHẦN 3: Thông tin follow-up
    })
  } catch (err) {
    console.error('getMedicalRecord error:', err)
    res.status(500).json({ message: err.message })
  }
}


// POST /api/doctor/patients/:patientId/encounters
exports.createEncounter = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { patientId } = req.params
    const patient = await Patient.findByPk(patientId)
    if (!patient) return res.status(404).json({ message: 'Patient not found' })

    const { started_at, note, appointment_id } = req.body || {}
    const created = await Encounter.create({
      patient_id: patient.id,
      doctor_id: doctorId,
      appointment_id: appointment_id || null,
      started_at: started_at ? new Date(started_at) : new Date(),
      summary: note || null
    })

    return res.status(201).json(created)
  } catch (err) {
    return res.status(500).json({ message: err.message })
  }
}

// POST /api/doctor/encounters/:encounterId/diagnoses
exports.addDiagnosis = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { encounterId } = req.params
    const encounter = await Encounter.findByPk(encounterId)
    if (!encounter) return res.status(404).json({ message: 'Encounter not found' })

    const { code, description, is_primary } = req.body || {}
    if (!code) return res.status(400).json({ message: 'Diagnosis code is required' })

    const dx = await Diagnosis.create({
      encounter_id: encounter.id,
      code,
      description: description || '',
      is_primary: Boolean(is_primary) || false
    })

    return res.status(201).json(dx)
  } catch (err) {
    return res.status(500).json({ message: err.message })
  }
}

// PATCH /api/doctor/encounters/:encounterId/complete
exports.completeEncounter = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { encounterId } = req.params
    const encounter = await Encounter.findByPk(encounterId)
    if (!encounter) return res.status(404).json({ message: 'Encounter not found' })

    if (!encounter.ended_at) {
      await encounter.update({ ended_at: new Date() })
    }

    return res.json(encounter)
  } catch (err) {
    return res.status(500).json({ message: err.message })
  }
}

// PATCH /api/doctor/encounters/:encounterId/summary - Cập nhật kết luận
exports.updateSummary = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { encounterId } = req.params
    const { summary } = req.body
    const encounter = await Encounter.findByPk(encounterId)
    if (!encounter) return res.status(404).json({ message: 'Encounter not found' })

    await encounter.update({ summary: summary || null })
    return res.json(encounter)
  } catch (err) {
    return res.status(500).json({ message: err.message })
  }
}

// PHẦN 2 - Quy trình 1: Bác sĩ xem lịch sử đơn thuốc khi khám bệnh
// GET /api/doctor/patients/:patientId/prescriptions
exports.getPatientPrescriptionHistory = async (req, res) => {
  try {
    const userId = req.user?.id
    if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const doctorId = await resolveDoctorId(userId)
    if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { patientId } = req.params
    const patient = await Patient.findByPk(patientId)
    if (!patient) return res.status(404).json({ message: 'Patient not found' })

    // Lấy tất cả đơn thuốc của bệnh nhân, sắp xếp theo thời gian (mới nhất trước)
    const prescriptions = await Prescription.findAll({
      where: { patient_id: patientId },
      include: [
        {
          model: Encounter,
          include: [
            { model: Diagnosis },
            {
              model: Appointment,
              required: false,
              include: [
                {
                  model: AppointmentSlot,
                  include: [
                    { model: Doctor, include: [{ model: Profile, attributes: ['full_name'] }] },
                    { model: Room }
                  ]
                }
              ]
            }
          ]
        },
        {
          model: PrescriptionItem,
          include: [{ model: Medication }]
        },
        {
          model: Doctor,
          include: [{ model: Profile, attributes: ['full_name'] }]
        }
      ],
      order: [['created_at', 'DESC']],
      limit: 50 // Giới hạn 50 đơn gần nhất
    })

    // Lấy tất cả chẩn đoán của bệnh nhân
    const encounters = await Encounter.findAll({
      where: { patient_id: patientId },
      include: [{ model: Diagnosis }],
      order: [['started_at', 'DESC']],
      limit: 20
    })

    const diagnoses = []
    encounters.forEach(encounter => {
      if (encounter.Diagnoses && encounter.Diagnoses.length > 0) {
        encounter.Diagnoses.forEach(dx => {
          diagnoses.push({
            encounter_id: encounter.id,
            encounter_date: encounter.started_at,
            diagnosis_code: dx.code,
            diagnosis_description: dx.description,
            is_primary: dx.is_primary
          })
        })
      }
    })

    // Format response
    const formattedPrescriptions = prescriptions.map(pres => ({
      id: pres.id,
      created_at: pres.created_at,
      note: pres.note,
      encounter: pres.Encounter ? {
        id: pres.Encounter.id,
        started_at: pres.Encounter.started_at,
        ended_at: pres.Encounter.ended_at,
        summary: pres.Encounter.summary,
        diagnoses: pres.Encounter.Diagnoses || [],
        appointment: pres.Encounter.Appointment ? {
          id: pres.Encounter.Appointment.id,
          slot: pres.Encounter.Appointment.AppointmentSlot ? {
            start_at: pres.Encounter.Appointment.AppointmentSlot.start_at,
            end_at: pres.Encounter.Appointment.AppointmentSlot.end_at,
            doctor: pres.Encounter.Appointment.AppointmentSlot.Doctor?.Profile?.full_name,
            room: pres.Encounter.Appointment.AppointmentSlot.Room?.name
          } : null
        } : null
      } : null,
      doctor: pres.Doctor ? {
        id: pres.Doctor.id,
        name: pres.Doctor.Profile?.full_name
      } : null,
      items: pres.PrescriptionItems ? pres.PrescriptionItems.map(item => ({
        id: item.id,
        medication: {
          id: item.Medication.id,
          name: item.Medication.name,
          unit: item.Medication.unit
        },
        dosage: item.dosage,
        frequency: item.frequency,
        duration_days: item.duration_days,
        quantity: item.quantity,
        unit_price: item.unit_price,
        amount: item.amount
      })) : []
    }))

    res.json({
      patient: {
        id: patient.id,
        profile: patient.Profile
      },
      prescriptions: formattedPrescriptions,
      diagnoses: diagnoses,
      summary: {
        total_prescriptions: prescriptions.length,
        total_encounters: encounters.length,
        recent_prescriptions: formattedPrescriptions.slice(0, 5) // 5 đơn gần nhất
      }
    })
  } catch (err) {
    console.error('getPatientPrescriptionHistory error:', err)
    res.status(500).json({ message: err.message })
  }
}


