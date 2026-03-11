const express = require('express')
const router = express.Router()
const { authenticateToken } = require('../middlewares/authMiddleware')
const { authenticateAdmin } = require('../middlewares/adminMiddleware')
const ctrl = require('../controllers/medicationController')

// public list (can be filtered by in_stock or is_active)
router.get('/', ctrl.list)
router.get('/:id', ctrl.get)

// admin ops
router.post('/', authenticateToken, authenticateAdmin, ctrl.create)
router.put('/:id', authenticateToken, authenticateAdmin, ctrl.update)
router.delete('/:id', authenticateToken, authenticateAdmin, ctrl.remove)

module.exports = router


