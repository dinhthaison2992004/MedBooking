const express = require('express');
const router = express.Router();
const controller = require('../controllers/newsCategoryController');
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authenticateAdmin } = require('../middlewares/adminMiddleware');

// Tất cả routes yêu cầu admin
router.use(authenticateToken);
router.use(authenticateAdmin);

router.post('/', controller.create);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.put('/:id', controller.update);
router.delete('/:id', controller.delete);

module.exports = router;





