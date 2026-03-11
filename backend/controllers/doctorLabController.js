const { Op } = require('sequelize')
const { LabOrder, LabPackage, Encounter, Patient, Profile, Doctor } = require('../models')

async function resolveDoctorId(userId) {
  const profile = await Profile.findOne({ where: { user_id: userId } })
  if (!profile) return null
  const doctor = await Doctor.findOne({ where: { profile_id: profile.id } })
  return doctor?.id || null
}

// POST /api/doctor/encounters/:encounterId/lab-orders
exports.createLabOrder = async (req, res) => {
  try {
    const userId = req.user?.id; if (!userId) return res.status(401).json({ message: 'Unauthorized' })
    const doctorId = await resolveDoctorId(userId); if (!doctorId) return res.status(404).json({ message: 'Doctor not found' })

    const { encounterId } = req.params
    const encounter = await Encounter.findByPk(encounterId)
    if (!encounter) return res.status(404).json({ message: 'Encounter not found' })

    const { package_id, test_name, notes } = req.body
    let finalTestName = test_name
    let testCode = 'CUSTOM'
    if (package_id) {
      const pkg = await LabPackage.findByPk(package_id)
      if (!pkg) return res.status(404).json({ message: 'Lab package not found' })
      finalTestName = finalTestName || pkg.name
      testCode = pkg.code || testCode
    }
    if (!finalTestName) return res.status(400).json({ message: 'test_name or package_id is required' })

    const order = await LabOrder.create({
      encounter_id: encounter.id,
      test_code: testCode,
      test_name: finalTestName,
      status: 'ordered',
      ordered_at: new Date()
    })

    res.status(201).json(order)
  } catch (e) {
    res.status(500).json({ message: e.message })
  }
}


