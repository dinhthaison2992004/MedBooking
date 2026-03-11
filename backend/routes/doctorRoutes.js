const express = require('express');
const router = express.Router();
const { authenticateToken, authenticateAdmin } = require('../middlewares/authMiddleware');
const doctorController = require('../controllers/doctorController');

// Tạo bác sĩ (Admin)
router.post('/', authenticateToken, authenticateAdmin, doctorController.createDoctor);

// Lấy tất cả bác sĩ (Admin)
router.get('/', authenticateToken, authenticateAdmin, doctorController.getAllDoctors);

// Danh sách bác sĩ (public) cho bệnh nhân xem/đặt lịch
router.get('/public/list', doctorController.publicListDoctors);

// Lấy bác sĩ theo ID (Admin)
router.get('/:id', authenticateToken, authenticateAdmin, doctorController.getDoctorById);

// Cập nhật bác sĩ (Admin)
router.put('/:id', authenticateToken, authenticateAdmin, doctorController.updateDoctor);

// Xoá bác sĩ (Admin)
router.delete('/:id', authenticateToken, authenticateAdmin, doctorController.deleteDoctor);

module.exports = router;
