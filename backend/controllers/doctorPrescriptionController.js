const { sequelize } = require('../config/database')
const { Op } = require('sequelize')
const Profile = require('../models/Profile')
const Doctor = require('../models/Doctor')
const Patient = require('../models/Patient')
const Prescription = require('../models/Prescription')
const PrescriptionItem = require('../models/PrescriptionItem')
const Medication = require('../models/Medication')

async function resolveDoctorId(userId) {
  const profile = await Profile.findOne({ where: { user_id: userId } })
  if (!profile) return null
  const doctor = await Doctor.findOne({ where: { profile_id: profile.id } })
  return doctor?.id || null
}

exports.listMedications = async (req, res) => {
  try {
    const rows = await Medication.findAll({ where: { stock_quantity: { [Op.gt]: 0 }, is_active: true }, order: [['name','ASC']] })
    res.json(rows)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}

exports.createPrescription = async (req, res) => {
  const t = await sequelize.transaction()
  try {
    const userId = req.user?.id; if (!userId) { await t.rollback(); return res.status(401).json({ message: 'Unauthorized' }) }
    const doctorId = await resolveDoctorId(userId); if (!doctorId) { await t.rollback(); return res.status(404).json({ message: 'Doctor not found' }) }

    const { encounter_id, patient_id, note, items } = req.body
    if (!encounter_id || !patient_id || !Array.isArray(items) || items.length === 0) {
      await t.rollback(); return res.status(400).json({ message: 'Missing encounter_id, patient_id or items' })
    }

    const prescription = await Prescription.create({ encounter_id, doctor_id: doctorId, patient_id, note }, { transaction: t })

    for (const it of items) {
      const med = await Medication.findByPk(it.medication_id, { transaction: t, lock: t.LOCK.UPDATE })
      if (!med) { await t.rollback(); return res.status(404).json({ message: 'Medication not found' }) }
      const quantity = Number(it.quantity) || 0
      if (quantity <= 0) { await t.rollback(); return res.status(400).json({ message: 'Invalid quantity' }) }
      if (med.stock_quantity !== null && med.stock_quantity < quantity) {
        await t.rollback(); return res.status(400).json({ message: `Not enough stock for ${med.name}` })
      }

      const unit_price = it.unit_price !== undefined ? Number(it.unit_price) : Number(med.unit_price || 0)
      await PrescriptionItem.create({
        prescription_id: prescription.id,
        medication_id: med.id,
        dosage: it.dosage || '',
        frequency: it.frequency || '',
        time_of_day: it.time_of_day || null, // Array of 'morning', 'afternoon', 'evening'
        duration_days: Number(it.duration_days) || 0,
        quantity,
        unit_price
      }, { transaction: t })

      if (med.stock_quantity !== null) {
        await med.update({ stock_quantity: med.stock_quantity - quantity }, { transaction: t })
      }
    }

    await t.commit()
    const created = await Prescription.findByPk(prescription.id, { include: [{ model: PrescriptionItem, include: [Medication] }] })
    res.status(201).json(created)
  } catch (e) {
    await t.rollback()
    res.status(500).json({ message: e.message })
  }
}


