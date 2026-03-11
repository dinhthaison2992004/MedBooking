const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authenticateAdmin } = require('../middlewares/adminMiddleware');
const labPackageController = require('../controllers/labPackageController');

// Get all lab packages (public or authenticated)
router.get('/', labPackageController.getAllLabPackages);

// Get active lab packages (public or authenticated) - MUST be before /:id
router.get('/active', labPackageController.getActiveLabPackages);

// Get lab package by ID (public or authenticated)
router.get('/:id', labPackageController.getLabPackageById);

// Create lab package (admin only)
router.post('/', authenticateToken, authenticateAdmin, labPackageController.createLabPackage);

// Update lab package (admin only)
router.put('/:id', authenticateToken, authenticateAdmin, labPackageController.updateLabPackage);

// Delete lab package (admin only)
router.delete('/:id', authenticateToken, authenticateAdmin, labPackageController.deleteLabPackage);

// Deactivate lab package (admin only)
router.patch('/:id/deactivate', authenticateToken, authenticateAdmin, labPackageController.deactivateLabPackage);

module.exports = router;

