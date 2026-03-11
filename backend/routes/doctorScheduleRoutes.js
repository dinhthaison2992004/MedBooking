const express = require('express');
const router = express.Router();
const { authenticateToken, authenticateAdmin } = require('../middlewares/authMiddleware');
const scheduleController = require('../controllers/doctorScheduleController');

// Đăng ký lịch làm việc tuần tiếp theo (Doctor)
router.post('/register-weekly', authenticateToken, scheduleController.registerWeeklySchedule);

// Lấy lịch làm việc của bác sĩ hiện tại (Doctor)
router.get('/my-schedules', authenticateToken, scheduleController.getMySchedules);

// Cập nhật hoặc xóa một ngày trong lịch (Doctor)
router.put('/:id', authenticateToken, scheduleController.updateSchedule);

// Lấy danh sách phòng khám (Ai cũng có thể xem)
router.get('/rooms', authenticateToken, scheduleController.getRooms);

// Doctor submit schedule request
router.post('/requests', authenticateToken, scheduleController.submitScheduleRequest);
router.get('/requests/mine', authenticateToken, scheduleController.getMyScheduleRequests);

// Admin list/review schedule requests
router.get('/requests', authenticateToken, authenticateAdmin, scheduleController.listScheduleRequests);
router.post('/requests/:id/review', authenticateToken, authenticateAdmin, scheduleController.reviewScheduleRequest);

// Admin create schedule week for a doctor
router.post('/admin/doctors/:doctorId/schedules', authenticateToken, authenticateAdmin, scheduleController.adminCreateScheduleWeek);
router.get('/admin/doctors/:doctorId/schedules', authenticateToken, authenticateAdmin, scheduleController.adminGetDoctorSchedules);
router.get('/admin/doctors/:doctorId/slots', authenticateToken, authenticateAdmin, scheduleController.adminGetDoctorSlots);

// Slots cho bệnh nhân xem để đặt lịch - PUBLIC (không cần đăng nhập)
router.get('/public/doctors/:doctorId/slots', scheduleController.publicGetDoctorSlots);
// Danh sách bác sĩ có lịch trong khoảng ngày - CHO PHÉP XEM PUBLIC (không cần đăng nhập)
router.get('/public/available-doctors', scheduleController.publicAvailableDoctors);

// Doctor appointments
router.get('/doctors/:doctorId/appointments', authenticateToken, scheduleController.getMyAppointments);

module.exports = router;

