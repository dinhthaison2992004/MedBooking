const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const { authenticateStaffOrAdmin } = require('../middlewares/adminMiddleware')
const ctrl = require('../controllers/billingController')

// Staff or Admin only
router.use(authenticateToken, authenticateStaffOrAdmin)

router.get('/encounters/waiting-payment', ctrl.getWaitingPaymentEncounters)
router.post('/invoices', ctrl.createInvoice)
router.get('/invoices/:id', ctrl.getInvoice)
router.post('/invoices/:id/generate-qr', ctrl.generateQRCode) // Tạo QR code cho Sepay
router.post('/payments', ctrl.createPayment)

// Webhook từ Sepay (không cần authentication vì có signature verification)
router.post('/webhook/sepay', ctrl.handleSepayWebhook)

module.exports = router

