const jwt = require('jsonwebtoken');
const { User } = require('../models');
require('dotenv').config();

// Xác thực token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ message: 'No token provided' });

  const token = authHeader.split(' ')[1]; // Bearer <token>
  if (!token) return res.status(401).json({ message: 'Invalid token format' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
};

// Xác thực admin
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

// Allow STAFF or ADMIN
const authenticateStaffOrAdmin = async (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'No user info in request' });
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role !== 'ADMIN' && user.role !== 'STAFF') {
      return res.status(403).json({ message: 'Require staff or admin role' });
    }
    next();
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}

module.exports = { authenticateToken, authenticateAdmin, authenticateStaffOrAdmin };
