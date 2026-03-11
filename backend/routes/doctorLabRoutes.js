const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const ctrl = require('../controllers/doctorLabController')
const patientCtrl = require('../controllers/doctorPatientController')

router.post('/encounters/:encounterId/lab-orders', authenticateToken, ctrl.createLabOrder)

// Add diagnosis under encounters for doctor
router.post('/encounters/:encounterId/diagnoses', authenticateToken, patientCtrl.addDiagnosis)

// Complete encounter (mark finished for billing)
router.patch('/encounters/:encounterId/complete', authenticateToken, patientCtrl.completeEncounter)
// Update encounter summary (kết luận)
router.patch('/encounters/:encounterId/summary', authenticateToken, patientCtrl.updateSummary)

module.exports = router



