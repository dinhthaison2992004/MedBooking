# 📋 HƯỚNG DẪN CẤU HÌNH SEPAY WEBHOOK

## 🔵 Tổng quan

Hệ thống đã được cấu hình để nhận webhook từ Sepay tại URL:
```
https://your-domain.com/api/sepay/webhook
```

## 📌 Cấu hình trên Sepay

### 1. Thông tin Webhook

- **Tên webhook**: `benhvien` (hoặc tên bạn muốn)
- **Loại sự kiện**: `Có tiền vào` (Money received)
- **Gọi đến (Callback URL)**: `https://your-domain.com/api/sepay/webhook`
  - ⚠️ **Lưu ý**: Thay `your-domain.com` bằng domain thực tế của bạn
  - Ví dụ với devtunnels: `https://jmcnnhmj-5000.asse.devtunnels.ms/api/sepay/webhook`
- **TK Ngân hàng**: MBBank - 0828258488 - BUI CAO QUY

### 2. Có thể cấu hình nhiều webhook với cùng URL?

**✅ CÓ** - Bạn có thể cấu hình 2 hoặc nhiều webhook với cùng URL callback.

**Ví dụ:**
- Webhook 1: `benhvien` → `https://your-domain.com/api/sepay/webhook`
- Webhook 2: `webclone1` → `https://your-domain.com/api/sepay/webhook`

**Tại sao an toàn?**
- Sepay sẽ gửi webhook đến **TẤT CẢ** các webhook đã cấu hình
- Nhưng hệ thống đã có cơ chế kiểm tra `transaction_id` trùng
- Nếu webhook đã được xử lý, hệ thống sẽ **bỏ qua** (không xử lý lại)
- **Kết quả**: An toàn, không bị thanh toán trùng

### 3. QR Code tài khoản

QR code trên Sepay sẽ hiển thị:
- **Tài khoản**: 0828258488
- **Ngân hàng**: MBBank
- **Chủ tài khoản**: BUI CAO QUY

Khi bệnh nhân quét QR và chuyển khoản:
1. Bệnh nhân quét QR → App ngân hàng tự điền thông tin
2. Bệnh nhân nhập **nội dung chuyển khoản** = **Mã hóa đơn** (VD: INV_2025_00345)
3. Bệnh nhân xác nhận chuyển khoản
4. Sepay nhận tiền → Gửi webhook về hệ thống
5. Hệ thống tự động:
   - Tìm hóa đơn theo nội dung CK (mã hóa đơn)
   - Kiểm tra số tiền khớp
   - Kiểm tra transaction_id chưa xử lý
   - Đánh dấu hóa đơn = **Paid**
   - Cập nhật trạng thái encounter = **Completed**

## 🔧 Cấu hình Environment Variables

**QUAN TRỌNG:** Để dùng QR code thật từ Sepay (như hình bạn đã gửi), bạn PHẢI cấu hình API key.

Thêm vào file `.env` của backend (trong thư mục `DACN_MedBooking/backend/.env`):

```env
# Sepay Configuration - BẮT BUỘC để dùng QR code thật
SEPAY_API_KEY=your_sepay_api_key_here
SEPAY_API_URL=https://api.sepay.vn
SEPAY_ACCOUNT_NUMBER=0828258488
SEPAY_ACCOUNT_NAME=BUI CAO QUY
SEPAY_BANK_NAME=MBBank
SEPAY_WEBHOOK_SECRET=your_webhook_secret_here
```

**Lưu ý:**
- Nếu **KHÔNG có** `SEPAY_API_KEY`: Hệ thống sẽ dùng QR code mock (có cảnh báo màu vàng)
- Nếu **CÓ** `SEPAY_API_KEY`: Hệ thống sẽ gọi API Sepay thật để tạo QR code (như hình bạn đã gửi)
- Sau khi thêm API key, **restart backend** để load cấu hình mới

## ✅ Kiểm tra QR Code thật hoạt động

### Bước 1: Cấu hình API Key
1. Lấy API key từ Sepay dashboard (https://sepay.vn)
2. Thêm vào file `.env`:
   ```env
   SEPAY_API_KEY=your_actual_api_key_here
   ```
3. Restart backend:
   ```bash
   cd DACN_MedBooking/backend
   npm run dev
   ```

### Bước 2: Test tạo QR code thật
1. Mở trang "Đơn cần thanh toán" trong hệ thống
2. Tạo hóa đơn cho một encounter
3. Chọn "Chuyển khoản QR (Sepay)"
4. Bấm "Tạo QR Code"
5. **Kết quả mong đợi:**
   - ✅ QR code thật từ Sepay hiển thị (như hình bạn đã gửi)
   - ✅ Không có cảnh báo màu vàng "QR Code Test"
   - ✅ Console backend log: `📞 Calling Sepay API to generate real QR code...`
   - ✅ Console backend log: `✅ Sepay API response: {...}`

### Bước 3: Test thanh toán
1. Quét QR code bằng app ngân hàng
2. Chuyển khoản với nội dung = mã hóa đơn (VD: `INV_2025_00001`)
3. Bấm "Kiểm tra thanh toán" trong hệ thống
4. Kiểm tra logs backend để xem webhook có nhận được không:

```bash
# Logs sẽ hiển thị:
📨 Received Sepay webhook: {...}
✅ Webhook processed successfully: { invoice_code: 'INV_2025_00001', ... }
```

## 🔍 Troubleshooting

### QR code vẫn hiển thị "QR Code Test" (màu vàng)
- **Nguyên nhân:** Chưa có `SEPAY_API_KEY` trong `.env`
- **Giải pháp:** Thêm `SEPAY_API_KEY=your_key` vào `.env` và restart backend

### Lỗi "Sepay API key không hợp lệ"
- **Nguyên nhân:** API key sai hoặc đã hết hạn
- **Giải pháp:** Kiểm tra lại API key trong Sepay dashboard

### Lỗi "Không thể kết nối đến Sepay API"
- **Nguyên nhân:** Backend không có internet hoặc `SEPAY_API_URL` sai
- **Giải pháp:** Kiểm tra kết nối internet và URL API

## 🛡️ Bảo mật

1. **Signature Verification**: Hệ thống verify signature từ Sepay (nếu có webhookSecret)
2. **Transaction ID Check**: Kiểm tra transaction_id đã xử lý chưa (tránh trùng)
3. **Amount Check**: Kiểm tra số tiền phải khớp với hóa đơn (±1000đ)
4. **Invoice Lock**: Hóa đơn bị khóa sau khi tạo QR (không cho sửa số tiền)

## 📝 Lưu ý quan trọng

1. **URL Webhook**: Phải là URL công khai (public), không thể dùng `localhost`
   - ✅ Dùng: `https://jmcnnhmj-5000.asse.devtunnels.ms/api/sepay/webhook`
   - ❌ Không dùng: `http://localhost:5000/api/sepay/webhook`

2. **Nội dung chuyển khoản**: Phải chính xác = mã hóa đơn
   - Ví dụ: `INV_2025_00345`
   - Hệ thống tìm hóa đơn theo nội dung này

3. **Số tiền**: Phải khớp với tổng tiền hóa đơn (±1000đ cho phép sai số)

4. **Transaction ID**: Mỗi giao dịch Sepay có transaction_id duy nhất
   - Hệ thống lưu transaction_id để tránh xử lý trùng

