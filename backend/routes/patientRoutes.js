// routes/patientRoutes.js
const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');
const { authenticateToken } = require('../middlewares/authMiddleware');

// GET /api/patients/profile - Lấy profile của bệnh nhân hiện tại
router.get('/profile', authenticateToken, patientController.getProfile);

// PUT /api/patients/profile - Cập nhật profile của bệnh nhân hiện tại
router.put('/profile', authenticateToken, patientController.updateProfile);

// PHẦN 2 - Quy trình 2: Bệnh nhân xem lịch sử đơn thuốc
router.get('/prescriptions/history', authenticateToken, patientController.getPrescriptionHistory);
router.get('/prescriptions/:prescriptionId', authenticateToken, patientController.getPrescriptionDetail);

module.exports = router;


