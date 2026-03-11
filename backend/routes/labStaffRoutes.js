const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const { authenticateStaffOrAdmin } = require('../middlewares/adminMiddleware')
const ctrl = require('../controllers/labStaffController')

router.use(authenticateToken, authenticateStaffOrAdmin)

router.get('/orders', ctrl.listOrders)
router.patch('/orders/:id/status', ctrl.updateStatus)
router.post('/orders/:id/results', ctrl.saveResult)

module.exports = router



