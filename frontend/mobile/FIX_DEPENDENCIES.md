# 🔧 Sửa lỗi dependencies - Hướng dẫn thủ công

## Vấn đề
- `@react-native-async-storage/async-storage@1.25.0` không tồn tại
- Cần sử dụng phiên bản chính xác

## Giải pháp: Chạy thủ công trong Command Prompt

### Bước 1: Mở Command Prompt (cmd)
1. Nhấn `Win + R`
2. Gõ `cmd` và nhấn Enter
3. Chuyển đến thư mục mobile:
```cmd
cd C:\đoanchuyennganh\main\DACN_MedBooking\frontend\mobile
```

### Bước 2: Xóa cache và cài lại
```cmd
# Xóa node_modules và package-lock.json
rmdir /s /q node_modules
del package-lock.json

# Cài đặt dependencies với phiên bản chính xác
npm install @react-native-async-storage/async-storage@1.23.1
npm install
```

### Bước 3: Nếu vẫn gặp lỗi, sử dụng Expo CLI
```cmd
# Cài đặt Expo CLI mới nhất
npm install -g @expo/cli@latest

# Sử dụng Expo để cài đặt dependencies
npx expo install --fix
```

### Bước 4: Chạy Expo
```cmd
npx expo start
```

## Phiên bản chính xác cho SDK 54:
- `expo`: ~54.0.0
- `react`: 18.3.1
- `react-native`: 0.76.1
- `@react-native-async-storage/async-storage`: 1.23.1
- `expo-status-bar`: ~2.0.0
- `expo-constants`: ~17.0.0
- `expo-device`: ~6.0.0
- `expo-linking`: ~7.0.0

## Lưu ý:
- Sử dụng Command Prompt (cmd) thay vì PowerShell
- Đảm bảo Node.js và npm hoạt động bình thường
- Nếu vẫn gặp lỗi, thử xóa toàn bộ node_modules và cài lại

