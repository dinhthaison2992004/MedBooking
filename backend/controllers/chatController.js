const Chat = require('../models/Chat');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');

exports.getChatHistory = async (req, res) => {
    try {
        const { sessionId } = req.query;
        if (!sessionId) {
            return res.status(400).json({ error: 'Session ID is required' });
        }

        const chats = await Chat.findAll({
            where: { sessionId },
            order: [['createdAt', 'ASC']]
        });

        res.json(chats);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

exports.getConversations = async (req, res) => {
    try {
        const Profile = require('../models/Profile'); // Import Profile

        const chats = await Chat.findAll({
            attributes: [
                'sessionId',
                [sequelize.fn('MAX', sequelize.col('createdAt')), 'lastMessageTime']
            ],
            group: ['sessionId'],
            order: [[sequelize.literal('"lastMessageTime"'), 'DESC']]
        });

        // Fetch details for each conversation
        const result = await Promise.all(chats.map(async (conv) => {
            const sessionId = conv.sessionId;
            const lastMessageTime = conv.getDataValue('lastMessageTime');

            const lastMsg = await Chat.findOne({
                where: { sessionId: sessionId, createdAt: lastMessageTime }
            });

            // Find if there is any user info associated with this session
            // We look for any message in this session that has a senderId
            const userMsg = await Chat.findOne({
                where: {
                    sessionId: sessionId,
                    senderId: { [Op.ne]: null }
                }
            });

            let userName = null;
            if (userMsg && userMsg.senderId) {
                const profile = await Profile.findOne({ where: { user_id: userMsg.senderId } });
                if (profile) {
                    userName = profile.full_name;
                }
            }

            // Count unread messages from user/guest
            const unreadCount = await Chat.count({
                where: {
                    sessionId: sessionId,
                    isRead: false,
                    senderRole: { [Op.ne]: 'staff' } // Only count messages FROM user
                }
            });

            return {
                sessionId: sessionId,
                userName: userName || sessionId, // Fallback to sessionId if no name
                lastMessage: lastMsg ? lastMsg.message : '',
                lastMessageTime: lastMsg ? lastMsg.createdAt : null,
                isRead: unreadCount === 0, // Conversation is "read" if no unread messages
                unreadCount: unreadCount
            };
        }));

        // Merge conversations by userName (if available, and not a sessionId)
        const uniqueConversations = new Map();

        result.forEach(conv => {
            const key = (conv.userName && !conv.userName.startsWith('guest_')) ? conv.userName : conv.sessionId;

            if (uniqueConversations.has(key)) {
                // Merge logic:
                // 1. Update lastMessageTime if this one is newer
                // 2. Add unreadCount
                // 3. Update lastMessage if this one is newer
                const existing = uniqueConversations.get(key);
                const isNewer = new Date(conv.lastMessageTime) > new Date(existing.lastMessageTime);

                if (isNewer) {
                    existing.lastMessage = conv.lastMessage;
                    existing.lastMessageTime = conv.lastMessageTime;
                }
                existing.unreadCount += conv.unreadCount;
                existing.isRead = existing.unreadCount === 0;

            } else {
                uniqueConversations.set(key, conv);
            }
        });

        const finalResult = Array.from(uniqueConversations.values());

        // Label guests
        finalResult.forEach(c => {
            if (!c.userName || c.userName.startsWith('guest_') || c.userName.startsWith('user_')) {
                c.userName = "Khách vãng lai";
            }
        });

        // Sort: Unread first (unreadCount > 0), then by lastMessageTime DESC
        finalResult.sort((a, b) => {
            // Priority 1: Unread status (higher unreadCount comes first)
            const aUnread = a.unreadCount > 0;
            const bUnread = b.unreadCount > 0;

            if (aUnread && !bUnread) return -1;
            if (!aUnread && bUnread) return 1;

            // Priority 2: Latest message time (descending)
            return new Date(b.lastMessageTime) - new Date(a.lastMessageTime);
        });

        res.json(finalResult);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};

exports.markAsRead = async (req, res) => {
    try {
        const { sessionId } = req.body;
        if (!sessionId) {
            return res.status(400).json({ error: 'Session ID is required' });
        }

        await Chat.update(
            { isRead: true },
            {
                where: {
                    sessionId: sessionId,
                    senderRole: { [Op.ne]: 'staff' },
                    isRead: false
                }
            }
        );

        res.json({ message: 'Marked as read' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};
