const express = require('express')
const router = express.Router()
const billingController = require('../controllers/billingController')

// Webhook từ Sepay (không cần authentication, chỉ verify signature)
// Route này match với URL trên Sepay: /api/sepay/webhook
router.post('/webhook', billingController.handleSepayWebhook)

module.exports = router

