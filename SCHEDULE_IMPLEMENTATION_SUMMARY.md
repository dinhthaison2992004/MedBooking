# Tóm Tắt: Tính Năng Đăng Ký Lịch Làm Việc Bác Sĩ

## Đã Hoàn Thành

### 1. Controller: `doctorScheduleController.js`

#### Các chức năng chính:
- ✅ `registerWeeklySchedule`: Đăng ký lịch làm việc cho tuần tiếp theo
  - Kiểm tra bác sĩ phải chọn ít nhất 6 ngày (nghỉ tối đa 1 ngày)
  - Tự động chia thành các slot theo `slot_minutes`
  - Tạo cả `DoctorSchedule` và `AppointmentSlot`
  - Sử dụng transaction để đảm bảo tính toàn vẹn dữ liệu

- ✅ `getMySchedules`: Xem lịch làm việc của bác sĩ hiện tại
  - Hỗ trợ filter theo khoảng thời gian
  - Bao gồm thông tin phòng khám

- ✅ `updateSchedule`: Cập nhật hoặc xóa lịch
  - Cho phép thay đổi: start_time, end_time, slot_minutes, capacity, room_id
  - Tự động xóa và tạo lại các slot khi cập nhật
  - Hỗ trợ xóa hoàn toàn một ngày trong lịch

- ✅ `getRooms`: Lấy danh sách phòng khám

#### Helper Functions:
- `getNextMonday()`: Tính ngày thứ 2 của tuần sau
- `getWeekDates()`: Lấy tất cả 7 ngày trong tuần
- `generateTimeSlots()`: Chia khung giờ thành các slot

### 2. Route: `doctorScheduleRoutes.js`

```javascript
POST   /api/doctor-schedules/register-weekly  // Đăng ký lịch tuần
GET    /api/doctor-schedules/my-schedules     // Xem lịch của tôi
GET    /api/doctor-schedules/rooms            // Lấy danh sách phòng
PUT    /api/doctor-schedules/:id              // Cập nhật/xóa lịch
```

### 3. Tích hợp vào Server: `server.js`

Đã thêm route:
```javascript
app.use('/api/doctor-schedules', require('./routes/doctorScheduleRoutes'));
```

### 4. Models (Đã có sẵn)
- ✅ `DoctorSchedule`: Lưu thông tin lịch làm việc
- ✅ `AppointmentSlot`: Lưu các slot để bệnh nhân đặt khám
- ✅ `Room`: Danh sách phòng khám

### 5. Documentation
- ✅ `DOCTOR_SCHEDULE_GUIDE.md`: Hướng dẫn chi tiết sử dụng API
- ✅ `test-schedule-api.http`: File test các API endpoints

## Tính Năng Chính

### 1. Đăng Ký Lịch Tuần
- Bác sĩ chỉ đăng ký 1 lần cho cả tuần
- Phải chọn 6-7 ngày (nghỉ tối đa 1 ngày)
- Tự động chia thành slot để bệnh nhân đặt khám

### 2. Chia Slot Tự Động
**Ví dụ:**
```
start_time: "08:00"
end_time: "17:00"
slot_minutes: 60
```

**Kết quả:**
- 08:00 - 09:00
- 09:00 - 10:00
- 10:00 - 11:00
- ...
- 16:00 - 17:00

### 3. Quản Lý Lịch
- Xem lịch đã đăng ký
- Cập nhật khung giờ, phòng khám
- Xóa một ngày trong lịch
- Không thể trùng lịch cho cùng một tuần

### 4. Security
- Chỉ bác sĩ mới có thể đăng ký lịch
- Kiểm tra quyền truy cập thông qua JWT token
- Tự động lấy `doctor_id` từ `user_id`

## Luồng Hoạt Động

```
1. Bác sĩ đăng nhập → Lấy token
2. Lấy danh sách phòng khám
3. Đăng ký lịch tuần:
   ├─ Chọn 6-7 ngày làm việc
   ├─ Nhập khung giờ (start_time, end_time)
   ├─ Nhập độ dài slot
   └─ Chọn phòng khám
4. Hệ thống tự động:
   ├─ Tạo DoctorSchedule cho từng ngày
   └─ Tạo AppointmentSlot cho từng khung giờ
5. Bệnh nhân có thể đặt khám từ các AppointmentSlot
```

## Database Flow

```
User (role=DOCTOR)
  ↓
Profile (user_id)
  ↓
Doctor (profile_id)
  ↓
DoctorSchedule (doctor_id, date, start_time, end_time, ...)
  ↓
AppointmentSlot (schedule_id, start_at, end_at, capacity, status)
```

## Ví Dụ Request

### Đăng Ký Lịch
```json
POST /api/doctor-schedules/register-weekly
{
  "weekDates": [
    "2024-12-23", "2024-12-24", "2024-12-25",
    "2024-12-26", "2024-12-27", "2024-12-28"
  ],
  "start_time": "08:00",
  "end_time": "17:00",
  "slot_minutes": 60,
  "capacity": 5,
  "room_id": 1
}
```

## Validation Rules

1. ✅ `weekDates` phải có 6-7 phần tử
2. ✅ Không thể đăng ký lịch trùng tuần
3. ✅ Chỉ bác sĩ mới có thể đăng ký
4. ✅ `room_id` phải tồn tại trong database
5. ✅ `start_time < end_time`

## Testing

Sử dụng file `backend/test-schedule-api.http` để test các API.

**Cần chuẩn bị:**
1. Có tài khoản bác sĩ trong database
2. Có ít nhất 1 phòng khám trong database
3. Server đang chạy tại `http://localhost:5000`

## Next Steps (Tùy chọn)

1. Frontend: Tạo UI cho bác sĩ đăng ký lịch
2. Notification: Gửi thông báo khi đăng ký lịch thành công
3. Conflict detection: Kiểm tra xung đột lịch giữa các bác sĩ
4. Export lịch: Xuất file PDF hoặc Excel
5. Calendar view: Hiển thị lịch dạng calendar

## Files Created/Modified

### New Files:
- `backend/controllers/doctorScheduleController.js`
- `backend/routes/doctorScheduleRoutes.js`
- `DOCTOR_SCHEDULE_GUIDE.md`
- `backend/test-schedule-api.http`
- `SCHEDULE_IMPLEMENTATION_SUMMARY.md`

### Modified Files:
- `backend/server.js` (thêm route)

### Existing Files (Không cần sửa):
- `backend/models/DoctorSchedule.js`
- `backend/models/AppointmentSlot.js`
- `backend/models/Room.js`
- `backend/models/Doctor.js`
- `backend/models/Profile.js`

