const express = require('express')
const router = express.Router()
const notificationController = require('../controllers/notificationController')
const { authenticateToken } = require('../middlewares/authMiddleware')

// Lấy danh sách thông báo của user
router.get('/', authenticateToken, notificationController.getUserNotifications)

// Đánh dấu thông báo đã đọc
router.patch('/:id/read', authenticateToken, notificationController.markAsRead)

// Đánh dấu tất cả thông báo đã đọc
router.patch('/read-all', authenticateToken, notificationController.markAllAsRead)

// Xóa thông báo
router.delete('/:id', authenticateToken, notificationController.deleteNotification)

module.exports = router

