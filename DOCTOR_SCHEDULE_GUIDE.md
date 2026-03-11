# Hướng Dẫn Sử Dụng API Lịch Làm Việc Bác Sĩ

## Tổng Quan

Hệ thống cho phép bác sĩ đăng ký lịch làm việc cho tuần tiếp theo với các tính năng:
- Đăng ký lịch 1 lần cho cả tuần
- Chỉ được nghỉ tối đa 1 ngày trong tuần (phải làm ít nhất 6 ngày)
- Chia tự động thành các slot theo giờ để bệnh nhân đặt khám
- Tùy chỉnh hoặc xóa lịch đã đăng ký

## API Endpoints

### 1. Đăng Ký Lịch Làm Việc Tuần Tiếp Theo

**POST** `/api/doctor-schedules/register-weekly`

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**
```json
{
  "weekDates": [
    "2024-12-23", // Thứ 2
    "2024-12-24", // Thứ 3
    "2024-12-25", // Thứ 4
    "2024-12-26", // Thứ 5
    "2024-12-27", // Thứ 6
    "2024-12-28"  // Thứ 7
  ],
  "start_time": "08:00",
  "end_time": "17:00",
  "slot_minutes": 60,
  "capacity": 5,
  "room_id": 1
}
```

**Tham số:**
- `weekDates` (bắt buộc): Mảng các ngày làm việc, phải có 6-7 ngày (nghỉ tối đa 1 ngày)
- `start_time` (bắt buộc): Giờ bắt đầu, format `HH:MM` (VD: "08:00")
- `end_time` (bắt buộc): Giờ kết thúc, format `HH:MM` (VD: "17:00")
- `slot_minutes` (bắt buộc): Độ dài mỗi slot (phút), VD: 30, 60
- `capacity` (bắt buộc): Số bệnh nhân có thể đặt mỗi slot
- `room_id` (bắt buộc): ID phòng khám

**Ví dụ Response:**
```json
{
  "message": "Đăng ký lịch làm việc thành công",
  "schedules": [...],
  "totalSlots": 54,
  "weekDates": ["2024-12-23", "2024-12-24", ...]
}
```

**Ví dụ chia slot:**
Nếu `start_time: "08:00"`, `end_time: "12:00"`, `slot_minutes: 60`
- Slot 1: 08:00 - 09:00
- Slot 2: 09:00 - 10:00
- Slot 3: 10:00 - 11:00
- Slot 4: 11:00 - 12:00

### 2. Xem Lịch Làm Việc Của Tôi

**GET** `/api/doctor-schedules/my-schedules`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters (tùy chọn):**
- `fromDate`: Ngày bắt đầu (YYYY-MM-DD)
- `toDate`: Ngày kết thúc (YYYY-MM-DD)

**Ví dụ:**
```
GET /api/doctor-schedules/my-schedules?fromDate=2024-12-01&toDate=2024-12-31
```

**Response:**
```json
[
  {
    "id": 1,
    "doctor_id": 1,
    "room_id": 1,
    "date": "2024-12-23",
    "start_time": "08:00",
    "end_time": "17:00",
    "slot_minutes": 60,
    "capacity": 5,
    "Room": {
      "id": 1,
      "code": "R001",
      "name": "Phòng khám số 1"
    }
  },
  ...
]
```

### 3. Cập Nhật Hoặc Xóa Lịch

**PUT** `/api/doctor-schedules/:id`

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body (Cập nhật):**
```json
{
  "start_time": "07:00",
  "end_time": "18:00",
  "slot_minutes": 30,
  "capacity": 10,
  "room_id": 2,
  "action": "update"
}
```

**Body (Xóa):**
```json
{
  "action": "delete"
}
```

**Response (Cập nhật):**
```json
{
  "message": "Cập nhật lịch thành công",
  "schedule": {...}
}
```

**Response (Xóa):**
```json
{
  "message": "Xóa lịch thành công"
}
```

### 4. Lấy Danh Sách Phòng Khám

**GET** `/api/doctor-schedules/rooms`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": 1,
    "code": "R001",
    "name": "Phòng khám số 1"
  },
  {
    "id": 2,
    "code": "R002",
    "name": "Phòng khám số 2"
  }
]
```

## Luồng Hoạt Động

1. **Bác sĩ đăng nhập** để nhận token
2. **Lấy danh sách phòng khám** để chọn phòng
3. **Đăng ký lịch tuần**
   - Chọn 6-7 ngày trong tuần
   - Nhập khung giờ làm việc
   - Hệ thống tự động chia thành các slot
4. **Xem lịch đã đăng ký**
5. **Tùy chỉnh hoặc xóa** nếu cần

## Quy Tắc

1. Chỉ bác sĩ mới có thể đăng ký lịch
2. Phải đăng ký ít nhất 6 ngày trong tuần (nghỉ tối đa 1 ngày)
3. Không thể đăng ký lịch cho quá khứ
4. Mỗi bác sĩ chỉ có thể đăng ký 1 lịch cho 1 tuần
5. Khi cập nhật lịch, các slot cũ sẽ bị xóa và tạo slot mới

## Ví Dụ Sử Dụng

### JavaScript/React Example

```javascript
// Lấy token từ login
const token = 'your-jwt-token';

// 1. Lấy danh sách phòng
const getRooms = async () => {
  const response = await fetch('http://localhost:5000/api/doctor-schedules/rooms', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  const rooms = await response.json();
  console.log(rooms);
};

// 2. Đăng ký lịch
const registerSchedule = async () => {
  const response = await fetch('http://localhost:5000/api/doctor-schedules/register-weekly', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      weekDates: [
        '2024-12-23', '2024-12-24', '2024-12-25', 
        '2024-12-26', '2024-12-27', '2024-12-28'
      ],
      start_time: '08:00',
      end_time: '17:00',
      slot_minutes: 60,
      capacity: 5,
      room_id: 1
    })
  });
  const result = await response.json();
  console.log(result);
};

// 3. Xem lịch của tôi
const getMySchedules = async () => {
  const response = await fetch('http://localhost:5000/api/doctor-schedules/my-schedules', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  const schedules = await response.json();
  console.log(schedules);
};

// 4. Xóa một ngày trong lịch
const deleteSchedule = async (scheduleId) => {
  const response = await fetch(`http://localhost:5000/api/doctor-schedules/${scheduleId}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'delete'
    })
  });
  const result = await response.json();
  console.log(result);
};
```

## Database Schema

### DoctorSchedule
- `id`: ID lịch
- `doctor_id`: ID bác sĩ
- `room_id`: ID phòng
- `date`: Ngày làm việc
- `start_time`: Giờ bắt đầu
- `end_time`: Giờ kết thúc
- `slot_minutes`: Độ dài mỗi slot
- `capacity`: Số bệnh nhân mỗi slot

### AppointmentSlot
- `id`: ID slot
- `doctor_id`: ID bác sĩ
- `schedule_id`: ID lịch (FK)
- `room_id`: ID phòng
- `start_at`: Thời gian bắt đầu (DATETIME)
- `end_at`: Thời gian kết thúc (DATETIME)
- `capacity`: Số chỗ trống
- `status`: Trạng thái ('open', 'closed', 'blocked')

