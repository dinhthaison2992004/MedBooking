const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const { sequelize, connectDB } = require('./config/database');
const createAdminUser = require('./config/seedAdmin'); // seed admin

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/departments', require('./routes/departmentRoutes'));

// Routes
app.use('/api/auth', require('./routes/authRoutes')); // route đăng nhập
app.use('/api/products', require('./routes/productRoutes')); // route products
app.use('/api/admin', require('./routes/adminRoutes')); // route admin
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/specialties', require('./routes/specialtyRoutes'));
app.use('/api/patients', require('./routes/patientRoutes')); // route patients
app.use('/api/rooms', require('./routes/roomRoutes')); // route rooms (admin)
app.use('/api/booking', require('./routes/bookingRoutes')); // route booking
app.use('/api/doctor-schedules', require('./routes/doctorScheduleRoutes')); // route lịch làm việc bác sĩ
app.use('/api/lab-packages', require('./routes/labPackageRoutes')); // route gói xét nghiệm
app.use('/api/health-packages', require('./routes/healthPackageRoutes')); // route gói khám sức khỏe
app.use('/api/doctor/appointments', require('./routes/doctorAppointmentsRoutes'));
app.use('/api/doctor/patients', require('./routes/doctorPatientRoutes'));
app.use('/api/doctor', require('./routes/doctorLabRoutes'));
app.use('/api/lab', require('./routes/labStaffRoutes'));
app.use('/api/medications', require('./routes/medicationRoutes'));
app.use('/api/doctor', require('./routes/doctorPrescriptionRoutes'));
app.use('/api/billing', require('./routes/billingRoutes'));
app.use('/api/sepay', require('./routes/sepayRoutes')); // Route riêng cho Sepay webhook
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/follow-up', require('./routes/followUpRoutes'));
app.use('/api/staff', require('./routes/staffRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/faqs', require('./routes/faqRoutes')); // route FAQ
// app.use('/api/news-categories', require('./routes/newsCategoryRoutes'));
// app.use('/api/news', require('./routes/newsRoutes'));

// Static serve for uploaded files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));


// Start server
const startServer = async () => {
  try {
    // Kết nối DB và sync tất cả model
    await connectDB();
    await sequelize.sync({ alter: true });
    console.log('📦 All models synchronized successfully');

    // Tạo admin cố định nếu chưa có
    await createAdminUser();

    // Khởi động scheduled job để gửi thông báo nhắc nhở
    const notificationController = require('./controllers/notificationController');
    // Chạy job mỗi giờ để kiểm tra và gửi thông báo nhắc nhở
    setInterval(async () => {
      try {
        const count = await notificationController.sendReminderNotifications();
        if (count > 0) {
          console.log(`📬 Đã gửi ${count} thông báo nhắc nhở`);
        }
      } catch (error) {
        console.error('❌ Error sending reminder notifications:', error);
      }
    }, 60 * 60 * 1000); // Mỗi giờ chạy một lần

    // Chạy ngay lập tức khi server khởi động
    setTimeout(async () => {
      try {
        const count = await notificationController.sendReminderNotifications();
        if (count > 0) {
          console.log(`📬 Đã gửi ${count} thông báo nhắc nhở khi khởi động`);
        }
      } catch (error) {
        console.error('❌ Error sending reminder notifications:', error);
      }
    }, 5000); // Chờ 5 giây sau khi server khởi động

    const PORT = 5000; // fixed port

    // Create HTTP server for Socket.IO
    const http = require('http');
    const { Server } = require("socket.io");

    const server = http.createServer(app);

    const io = new Server(server, {
      cors: {
        origin: ["http://localhost:5173", "http://localhost:3000"], // Frontend URL
        methods: ["GET", "POST"]
      }
    });

    // Initialize Socket Handler
    require('./utils/socketHandler')(io);

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Server start failed:', error);
  }
};

startServer();
