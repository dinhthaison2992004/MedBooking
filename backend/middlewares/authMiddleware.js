// backend/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const { User } = require('../models');
require('dotenv').config();

const DEBUG_AUTH = process.env.DEBUG_AUTH === 'true'

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    console.error('❌ No authorization header')
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1]; // Bearer <token>
  if (!token) {
    console.error('❌ Invalid token format')
    return res.status(401).json({ message: 'Invalid token format' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // lưu thông tin user vào req
    if (DEBUG_AUTH) {
      console.log('✅ Token verified, user:', { id: decoded.id, role: decoded.role })
    }
    next();
  } catch (err) {
    console.error('❌ Token verification failed:', err.message)
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

const authenticateAdmin = async (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'No user info in request' });

  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Check single role string field
    if (user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Require admin role' });
    }

    next();
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

module.exports = { authenticateToken, authenticateAdmin };
