# 🔧 Sửa lỗi expo-linear-gradient

## Vấn đề
- `Unable to resolve "expo-linear-gradient" from "src\screens\HomeScreen.js"`
- HomeScreen.js sử dụng LinearGradient nhưng package chưa được cài đặt

## Giải pháp: Cài đặt expo-linear-gradient

### Bước 1: Mở Command Prompt (cmd)
1. Nhấn `Win + R`
2. Gõ `cmd` và nhấn Enter
3. Chuyển đến thư mục mobile:
```cmd
cd C:\đoanchuyennganh\main\DACN_MedBooking\frontend\mobile
```

### Bước 2: Cài đặt expo-linear-gradient
```cmd
npm install expo-linear-gradient@~14.0.0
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
- `expo-linear-gradient` được sử dụng trong HomeScreen.js cho hero section
- Phiên bản ~14.0.0 tương thích với Expo SDK 54
- Sử dụng Command Prompt (cmd) thay vì PowerShell

