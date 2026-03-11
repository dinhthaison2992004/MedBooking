# 🚀 HƯỚNG DẪN CÀI ĐẶT & CHẠY MEDBOOKING

## 📋 YÊU CẦU HỆ THỐNG

### **Cần cài đặt:**
- Node.js >= 18.x
- PostgreSQL >= 13.x
- npm hoặc yarn
- Git

### **Cho Mobile (Tùy chọn):**
- Expo Go app (iOS/Android)
- Android Studio hoặc Xcode (để chạy emulator)

---

## 🎯 KIẾN TRÚC HỆ THỐNG

```
MEDBOOKING
├── Backend (Node.js + Express + PostgreSQL)  → Port 3001
├── Frontend Web (React + Vite)               → Port 5173 (ADMIN DASHBOARD)
└── Frontend Mobile (React Native + Expo)     → Expo (USER APP)
```

---

## 📥 BƯỚC 1: CLONE & CÀI ĐẶT

### **1.1 Clone Repository**
```bash
git clone <repository-url>
cd DACN_MedBooking
```

### **1.2 Cài đặt Backend**
```bash
cd backend
npm install
```

### **1.3 Cài đặt Frontend Web**
```bash
cd ../frontend/web
npm install
```

### **1.4 Cài đặt Frontend Mobile**
```bash
cd ../mobile
npm install
```

---

## 🗄️ BƯỚC 2: SETUP DATABASE

### **2.1 Cài đặt PostgreSQL**
- Windows: https://www.postgresql.org/download/windows/
- macOS: `brew install postgresql`
- Linux: `sudo apt-get install postgresql`

### **2.2 Khởi động PostgreSQL**
```bash
# Windows
# PostgreSQL service tự động chạy sau khi cài

# macOS
brew services start postgresql

# Linux
sudo service postgresql start
```

### **2.3 Tạo Database**
```bash
# Mở PostgreSQL terminal
psql -U postgres

# Tạo database
CREATE DATABASE medbooking;

# Thoát psql
\q
```

---

## ⚙️ BƯỚC 3: CẤU HÌNH BACKEND

### **3.1 Tạo file `.env`**
```bash
cd backend
copy ENV_TEMPLATE.txt .env    # Windows
# cp ENV_TEMPLATE.txt .env     # macOS/Linux
```

### **3.2 Chỉnh sửa file `.env`**
Mở `backend/.env` và điền thông tin:

```env
# Server
NODE_ENV=development
PORT=3001

# PostgreSQL Database
DB_NAME=medbooking
DB_USER=postgres
DB_PASSWORD=YOUR_PASSWORD_HERE    # Thay bằng password PostgreSQL của bạn
DB_HOST=localhost
DB_PORT=5432

# JWT
JWT_SECRET=your_jwt_secret_key_here_change_this
JWT_EXPIRE=7d

# CORS
CORS_ORIGIN=http://localhost:3000

# Admin User (sẽ tự động tạo khi chạy lần đầu)
ADMIN_EMAIL=admin@medbooking.com
ADMIN_PASSWORD=Admin@123
```

---

## 🚀 BƯỚC 4: CHẠY HỆ THỐNG

### **4.1 Chạy Backend**
```bash
cd backend
npm start
```

✅ **Thành công khi thấy:**
```
✅ PostgreSQL connected successfully
📦 All models synchronized successfully
✅ Role ADMIN created
✅ Role DOCTOR created
✅ Role PATIENT created
✅ Role STAFF created
✅ Admin user created with ADMIN role
🚀 Server running on port 3001
```

### **4.2 Chạy Frontend Web (Admin Dashboard)**
**Mở terminal mới:**
```bash
cd frontend/web
npm run dev
```

✅ **Thành công khi thấy:**
```
  VITE v4.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### **4.3 Chạy Frontend Mobile (User App)**
**Mở terminal thứ 3:**
```bash
cd frontend/mobile
npm start
```

✅ **Thành công khi thấy QR code**

---

## 🔐 BƯỚC 5: ĐĂNG NHẬP

### **5.1 Admin Dashboard (Web)**
1. Mở browser: http://localhost:5173
2. Click "Login"
3. Đăng nhập với:
   ```
   Email:    admin@medbooking.com
   Password: Admin@123
   ```
4. Click vào "Admin Dashboard" hoặc truy cập: http://localhost:5173/admin

### **5.2 Mobile App (Expo)**
1. Cài Expo Go app trên điện thoại (iOS/Android)
2. Scan QR code trong terminal
3. Đăng ký tài khoản mới hoặc đăng nhập

---

## 📱 FEATURES HIỆN TẠI

### **✅ Admin Dashboard (Web):**
- 📊 Dashboard với statistics
- 👥 User Management (CRUD, search, filter)
- 🏥 Department Management
- 💼 Specialty Management
- 👨‍⚕️ Doctor Management (đã chuẩn bị API)
- 📅 Appointment Management (đang phát triển)
- 🕒 Schedule Management (đang phát triển)

### **✅ Mobile App:**
- 🔐 Login / Register
- 👤 User Profile
- 📋 Product List (demo)
- 📱 Dashboard

### **✅ Backend API:**
- Authentication (JWT)
- User CRUD
- Department CRUD
- Specialty CRUD
- Doctor CRUD
- Admin dashboard statistics

---

## 🐛 TROUBLESHOOTING

### **Lỗi: Port 3001 đã bị chiếm**
```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3001 | xargs kill -9
```

### **Lỗi: Database connection failed**
- Kiểm tra PostgreSQL đã chạy chưa
- Kiểm tra thông tin trong `.env` (DB_PASSWORD, DB_NAME)
- Kiểm tra port 5432 có bị chiếm không

### **Lỗi: Cannot find module...**
```bash
# Xóa và cài lại node_modules
rm -rf node_modules package-lock.json
npm install
```

### **Lỗi: Expo Metro Bundler**
```bash
# Clear cache
npx expo start -c
```

### **Lỗi Frontend: API calls failed**
- Kiểm tra backend đã chạy chưa (port 3001)
- Kiểm tra network tab trong browser DevTools
- Xem console logs

---

## 📂 CẤU TRÚC THƯ MỤC

```
DACN_MedBooking/
├── backend/
│   ├── config/           # Database, seedAdmin
│   ├── controllers/      # Business logic
│   ├── middlewares/      # Auth, Error handling
│   ├── models/           # Sequelize models
│   ├── routes/           # API routes
│   ├── utils/            # Helper functions
│   ├── .env              # Environment variables (TỰ TẠO)
│   ├── ENV_TEMPLATE.txt  # Template cho .env
│   ├── package.json
│   └── server.js         # Entry point
│
├── frontend/
│   ├── web/              # Admin Dashboard (React + Vite)
│   │   ├── src/
│   │   │   ├── components/  # AdminLayout, AdminRoute, Navbar...
│   │   │   ├── pages/       # Dashboard, Users, Departments...
│   │   │   ├── services/    # API services
│   │   │   ├── hooks/       # useAuth...
│   │   │   └── App.jsx
│   │   └── package.json
│   │
│   └── mobile/           # User App (React Native + Expo)
│       ├── src/
│       │   ├── screens/     # Login, Register, Home...
│       │   ├── services/    # API services
│       │   ├── hooks/       # useAuth...
│       │   └── App.js
│       └── package.json
│
├── ADMIN_DASHBOARD_GUIDE.md    # Hướng dẫn Admin Dashboard
├── FIXED_REGISTRATION.md       # Hướng dẫn fix lỗi đăng ký
└── INSTALLATION_GUIDE.md       # File này
```

---

## 🔧 SCRIPTS HỮU ÍCH

### **Backend:**
```bash
npm start          # Chạy server
npm run dev        # Chạy với nodemon (auto-restart)
```

### **Frontend Web:**
```bash
npm run dev        # Development mode
npm run build      # Build for production
npm run preview    # Preview production build
```

### **Frontend Mobile:**
```bash
npm start          # Start Expo
npm run android    # Run on Android
npm run ios        # Run on iOS
```

---

## 📞 HỖ TRỢ

### **Ports:**
- Backend API: `3001`
- Frontend Web: `5173`
- PostgreSQL: `5432`

### **Tài khoản mặc định:**
- **Admin:**
  - Email: `admin@medbooking.com`
  - Password: `Admin@123`

### **API Base URL:**
- Development: `http://localhost:3001/api`

---

## ✅ CHECKLIST KHỞI ĐỘNG

- [ ] PostgreSQL đã cài và chạy
- [ ] Database `medbooking` đã tạo
- [ ] Backend `.env` đã cấu hình đúng
- [ ] Backend đã chạy thành công (port 3001)
- [ ] Frontend web đã chạy (port 5173)
- [ ] Đăng nhập admin thành công
- [ ] Admin dashboard hiển thị đúng

---

**🎉 CHÚC BẠN CODE VUI VẺ!**

Nếu gặp vấn đề, xem file `ADMIN_DASHBOARD_GUIDE.md` để biết thêm chi tiết về admin dashboard.

