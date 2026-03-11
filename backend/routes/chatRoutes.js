const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');

router.get('/history', chatController.getChatHistory);
router.get('/conversations', chatController.getConversations);
router.post('/read', chatController.markAsRead);

module.exports = router;
