const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Chat = sequelize.define('Chat', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    senderId: {
        type: DataTypes.INTEGER,
        allowNull: true // Null if guest
    },
    senderRole: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'user' // 'user', 'staff', 'guest'
    },
    receiverId: {
        type: DataTypes.INTEGER,
        allowNull: true // Null if broadcast or broadcasting to staff group
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    sessionId: {
        type: DataTypes.STRING,
        allowNull: true // For identifying guests
    },
    type: {
        type: DataTypes.STRING,
        defaultValue: 'text' // text, image, file
    }
}, {
    timestamps: true
});

module.exports = Chat;
