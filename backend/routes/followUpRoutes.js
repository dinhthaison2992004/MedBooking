const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const { authenticateStaffOrAdmin } = require('../middlewares/adminMiddleware')
const controller = require('../controllers/followUpController')

// PHẦN 3 - Quy trình 1: Bác sĩ tạo lịch hẹn tái khám
router.post('/', authenticateToken, controller.createFollowUp)

// PHẦN 3 - Quy trình 2: Nhân viên xác nhận bệnh nhân đến tái khám
router.patch('/:id/confirm', authenticateToken, authenticateStaffOrAdmin, controller.confirmFollowUp)

// PHẦN 3 - Nhân viên xem danh sách follow-up cần xác nhận
router.get('/pending', authenticateToken, authenticateStaffOrAdmin, controller.getPendingFollowUps)

// PHẦN 3 - Bác sĩ xem danh sách follow-up của mình
router.get('/doctor', authenticateToken, controller.getDoctorFollowUps)

// PHẦN 3 - Bệnh nhân xem danh sách follow-up của mình
router.get('/patient', authenticateToken, controller.getPatientFollowUps)

// PHẦN 3 - Bác sĩ đánh dấu follow-up đã hoàn thành
router.patch('/:id/complete', authenticateToken, controller.completeFollowUp)

module.exports = router

