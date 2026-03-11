const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authenticateAdmin } = require('../middlewares/adminMiddleware');
const healthPackageController = require('../controllers/healthPackageController');

// Get all health packages (public or authenticated)
router.get('/', healthPackageController.getAllHealthPackages);

// Get active health packages (public or authenticated) - MUST be before /:id
router.get('/active', healthPackageController.getActiveHealthPackages);

// Get health package by ID (public or authenticated)
router.get('/:id', healthPackageController.getHealthPackageById);

// Create health package (admin only)
router.post('/', authenticateToken, authenticateAdmin, healthPackageController.createHealthPackage);

// Update health package (admin only)
router.put('/:id', authenticateToken, authenticateAdmin, healthPackageController.updateHealthPackage);

// Delete health package (admin only)
router.delete('/:id', authenticateToken, authenticateAdmin, healthPackageController.deleteHealthPackage);

// Deactivate health package (admin only)
router.patch('/:id/deactivate', authenticateToken, authenticateAdmin, healthPackageController.deactivateHealthPackage);

module.exports = router;

