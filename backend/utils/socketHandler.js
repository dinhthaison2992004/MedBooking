const Chat = require('../models/Chat');

module.exports = (io) => {
    io.on('connection', (socket) => {
        console.log('User connected:', socket.id);

        // Helper to check staff status
        const getStaffOnline = () => {
            const staffRoom = io.sockets.adapter.rooms.get('staff_room');
            return staffRoom && staffRoom.size > 0 ? true : false;
        };

        // Notify everyone about staff status change
        const broadcastStaffStatus = () => {
            const isOnline = getStaffOnline();
            io.emit('staff_status', { online: isOnline });
            console.log("Staff Status Broadcast:", isOnline ? "ONLINE" : "OFFLINE");
        };

        // Join a specific room (based on sessionId or userId)
        socket.on('join_chat', (room) => {
            socket.join(room);
            console.log(`User with ID: ${socket.id} joined room: ${room}`);

            // Send current staff status to the joining user
            socket.emit('staff_status', { online: getStaffOnline() });
        });

        // Handle sending messages
        socket.on('send_message', async (data) => {
            // Data expected: { senderId, senderRole, message, sessionId, type }

            try {
                // Save to database
                const newChat = await Chat.create({
                    senderId: data.senderId || null,
                    senderRole: data.senderRole,
                    sessionId: data.sessionId,
                    message: data.message,
                    type: data.type || 'text',
                    isRead: false
                });

                const messageData = {
                    ...data,
                    createdAt: newChat.createdAt
                };

                // If sender is guest/user, send to 'staff_room' and specific session room
                if (data.senderRole === 'user' || data.senderRole === 'guest') {
                    // Emit to the user's room (for confirmation/echo if needed)
                    socket.to(data.sessionId).emit('receive_message', messageData);
                    // Emit to staff
                    io.to('staff_room').emit('receive_message', messageData);
                }
                // If sender is staff, send to specific session room
                else if (data.senderRole === 'staff') {
                    io.to(data.sessionId).emit('receive_message', messageData);
                    // Also echo back to staff room so other staffs can see
                    socket.to('staff_room').emit('receive_message', messageData);
                }

                // Auto-reply logic for FAQs
                if (data.senderRole === 'user' || data.senderRole === 'guest') {
                    // Check if message matches an active FAQ
                    const FAQ = require('../models/FAQ');
                    const faq = await FAQ.findOne({ where: { question: data.message, isActive: true } });

                    if (faq) {
                        console.log("Auto-replying to FAQ:", faq.question);

                        // Create Bot Response
                        const botChat = await Chat.create({
                            senderId: null, // Bot has no ID
                            senderRole: 'bot', // New role
                            sessionId: data.sessionId,
                            message: faq.answer,
                            type: 'text',
                            isRead: true // Bot messages are read by default? Or leave false for user to see? Actually 'isRead' status usually refers to STAFF reading it. Bot msg doesn't need staff attention? 
                            // Let's set isRead: true so it doesn't clutter staff dashboard as unread.
                        });

                        const botMessageData = {
                            senderId: null,
                            senderRole: 'bot',
                            message: faq.answer,
                            sessionId: data.sessionId,
                            type: 'text',
                            createdAt: botChat.createdAt
                        };

                        // Send back to user immediately
                        io.to(data.sessionId).emit('receive_message', botMessageData);

                        // Also notify staff (optional, but good for history)
                        io.to('staff_room').emit('receive_message', botMessageData);
                    }
                }
            } catch (error) {
                console.error("Error saving chat:", error);
            }
        });

        // Staff joining the staff room to listen to all chats
        socket.on('join_staff_room', () => {
            socket.join('staff_room');
            console.log(`Staff joined staff_room`);
            broadcastStaffStatus();
        });

        socket.on('disconnect', () => {
            console.log('User disconnected', socket.id);
            // Check if staff status changed (wait a bit for room update if needed, but usually immediate)
            // Actually, in 'disconnect', the socket might already be out of the room list in adapter?
            // Let's defer slightly to ensure adapter is updated
            setTimeout(() => {
                broadcastStaffStatus();
            }, 100);
        });
    });
};
