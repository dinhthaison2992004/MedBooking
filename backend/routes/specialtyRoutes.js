const express = require('express');
const router = express.Router();
const { authenticateToken, authenticateAdmin } = require('../middlewares/authMiddleware'); // đảm bảo folder đúng
const specialtyController = require('../controllers/specialtyController');

// Public: Get all specialties (for doctor profile)
router.get('/public', specialtyController.getAllSpecialties);
// Admin CRUD Specialty
router.post('/', authenticateToken, authenticateAdmin, specialtyController.createSpecialty);
router.get('/', authenticateToken, authenticateAdmin, specialtyController.getAllSpecialties);
router.get('/:id', authenticateToken, authenticateAdmin, specialtyController.getSpecialtyById);
router.put('/:id', authenticateToken, authenticateAdmin, specialtyController.updateSpecialty);
router.delete('/:id', authenticateToken, authenticateAdmin, specialtyController.deleteSpecialty);

module.exports = router;
