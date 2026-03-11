# ✅ ĐÃ SỬA LỖI ĐĂNG KÝ

## 🔴 Vấn Đề Đã Phát Hiện:

### 1. **Port Sai**
- **Backend đang chạy:** Port `3001`
- **Frontend gọi:** Port `5000` ❌

### 2. **Endpoint Sai (Web)**
- **Frontend Web gọi:** `/users/login`, `/users/register` ❌
- **Backend thực tế:** `/auth/login`, `/auth/register` ✅

### 3. **Mobile API đúng endpoint nhưng sai port**

---

## ✅ ĐÃ SỬA:

### Backend:
✅ Đang chạy trên port **3001**
✅ Routes: `/api/auth/register` và `/api/auth/login`

### Frontend Web (`frontend/web/src/services/api.js`):
✅ Port: `http://localhost:3001/api`
✅ Login endpoint: `/auth/login`
✅ Register endpoint: `/auth/register`

### Frontend Mobile (`frontend/mobile/src/services/api.js`):
✅ Port: `http://localhost:3001/api`
✅ Login endpoint: `/auth/login`  
✅ Register endpoint: `/auth/register`

---

## 🧪 CÁCH TEST ĐĂNG KÝ:

### **Option 1: Test qua Postman/Insomnia**
```
POST http://localhost:3001/api/auth/register
Content-Type: application/json

{
  "name": "Test User",
  "email": "testuser@example.com",
  "password": "Test123456"
}
```

### **Option 2: Test qua curl (Command Prompt)**
```cmd
curl -X POST http://localhost:3001/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Test User\",\"email\":\"testuser@example.com\",\"password\":\"Test123456\"}"
```

### **Option 3: Test qua curl (PowerShell)**
```powershell
$body = @{
    name = "Test User"
    email = "testuser@example.com"
    password = "Test123456"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3001/api/auth/register" -Method POST -Body $body -ContentType "application/json"
```

### **Option 4: Test qua Frontend Web**
1. Chạy backend: `cd DACN_MedBooking/backend && npm start`
2. Chạy frontend web: `cd DACN_MedBooking/frontend/web && npm run dev`
3. Mở browser: `http://localhost:5173` (hoặc port Vite hiển thị)
4. Click "Register" và điền form

### **Option 5: Test qua Mobile App**
1. Chạy backend: `cd DACN_MedBooking/backend && npm start`
2. Chạy mobile: `cd DACN_MedBooking/frontend/mobile && npm start`
3. Mở Expo app và test đăng ký

---

## 📋 Response Mong Đợi:

### **Thành công (201):**
```json
{
  "message": "User created successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "testuser@example.com",
    "role": "PATIENT"
  }
}
```

### **Email đã tồn tại (400):**
```json
{
  "message": "User already exists"
}
```

### **Lỗi server (500):**
```json
{
  "message": "Server error"
}
```

---

## 🚀 KHỞI ĐỘNG HỆ THỐNG:

### **Backend:**
```bash
cd DACN_MedBooking/backend
npm start
```
✅ Server chạy tại: http://localhost:3001

### **Frontend Web:**
```bash
cd DACN_MedBooking/frontend/web
npm run dev
```
✅ Web chạy tại: http://localhost:5173

### **Frontend Mobile:**
```bash
cd DACN_MedBooking/frontend/mobile
npm start
```
✅ Expo chạy và hiển thị QR code

---

## 📝 GHI CHÚ:

1. **Đảm bảo backend đang chạy** trước khi test frontend
2. **Database PostgreSQL phải chạy** (port 5432)
3. **File `.env` phải có trong backend** với thông tin đúng
4. **Ports:**
   - Backend API: `3001`
   - Frontend Web: `5173` (Vite default)
   - PostgreSQL: `5432`

---

## ✅ CHECKLIST:

- [x] Sửa port từ 5000 → 3001
- [x] Sửa endpoint `/users/*` → `/auth/*`
- [x] Cập nhật cả Web và Mobile API
- [x] Test backend đang chạy
- [x] Test database connection

---

**BÂY GIỜ ĐĂNG KÝ SẼ HOẠT ĐỘNG!** 🎉

