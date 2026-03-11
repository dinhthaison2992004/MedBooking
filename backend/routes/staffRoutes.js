const express = require('express');
const router = express.Router();
const controller = require('../controllers/staffController');
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authenticateStaffOrAdmin } = require('../middlewares/adminMiddleware');

// All staff routes require authentication and STAFF or ADMIN role
router.use(authenticateToken);
router.use(authenticateStaffOrAdmin);

// Dashboard stats
router.get('/dashboard/today-stats', controller.getTodayStats);
router.get('/dashboard/follow-ups', controller.getAllFollowUps);

module.exports = router;

