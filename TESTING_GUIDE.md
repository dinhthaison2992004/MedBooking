# 📋 QUY TRÌNH TEST CÁC TÍNH NĂNG MỚI

## 🎯 Tổng quan

Tài liệu này hướng dẫn test đầy đủ các tính năng đã được triển khai theo đặc tả:

1. **PHẦN 1**: Quy trình đặt lịch khám bệnh (Nhân viên đặt lịch thay bệnh nhân)
2. **PHẦN 2**: Quy trình xem lịch sử đơn thuốc (Bác sĩ & Bệnh nhân)
3. **PHẦN 3**: Quy trình TÁI KHÁM (Follow-up)

---

## 🟦 PHẦN 1 – Quy trình đặt lịch khám bệnh

### 🔵 Test Case 1.1: Nhân viên đặt lịch thay bệnh nhân (bệnh nhân đã có trong hệ thống)

**Mục đích**: Test khả năng nhân viên tìm và đặt lịch cho bệnh nhân đã tồn tại

**Các bước**:
1. Đăng nhập với tài khoản **STAFF**
2. Truy cập `/staff/booking`
3. Nhập **số điện thoại** hoặc **CCCD** của bệnh nhân đã có trong hệ thống
4. Click **"Tìm bệnh nhân"**
5. ✅ Kiểm tra: Hiển thị thông tin bệnh nhân (tên, SĐT, CCCD)
6. Nhập thông tin đặt lịch:
   - Chọn bác sĩ (cần có API lấy danh sách bác sĩ)
   - Chọn ngày khám
   - Chọn khung giờ trống
   - Nhập lý do khám (tùy chọn)
7. Click **"Xác nhận đặt lịch"**
8. ✅ Kiểm tra: 
   - Hiển thị thông báo thành công
   - Appointment được tạo với status `confirmed`
   - Hiển thị thông tin lịch hẹn (bác sĩ, phòng, ngày giờ)

**API Endpoints được sử dụng**:
- `GET /api/booking/staff/find-patient?phone=...` hoặc `?national_id=...`
- `POST /api/booking/staff/book`

---

### 🔵 Test Case 1.2: Nhân viên đặt lịch cho bệnh nhân mới

**Mục đích**: Test khả năng tạo mới bệnh nhân khi đặt lịch

**Các bước**:
1. Đăng nhập với tài khoản **STAFF**
2. Truy cập `/staff/booking`
3. Nhập **số điện thoại** hoặc **CCCD** của bệnh nhân CHƯA có trong hệ thống
4. Click **"Tìm bệnh nhân"**
5. ✅ Kiểm tra: Hiển thị thông báo "Bệnh nhân mới, sẽ được tạo mới khi đặt lịch"
6. Nhập **Tên bệnh nhân** (bắt buộc)
7. Chọn bác sĩ, ngày, giờ khám
8. Click **"Xác nhận đặt lịch"**
9. ✅ Kiểm tra:
   - Tạo mới Profile và Patient record
   - Tạo Appointment với status `confirmed`
   - Hiển thị thông tin lịch hẹn

**API Endpoints được sử dụng**:
- `GET /api/booking/staff/find-patient` (trả về 404)
- `POST /api/booking/staff/book` (tạo mới)

---

## 🟩 PHẦN 2 – Quy trình xem lịch sử đơn thuốc

### 🔵 Test Case 2.1: Bác sĩ xem lịch sử đơn thuốc khi khám bệnh

**Mục đích**: Bác sĩ có thể xem toàn bộ lịch sử đơn thuốc của bệnh nhân

**Các bước**:
1. Đăng nhập với tài khoản **DOCTOR**
2. Truy cập Dashboard bác sĩ → Chọn một bệnh nhân từ danh sách lịch khám hôm nay
3. Hoặc truy cập trực tiếp `/doctor/patients/{patientId}/record`
4. ✅ Kiểm tra: Hiển thị hồ sơ bệnh án với:
   - Thông tin bệnh nhân
   - Lịch sử appointments
   - Encounters với diagnoses, prescriptions, lab orders
   - **Follow-up appointments** (nếu có)

**Xem chi tiết đơn thuốc**:
1. Trong trang hồ sơ, tìm section **"Prescriptions"** hoặc click vào một encounter
2. ✅ Kiểm tra: Hiển thị:
   - Tất cả đơn thuốc của bệnh nhân (sắp xếp mới nhất trước)
   - Chi tiết từng đơn: thuốc, liều dùng, số lượng, tần suất, số ngày
   - Chẩn đoán đi kèm
   - Thông tin bác sĩ kê đơn

**API Endpoints được sử dụng**:
- `GET /api/doctor/patients/{patientId}/record`
- `GET /api/doctor/patients/{patientId}/prescriptions`

---

### 🔵 Test Case 2.2: Bệnh nhân xem lịch sử đơn thuốc

**Mục đích**: Bệnh nhân có thể xem lại tất cả đơn thuốc của mình

**Các bước**:
1. Đăng nhập với tài khoản **PATIENT**
2. Truy cập `/prescriptions/history`
3. ✅ Kiểm tra: Hiển thị:
   - Danh sách tất cả lần khám (sắp xếp mới nhất trước)
   - Mỗi lần khám bao gồm:
     - Ngày khám
     - Bác sĩ khám
     - Chẩn đoán
     - Đơn thuốc (nếu có)
     - Thông tin thuốc: tên, liều lượng, số lượng, hướng dẫn sử dụng

**Xem chi tiết một đơn thuốc**:
1. Click vào nút **"Xem chi tiết"** trong một đơn thuốc
2. Hoặc truy cập `/prescriptions/{prescriptionId}`
3. ✅ Kiểm tra: Hiển thị đầy đủ thông tin:
   - Ngày kê đơn
   - Bác sĩ kê đơn (tên, SĐT)
   - Chi tiết từng loại thuốc với hướng dẫn sử dụng đầy đủ
   - Ghi chú (nếu có)

**API Endpoints được sử dụng**:
- `GET /api/patients/prescriptions/history`
- `GET /api/patients/prescriptions/{prescriptionId}`

---

## 🟧 PHẦN 3 – Quy trình TÁI KHÁM (FOLLOW-UP)

### 🔵 Test Case 3.1: Bác sĩ tạo lịch hẹn tái khám

**Mục đích**: Bác sĩ có thể tạo lịch hẹn tái khám sau khi khám xong

**Các bước**:
1. Đăng nhập với tài khoản **DOCTOR**
2. Mở hồ sơ bệnh nhân: `/doctor/patients/{patientId}/record`
3. Thực hiện khám bệnh:
   - Tạo encounter (nếu chưa có)
   - Thêm chẩn đoán
   - Kê đơn thuốc (nếu cần)
   - Hoàn thành encounter
4. ✅ **Sau khi hoàn thành encounter**, bác sĩ có thể tạo follow-up:
   - Nhập ngày hẹn tái khám (bắt buộc)
   - Nhập giờ hẹn (tùy chọn)
   - Nhập lý do tái khám
   - Nhập ghi chú (tùy chọn)
5. Click **"Tạo lịch hẹn tái khám"**
6. ✅ Kiểm tra:
   - Follow-up được tạo với status `scheduled`
   - Hiển thị trong danh sách follow-up của bác sĩ

**API Endpoints được sử dụng**:
- `POST /api/follow-up` với payload:
  ```json
  {
    "encounter_id": 123,
    "scheduled_date": "2024-02-15",
    "scheduled_time": "14:00",
    "reason": "Theo dõi tình trạng bệnh",
    "notes": "Uống thuốc đúng giờ"
  }
  ```

---

### 🔵 Test Case 3.2: Nhân viên xác nhận bệnh nhân đến tái khám

**Mục đích**: Nhân viên xác nhận bệnh nhân đã đến theo lịch hẹn

**Các bước**:
1. Đăng nhập với tài khoản **STAFF**
2. Truy cập `/staff/follow-ups`
3. ✅ Kiểm tra: Hiển thị danh sách follow-up cần xác nhận:
   - Lọc theo ngày (mặc định: hôm nay)
   - Hiển thị: tên bệnh nhân, SĐT, bác sĩ, ngày hẹn, lý do, trạng thái
4. Tìm follow-up có status `scheduled` hoặc `confirmed`
5. Click **"Xác nhận đến"**
6. ✅ Kiểm tra:
   - Status chuyển thành `confirmed`
   - Ghi nhận thời gian xác nhận (`confirmed_at`)
   - Bệnh nhân được đưa vào danh sách chờ khám

**API Endpoints được sử dụng**:
- `GET /api/follow-up/pending?date=2024-02-15`
- `PATCH /api/follow-up/{id}/confirm` với payload:
  ```json
  {
    "appointment_id": 456  // Optional: nếu đã đặt lịch
  }
  ```

---

### 🔵 Test Case 3.3: Bác sĩ tiến hành tái khám

**Mục đích**: Bác sĩ xem thông tin follow-up và tiến hành tái khám

**Các bước**:
1. Đăng nhập với tài khoản **DOCTOR**
2. Truy cập `/doctor/follow-ups`
3. ✅ Kiểm tra: Hiển thị danh sách follow-up:
   - Có thể lọc theo ngày, trạng thái
   - Hiển thị: bệnh nhân, ngày hẹn, lý do, trạng thái
4. Click **"Xem hồ sơ"** để mở hồ sơ bệnh nhân
5. ✅ Trong hồ sơ, kiểm tra:
   - Hiển thị section **"Follow-up appointments"**
   - Thông tin lịch sử chẩn đoán, xét nghiệm, đơn thuốc lần trước
6. Tiến hành khám:
   - Xem lại đơn thuốc lần trước
   - Xem kết quả xét nghiệm (nếu có)
   - Cập nhật tình trạng bệnh
   - Quyết định có cần xét nghiệm lại không
   - Kê đơn mới (nếu cần)
7. Sau khi khám xong, click **"Hoàn thành"** trên follow-up
8. ✅ Kiểm tra:
   - Status chuyển thành `completed`
   - Ghi nhận thời gian hoàn thành (`completed_at`)
   - Nếu cần, tạo follow-up tiếp theo

**API Endpoints được sử dụng**:
- `GET /api/follow-up/doctor?date=...&status=...`
- `GET /api/doctor/patients/{patientId}/record` (bao gồm follow_ups)
- `PATCH /api/follow-up/{id}/complete`

---

### 🔵 Test Case 3.4: Bệnh nhân xem lịch hẹn tái khám

**Mục đích**: Bệnh nhân có thể xem lịch hẹn tái khám của mình

**Các bước**:
1. Đăng nhập với tài khoản **PATIENT**
2. Truy cập `/follow-up/patient` (cần thêm route và page)
3. ✅ Kiểm tra: Hiển thị danh sách follow-up:
   - Có thể lọc theo trạng thái
   - Hiển thị: bác sĩ, ngày hẹn, giờ hẹn, lý do, trạng thái
4. ✅ Kiểm tra các trạng thái:
   - `scheduled`: Đã hẹn
   - `confirmed`: Đã xác nhận đến
   - `completed`: Đã hoàn thành
   - `cancelled`: Đã hủy

**API Endpoints được sử dụng**:
- `GET /api/follow-up/patient?status=...`

---

### 🔵 Test Case 3.5: Quy trình tái khám hoàn chỉnh

**Mục đích**: Test toàn bộ quy trình từ đầu đến cuối

**Các bước**:

**Bước 1: Lần khám đầu tiên**
1. Bệnh nhân đặt lịch → đến khám
2. Bác sĩ khám, kê đơn, yêu cầu xét nghiệm (nếu cần)
3. Bác sĩ tạo follow-up: hẹn tái khám sau 1 tuần

**Bước 2: Ngày tái khám**
1. Bệnh nhân đến → nhân viên kiểm tra lịch tái khám tại `/staff/follow-ups`
2. Nhân viên bấm **"Xác nhận bệnh nhân đã đến"**
3. Bệnh nhân được đưa vào danh sách chờ khám

**Bước 3: Bác sĩ tiến hành tái khám**
1. Bác sĩ xem lịch follow-up tại `/doctor/follow-ups`
2. Mở hồ sơ bệnh nhân → xem:
   - Lịch sử chẩn đoán
   - Xét nghiệm lần trước
   - Đơn thuốc lần trước
3. Bác sĩ:
   - Cập nhật tình trạng bệnh
   - Quyết định có cần xét nghiệm lại không
   - Kê đơn mới (nếu cần)
   - Đánh giá mức độ hồi phục
4. Đánh dấu follow-up **"Hoàn thành"**

**Bước 4: Sau khi tái khám**
1. Bệnh nhân qua quầy thanh toán
2. Nhân viên in hóa đơn cho lần tái khám
3. Nếu cần theo dõi tiếp → bác sĩ hẹn tái khám lần 2
4. Nếu bệnh đã khỏi → không cần follow-up nữa

---

## 📝 Checklist Test

### ✅ PHẦN 1 - Đặt lịch
- [ ] Nhân viên tìm bệnh nhân theo SĐT
- [ ] Nhân viên tìm bệnh nhân theo CCCD
- [ ] Đặt lịch cho bệnh nhân đã có
- [ ] Đặt lịch cho bệnh nhân mới (tự động tạo profile)
- [ ] Hiển thị thông tin lịch hẹn sau khi đặt

### ✅ PHẦN 2 - Lịch sử đơn thuốc
- [ ] Bác sĩ xem lịch sử đơn thuốc của bệnh nhân
- [ ] Bác sĩ xem chi tiết từng đơn thuốc
- [ ] Bệnh nhân xem lịch sử điều trị
- [ ] Bệnh nhân xem chi tiết một đơn thuốc
- [ ] Hiển thị đúng thông tin: thuốc, liều dùng, số lượng

### ✅ PHẦN 3 - Tái khám (Follow-up)
- [ ] Bác sĩ tạo lịch hẹn tái khám
- [ ] Nhân viên xác nhận bệnh nhân đến tái khám
- [ ] Bác sĩ xem danh sách follow-up
- [ ] Bác sĩ tiến hành tái khám và hoàn thành
- [ ] Bệnh nhân xem lịch hẹn tái khám
- [ ] Quy trình tái khám hoàn chỉnh từ đầu đến cuối

---

## 🔧 Cách sử dụng API trực tiếp (nếu cần)

### 1. Test Staff Booking

```bash
# Tìm bệnh nhân
curl -X GET "http://localhost:5000/api/booking/staff/find-patient?phone=0123456789" \
  -H "Authorization: Bearer {staff_token}"

# Đặt lịch
curl -X POST "http://localhost:5000/api/booking/staff/book" \
  -H "Authorization: Bearer {staff_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "slot_id": 1,
    "patient_phone": "0123456789",
    "patient_name": "Nguyễn Văn A",
    "reason": "Đặt tại quầy"
  }'
```

### 2. Test Prescription History

```bash
# Bác sĩ xem lịch sử đơn thuốc
curl -X GET "http://localhost:5000/api/doctor/patients/1/prescriptions" \
  -H "Authorization: Bearer {doctor_token}"

# Bệnh nhân xem lịch sử
curl -X GET "http://localhost:5000/api/patients/prescriptions/history" \
  -H "Authorization: Bearer {patient_token}"
```

### 3. Test Follow-up

```bash
# Tạo follow-up
curl -X POST "http://localhost:5000/api/follow-up" \
  -H "Authorization: Bearer {doctor_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "encounter_id": 1,
    "scheduled_date": "2024-02-15",
    "scheduled_time": "14:00",
    "reason": "Theo dõi tình trạng bệnh"
  }'

# Nhân viên xác nhận
curl -X PATCH "http://localhost:5000/api/follow-up/1/confirm" \
  -H "Authorization: Bearer {staff_token}" \
  -H "Content-Type: application/json" \
  -d '{
    "appointment_id": 123
  }'

# Bác sĩ hoàn thành
curl -X PATCH "http://localhost:5000/api/follow-up/1/complete" \
  -H "Authorization: Bearer {doctor_token}"
```

---

## 📌 Lưu ý

1. **Cần có dữ liệu mẫu**: Đảm bảo có:
   - Bác sĩ với lịch làm việc
   - Bệnh nhân với appointments và encounters
   - Prescriptions và lab orders
   - Follow-up appointments

2. **Roles cần thiết**: 
   - ADMIN, DOCTOR, STAFF, PATIENT

3. **Frontend routes**:
   - `/staff/booking` - Đặt lịch thay bệnh nhân
   - `/staff/follow-ups` - Xác nhận tái khám
   - `/prescriptions/history` - Lịch sử đơn thuốc (bệnh nhân)
   - `/doctor/follow-ups` - Lịch hẹn tái khám (bác sĩ)

4. **Nếu gặp lỗi**:
   - Kiểm tra authentication token
   - Kiểm tra quyền truy cập (role)
   - Kiểm tra dữ liệu đầu vào (required fields)
   - Xem console log và network tab trong browser

---

**Chúc bạn test thành công! 🎉**

