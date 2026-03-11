const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const ctrl = require('../controllers/doctorPrescriptionController')

// doctor authenticated
router.use(authenticateToken)

router.get('/medications', ctrl.listMedications)
router.post('/prescriptions', ctrl.createPrescription)

module.exports = router


