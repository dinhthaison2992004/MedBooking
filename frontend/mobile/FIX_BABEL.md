# 🔧 Sửa lỗi babel-preset-expo

## Vấn đề
- `Cannot find module 'babel-preset-expo'`
- Thiếu babel preset cần thiết cho Expo

## Giải pháp: Cài đặt babel-preset-expo

### Bước 1: Mở Command Prompt (cmd)
1. Nhấn `Win + R`
2. Gõ `cmd` và nhấn Enter
3. Chuyển đến thư mục mobile:
```cmd
cd C:\đoanchuyennganh\main\DACN_MedBooking\frontend\mobile
```

### Bước 2: Cài đặt babel-preset-expo
```cmd
npm install --save-dev babel-preset-expo@~11.0.0
```

### Bước 3: Nếu vẫn gặp lỗi, cài đặt tất cả dependencies
```cmd
npm install
```

### Bước 4: Chạy Expo
```cmd
npx expo start
```

## Lưu ý:
- `babel-preset-expo` là dependency cần thiết cho Expo
- Phiên bản ~11.0.0 tương thích với Expo SDK 54
- Sử dụng Command Prompt (cmd) thay vì PowerShell

