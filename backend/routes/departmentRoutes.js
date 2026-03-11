// routes/departmentRoutes.js
const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');

// Middleware xác thực token và admin
const { authenticateToken, authenticateAdmin } = require('../middlewares/authMiddleware');

// CREATE: Tạo khoa (chỉ admin)
router.post('/', authenticateToken, authenticateAdmin, departmentController.createDepartment);

// READ: Lấy tất cả khoa
router.get('/', departmentController.getAllDepartments);

// READ: Lấy khoa theo id
router.get('/:id', departmentController.getDepartmentById);

// UPDATE: Cập nhật khoa (chỉ admin)
router.put('/:id', authenticateToken, authenticateAdmin, departmentController.updateDepartment);

// DELETE: Xoá khoa (chỉ admin)
router.delete('/:id', authenticateToken, authenticateAdmin, departmentController.deleteDepartment);

module.exports = router;
