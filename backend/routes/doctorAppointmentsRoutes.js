const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const controller = require('../controllers/doctorAppointmentsController');

router.get('/today', authenticateToken, controller.getToday);
router.get('/week', authenticateToken, controller.getWeek);
router.get('/all', authenticateToken, controller.getAll);
router.patch('/:id/status', authenticateToken, controller.updateStatus);

module.exports = router;
