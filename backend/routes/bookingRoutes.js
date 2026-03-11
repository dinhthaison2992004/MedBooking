const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const { authenticateStaffOrAdmin } = require('../middlewares/adminMiddleware')
const bookingController = require('../controllers/bookingController')

// Quick book with insurance (require auth to link to user's profile)
router.post('/quick/insurance', authenticateToken, bookingController.quickBookWithInsurance)

// Book appointment with Sepay payment
router.post('/sepay', authenticateToken, bookingController.bookAppointmentWithSepay)

// PHẦN 1 - Quy trình 2: Nhân viên đặt lịch thay bệnh nhân
router.post('/staff/book', authenticateToken, authenticateStaffOrAdmin, bookingController.staffBookForPatient)
router.get('/staff/find-patient', authenticateToken, authenticateStaffOrAdmin, bookingController.findPatientByPhoneOrNationalId)

// Book package (lab or health) - PHẢI đặt TRƯỚC route /:id
router.post('/package', authenticateToken, bookingController.bookPackage)

// Book package with Sepay payment
router.post('/package/sepay', authenticateToken, bookingController.bookPackageWithSepay)

// List package bookings for current user - PHẢI đặt TRƯỚC route /:id
router.get('/package', authenticateToken, bookingController.listPackageBookings)

// Get package booking by ID - đổi route để tránh conflict với /package
router.get('/package/booking/:id', authenticateToken, bookingController.getPackageBooking)

// Staff/Admin: List all package bookings
router.get('/package/all', authenticateToken, authenticateStaffOrAdmin, bookingController.listAllPackageBookings)

// Staff/Admin: Update package booking status
router.patch('/package/booking/:id/status', authenticateToken, authenticateStaffOrAdmin, bookingController.updatePackageBookingStatus)

// Cancel appointment (patient or staff/admin)
router.post('/:id/cancel', authenticateToken, bookingController.cancelAppointment)

// Staff/Admin confirm manual refund
router.post('/:id/refund-confirm', authenticateToken, authenticateStaffOrAdmin, bookingController.confirmManualRefund)

// Staff/Admin reject cancel request
router.post('/:id/refund-reject', authenticateToken, authenticateStaffOrAdmin, bookingController.rejectCancelRequest)

// Generic routes - PHẢI đặt SAU các route cụ thể
router.get('/:id', authenticateToken, bookingController.getAppointment)
router.get('/', authenticateToken, bookingController.listAppointments)
router.patch('/:id/status', authenticateToken, authenticateStaffOrAdmin, bookingController.updateStatus)

module.exports = router


