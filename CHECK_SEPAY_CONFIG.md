# 🔍 KIỂM TRA CẤU HÌNH SEPAY

## Bước 1: Kiểm tra file .env

File `.env` phải nằm trong thư mục `DACN_MedBooking/backend/.env`

Mở file và kiểm tra có dòng này không:
```env
SEPAY_API_KEY=your_actual_api_key_here
```

**QUAN TRỌNG:**
- Không có dấu ngoặc kép `"` hoặc `'` quanh API key
- Không có khoảng trắng thừa
- API key phải là chuỗi thực từ Sepay dashboard

## Bước 2: Kiểm tra backend logs khi khởi động

Khi backend khởi động, bạn sẽ thấy log:
```
🔧 Sepay Configuration: {
  apiUrl: 'https://api.sepay.vn',
  accountNumber: '0828258488',
  accountName: 'BUI CAO QUY',
  bankName: 'MBBank',
  hasApiKey: true,  ← PHẢI LÀ true
  hasWebhookSecret: true
}
```

Nếu `hasApiKey: false` → API key chưa được load đúng.

## Bước 3: Kiểm tra khi tạo QR code

Khi bấm "Tạo QR Code", backend sẽ log:

**Nếu CÓ API key:**
```
📞 Calling Sepay API to generate real QR code...
✅ Sepay API response: {...}
```

**Nếu KHÔNG có API key:**
```
⚠️ Sepay API key chưa được cấu hình. Sử dụng QR code mock để test.
📱 Generated mock QR code for testing: {...}
```

## Bước 4: Cách sửa

1. **Thêm API key vào .env:**
   ```env
   SEPAY_API_KEY=your_sepay_api_key_from_dashboard
   ```

2. **Restart backend:**
   ```bash
   cd DACN_MedBooking/backend
   # Dừng backend (Ctrl+C)
   npm run dev
   ```

3. **Kiểm tra lại:**
   - Xem console backend có log `hasApiKey: true` không
   - Tạo QR code mới
   - Kiểm tra không còn cảnh báo "QR Code Test" màu vàng

## Lấy API key từ Sepay

1. Đăng nhập vào Sepay dashboard: https://sepay.vn
2. Vào phần "API" hoặc "Developer"
3. Copy API key
4. Paste vào file `.env`

