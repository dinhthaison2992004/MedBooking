const express = require('express')
const router = express.Router()
const { authenticateToken, authenticateAdmin } = require('../middlewares/authMiddleware')
const roomController = require('../controllers/roomController')

router.get('/', authenticateToken, authenticateAdmin, roomController.list)
router.get('/:id', authenticateToken, authenticateAdmin, roomController.get)
router.post('/', authenticateToken, authenticateAdmin, roomController.create)
router.put('/:id', authenticateToken, authenticateAdmin, roomController.update)
router.delete('/:id', authenticateToken, authenticateAdmin, roomController.remove)

module.exports = router


