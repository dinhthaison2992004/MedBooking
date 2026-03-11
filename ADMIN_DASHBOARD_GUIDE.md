# 🎯 ADMIN DASHBOARD - MEDBOOKING

## 📋 TỔNG QUAN KIẾN TRÚC

```
┌─────────────────────────────────────────────────────┐
│                  MEDBOOKING SYSTEM                  │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────┐              ┌─────────────┐     │
│  │   WEB APP   │              │ MOBILE APP  │     │
│  │  (React)    │              │   (Expo)    │     │
│  │             │              │             │     │
│  │  ADMIN      │              │  USER APP   │     │
│  │  DASHBOARD  │              │  - Patient  │     │
│  │             │              │  - Doctor   │     │
│  └──────┬──────┘              └──────┬──────┘     │
│         │                            │            │
│         └────────────┬───────────────┘            │
│                      │                            │
│              ┌───────▼───────┐                    │
│              │   BACKEND     │                    │
│              │   (Node.js)   │                    │
│              │   Port: 3001  │                    │
│              └───────┬───────┘                    │
│                      │                            │
│              ┌───────▼───────┐                    │
│              │  PostgreSQL   │                    │
│              │  Port: 5432   │                    │
│              └───────────────┘                    │
└─────────────────────────────────────────────────────┘
```

---

## 🌐 WEB ADMIN DASHBOARD

### ✅ **ĐÃ HOÀN THÀNH:**

#### **1. Layout & Navigation**
- ✅ **AdminLayout** - Sidebar với navigation menu
- ✅ **AdminRoute** - Protected routes cho admin
- ✅ Responsive sidebar (collapse/expand)
- ✅ Icons từ lucide-react

#### **2. Trang Quản Lý**
- ✅ **Dashboard** (`/admin`)
  - Thống kê tổng quan
  - Total Users, Active Users, Doctors, Patients, Staff
  - Danh sách users mới nhất

- ✅ **User Management** (`/admin/users`)
  - Xem danh sách users
  - Search & filter theo role
  - Edit user (role, status)
  - Delete user
  - Pagination

- ✅ **Department Management** (`/admin/departments`)
  - CRUD departments (Khoa)
  - Search departments
  - Grid display

- ✅ **Specialty Management** (`/admin/specialties`)
  - CRUD specialties (Chuyên khoa)
  - Search specialties
  - Grid display

#### **3. API Services**
- ✅ **adminApi.js** - Complete API service với:
  - Dashboard stats
  - Users CRUD
  - Departments CRUD
  - Specialties CRUD
  - Doctors CRUD (prepared)

---

## 📱 MOBILE APP (USER APP)

### **Mục đích:**
- App cho **Bệnh nhân** đặt lịch khám
- App cho **Bác sĩ** xem lịch, quản lý bệnh nhân
- Đăng nhập, đăng ký
- Xem profile

---

## 🚀 CÁCH KHỞI ĐỘNG HỆ THỐNG

### **1. Backend (Port 3001)**
```bash
cd DACN_MedBooking/backend
npm install  # Nếu chưa cài
npm start
```

✅ Server chạy tại: http://localhost:3001

### **2. Frontend Web - Admin Dashboard (Port 5173)**
```bash
cd DACN_MedBooking/frontend/web
npm install  # Nếu chưa cài
npm run dev
```

✅ Web admin chạy tại: http://localhost:5173

### **3. Frontend Mobile - User App**
```bash
cd DACN_MedBooking/frontend/mobile
npm install  # Nếu chưa cài
npm start
```

✅ Scan QR code bằng Expo Go app

---

## 🔐 ĐĂNG NHẬP ADMIN

### **Thông tin mặc định:**
```
Email:    admin@medbooking.com
Password: 123456
```

---

## 📄 CẤU TRÚC FRONTEND WEB

```
frontend/web/src/
├── components/
│   ├── AdminLayout.jsx       ✅ Sidebar layout cho admin
│   ├── AdminRoute.jsx         ✅ Protected route wrapper
│   ├── Navbar.jsx
│   └── Footer.jsx
│
├── pages/
│   ├── AdminDashboard.jsx     ✅ Dashboard tổng quan
│   ├── AdminUsers.jsx         ✅ Quản lý users
│   ├── AdminDepartments.jsx   ✅ Quản lý khoa
│   ├── AdminSpecialties.jsx   ✅ Quản lý chuyên khoa
│   ├── AdminDoctors.jsx       🔄 Cần tạo
│   ├── AdminAppointments.jsx  🔄 Cần tạo
│   ├── AdminSchedules.jsx     🔄 Cần tạo
│   ├── Home.jsx
│   ├── Login.jsx
│   └── Register.jsx
│
├── services/
│   ├── api.js                 ✅ Auth API
│   └── adminApi.js            ✅ Admin API với departments, specialties
│
├── hooks/
│   └── useAuth.js             ✅ Authentication hook
│
└── App.jsx                    ✅ Routes với admin protection
```

---

## 🎨 FEATURES ADMIN DASHBOARD

### **✅ Đã có:**
1. **Sidebar Navigation**
   - Dashboard, Users, Doctors, Departments, Specialties, Appointments, Schedules
   - Icons: lucide-react
   - Collapsible sidebar

2. **Dashboard Page**
   - 5 stat cards (Total Users, Active, Doctors, Patients, Staff)
   - Recent users table
   - Real-time data từ backend

3. **User Management**
   - Table view với pagination
   - Search by email
   - Filter by role (ADMIN, DOCTOR, STAFF, PATIENT)
   - Edit modal (change role, active status)
   - Delete user (không cho xóa admin)

4. **Department Management**
   - Grid display cards
   - Add/Edit/Delete department
   - Search departments
   - Modal form

5. **Specialty Management**
   - Grid display cards
   - Add/Edit/Delete specialty
   - Search specialties
   - Modal form

### **🔄 Cần làm tiếp:**
6. **Doctor Management** (đã chuẩn bị API)
   - List doctors với profile, specialty, department
   - Add new doctor
   - Edit doctor info
   - View doctor schedule

7. **Appointment Management**
   - View all appointments
   - Filter by status, date, doctor
   - Change appointment status
   - View appointment details

8. **Schedule Management**
   - View doctor schedules
   - Create/edit schedules
   - Manage time slots

---

## 🛠️ BACKEND API ENDPOINTS

### **Admin Dashboard:**
```
GET    /api/admin/dashboard          - Statistics
GET    /api/admin/users              - List users (pagination, filter)
GET    /api/admin/users/:id          - Get user detail
PUT    /api/admin/users/:id          - Update user
DELETE /api/admin/users/:id          - Delete user
GET    /api/admin/roles              - List roles
```

### **Departments:**
```
GET    /api/departments              - List all departments
GET    /api/departments/:id          - Get department
POST   /api/departments              - Create department (admin)
PUT    /api/departments/:id          - Update department (admin)
DELETE /api/departments/:id          - Delete department (admin)
```

### **Specialties:**
```
GET    /api/specialties              - List all specialties
GET    /api/specialties/:id          - Get specialty
POST   /api/specialties              - Create specialty (admin)
PUT    /api/specialties/:id          - Update specialty (admin)
DELETE /api/specialties/:id          - Delete specialty (admin)
```

### **Doctors:**
```
GET    /api/doctors                  - List all doctors (admin)
GET    /api/doctors/:id              - Get doctor (admin)
POST   /api/doctors                  - Create doctor (admin)
PUT    /api/doctors/:id              - Update doctor (admin)
DELETE /api/doctors/:id              - Delete doctor (admin)
```

### **Auth:**
```
POST   /api/auth/login               - Login
POST   /api/auth/register            - Register
```

---

## 🎯 ROADMAP TIẾP THEO

### **Phase 1: Hoàn thiện Admin Dashboard**
- [ ] Trang quản lý Doctors
- [ ] Trang quản lý Appointments
- [ ] Trang quản lý Schedules
- [ ] Analytics & Reports

### **Phase 2: Mobile App Features**
- [ ] Patient: Book appointment
- [ ] Patient: View history
- [ ] Doctor: View schedule
- [ ] Doctor: Manage appointments
- [ ] Push notifications

### **Phase 3: Advanced Features**
- [ ] Real-time chat
- [ ] Video consultation
- [ ] Medical records
- [ ] Prescription management
- [ ] Payment integration

---

## 📝 GHI CHÚ QUAN TRỌNG

### **Ports:**
- **Backend API:** `3001`
- **Frontend Web:** `5173` (Vite default)
- **PostgreSQL:** `5432`

### **Authentication:**
- JWT token lưu trong localStorage
- Token tự động thêm vào mọi request
- Auto logout khi token expired (401)

### **Role-Based Access:**
- **ADMIN:** Full access to admin dashboard
- **DOCTOR:** Can only access doctor-specific features
- **PATIENT:** Can only access patient features
- **STAFF:** Limited admin features

---

## ✅ CHECKLIST

### **Đã hoàn thành:**
- [x] Backend API (port 3001)
- [x] Database PostgreSQL connection
- [x] User authentication (login/register)
- [x] Admin dashboard layout với sidebar
- [x] Dashboard statistics page
- [x] User management page
- [x] Department management page
- [x] Specialty management page
- [x] API services (adminApi.js)
- [x] Protected admin routes

### **Đang làm:**
- [ ] Doctor management page
- [ ] Appointment management
- [ ] Schedule management

---

**🎉 WEB ADMIN DASHBOARD ĐÃ SẴN SÀNG SỬ DỤNG!**

Truy cập: http://localhost:5173/admin (sau khi đăng nhập với tài khoản admin)

