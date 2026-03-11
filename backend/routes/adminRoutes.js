// routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Role = require('../models/Role');
const Profile = require('../models/Profile');
const LabPackage = require('../models/LabPackage');
const Appointment = require('../models/Appointment');
const AppointmentSlot = require('../models/AppointmentSlot');
const Payment = require('../models/Payment');
const { Op } = require('sequelize');
const { Sequelize } = require('sequelize');

// Middleware to check if user is admin
const requireAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const user = await User.findByPk(decoded.id);
    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Apply admin middleware to all routes
router.use(requireAdmin);

// GET /api/admin/dashboard - Get dashboard statistics
router.get('/dashboard', async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalDoctors = await User.count({ where: { role: 'DOCTOR' } });
    const totalPatients = await User.count({ where: { role: 'PATIENT' } });
    const totalStaff = await User.count({ where: { role: 'STAFF' } });
    const activeUsers = await User.count({ where: { is_active: true } });
    const totalLabPackages = await LabPackage.count();
    const activeLabPackages = await LabPackage.count({ where: { is_active: true } });

    const recentUsers = await User.findAll({
      limit: 5,
      order: [['created_at', 'DESC']],
      include: [{
        model: Profile,
        as: 'profile',
        attributes: ['full_name']
      }]
    });

    res.json({
      stats: {
        totalUsers,
        totalDoctors,
        totalPatients,
        totalStaff,
        activeUsers,
        totalLabPackages,
        activeLabPackages
      },
      recentUsers: recentUsers.map(user => ({
        id: user.id,
        email: user.email,
        role: user.role,
        is_active: user.is_active,
        created_at: user.created_at,
        name: user.profile?.full_name || 'No name'
      }))
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/statistics/revenue - Get revenue statistics by month/year
router.get('/statistics/revenue', async (req, res) => {
  try {
    const { type = 'month', year } = req.query; // type: 'month' or 'year'
    const currentYear = year ? parseInt(year) : new Date().getFullYear();
    
    let whereClause = {
      method: 'sepay',
      status: 'success'
    };
    
    if (type === 'year') {
      // Thống kê theo năm (theo tháng trong năm) dựa trên thời gian thanh toán (paid_at)
      whereClause.paid_at = {
        [Op.gte]: new Date(`${currentYear}-01-01`),
        [Op.lt]: new Date(`${currentYear + 1}-01-01`)
      };
    } else {
      // Thống kê theo tháng (theo ngày trong tháng)
      const currentMonth = req.query.month ? parseInt(req.query.month) : new Date().getMonth() + 1;
      const startDate = new Date(`${currentYear}-${String(currentMonth).padStart(2, '0')}-01`);
      const endDate = new Date(currentYear, currentMonth, 0);
      endDate.setHours(23, 59, 59, 999);
      
      whereClause.paid_at = {
        [Op.gte]: startDate,
        [Op.lte]: endDate
      };
    }
    
    // Lấy tất cả payment Sepay đã thành công và xử lý trong JavaScript
    const payments = await Payment.findAll({
      where: whereClause,
      attributes: ['amount', 'paid_at'],
      raw: true
    });
    
    // Nhóm dữ liệu theo period (ngày hoặc tháng) từ paid_at
    const groupedData = {};
    
    payments.forEach(pmt => {
      const date = pmt.paid_at ? new Date(pmt.paid_at) : null;
      if (!date) return;
      let period;
      
      if (type === 'year') {
        period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      } else {
        period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      }
      
      if (!groupedData[period]) {
        groupedData[period] = { count: 0, revenue: 0 };
      }
      
      groupedData[period].count++;
      const amount = Number(pmt.amount || 0);
      groupedData[period].revenue += amount;
    });
    
    // Chuyển đổi thành array và tính tổng
    let totalRevenue = 0;
    let totalCount = 0;
    
    const data = Object.keys(groupedData)
      .sort()
      .map(period => {
        const item = groupedData[period];
        totalRevenue += item.revenue;
        totalCount += item.count;
        
        return {
          period,
          revenue: item.revenue,
          count: item.count,
          revenueFormatted: new Intl.NumberFormat('vi-VN').format(item.revenue)
        };
      });
    
    // Nếu type là month, fill đầy đủ các ngày trong tháng
    if (type === 'month') {
      const currentMonth = req.query.month ? parseInt(req.query.month) : new Date().getMonth() + 1;
      const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
      const filledData = [];
      
      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const existing = data.find(d => d.period === dateStr);
        filledData.push(existing || {
          period: dateStr,
          revenue: 0,
          count: 0,
          revenueFormatted: '0'
        });
      }
      
      res.json({
        type: 'month',
        year: currentYear,
        month: currentMonth,
        data: filledData,
        totalRevenue,
        totalCount,
        totalRevenueFormatted: new Intl.NumberFormat('vi-VN').format(totalRevenue)
      });
    } else {
      // Nếu type là year, fill đầy đủ các tháng trong năm
      const filledData = [];
      for (let month = 1; month <= 12; month++) {
        const monthStr = `${currentYear}-${String(month).padStart(2, '0')}`;
        const existing = data.find(d => d.period === monthStr);
        filledData.push(existing || {
          period: monthStr,
          revenue: 0,
          count: 0,
          revenueFormatted: '0'
        });
      }
      
      res.json({
        type: 'year',
        year: currentYear,
        data: filledData,
        totalRevenue,
        totalCount,
        totalRevenueFormatted: new Intl.NumberFormat('vi-VN').format(totalRevenue)
      });
    }
  } catch (error) {
    console.error('Revenue statistics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET /api/admin/users - Get all users with pagination
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const role = req.query.role || '';

    const offset = (page - 1) * limit;

    const whereClause = {};
    if (search) {
      whereClause.email = { [Op.like]: `%${search}%` };
    }
    if (role) {
      whereClause.role = role;
    }

    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      include: [{
        model: Profile,
        as: 'profile',
        attributes: ['full_name', 'phone', 'address']
      }],
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });

    res.json({
      users: users.map(user => ({
        id: user.id,
        email: user.email,
        role: user.role,
        is_active: user.is_active,
        created_at: user.created_at,
        updated_at: user.updated_at,
        profile: user.profile
      })),
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/users/:id - Get user by ID
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [{
        model: Profile,
        as: 'profile'
      }]
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      is_active: user.is_active,
      created_at: user.created_at,
      updated_at: user.updated_at,
      profile: user.profile
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/admin/users/:id - Update user
router.put('/users/:id', async (req, res) => {
  try {
    const { role, is_active } = req.body;
    
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update user
    if (role) user.role = role;
    if (typeof is_active === 'boolean') user.is_active = is_active;
    
    await user.save();

    res.json({ message: 'User updated successfully', user });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/admin/users/:id - Delete user
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't allow deleting admin users
    if (user.role === 'ADMIN') {
      return res.status(400).json({ message: 'Cannot delete admin users' });
    }

    await user.destroy();
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/roles - Get all roles
router.get('/roles', async (req, res) => {
  try {
    const roles = await Role.findAll({
      order: [['name', 'ASC']]
    });
    res.json(roles);
  } catch (error) {
    console.error('Get roles error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

