const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const controller = require('../controllers/doctorPatientController')

// Get patient medical record for doctor
router.get('/:patientId/record', authenticateToken, controller.getMedicalRecord)

// Create encounter for a patient (doctor only via auth)
router.post('/:patientId/encounters', authenticateToken, controller.createEncounter)

// PHẦN 2 - Quy trình 1: Bác sĩ xem lịch sử đơn thuốc
router.get('/:patientId/prescriptions', authenticateToken, controller.getPatientPrescriptionHistory)

module.exports = router


