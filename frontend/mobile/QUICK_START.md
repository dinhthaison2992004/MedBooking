# 🚀 Quick Start - Expo Mobile App

## Bước 1: Cài đặt dependencies
```bash
cd DACN_MedBooking/frontend/mobile
npm install
```

## Bước 2: Cấu hình IP address
1. Tìm IP address của máy tính:
   - Windows: `ipconfig` → tìm "IPv4 Address"
   - Mac/Linux: `ifconfig` → tìm "inet"

2. Cập nhật file `src/services/api.js`:
```javascript
const API_BASE_URL = 'http://YOUR_IP:5000/api' // Thay YOUR_IP bằng IP thực
```

## Bước 3: Chạy Expo
```bash
# Cách 1: Sử dụng npm
npm start

# Cách 2: Sử dụng Expo CLI
npx expo start

# Cách 3: Double-click file start_expo.bat
```

## Bước 4: Kết nối với điện thoại

### Option A: Expo Go (Khuyến nghị)
1. Cài đặt **Expo Go** từ App Store/Google Play
2. Quét QR code từ terminal
3. App sẽ tự động load

### Option B: Development Build
1. Cài đặt EAS CLI: `npm install -g eas-cli`
2. Login: `eas login`
3. Build: `eas build --profile development --platform android`
4. Cài đặt APK trên điện thoại

## 🔧 Troubleshooting

### Lỗi "Metro bundler"
```bash
npx expo start --clear
```

### Lỗi kết nối API
- Kiểm tra IP address trong `api.js`
- Đảm bảo backend đang chạy trên port 5000
- Kiểm tra firewall

### Lỗi dependencies
```bash
rm -rf node_modules
npm install
```

## 📱 Test trên thiết bị

1. **Android**: Sử dụng Expo Go hoặc development build
2. **iOS**: Sử dụng Expo Go (cần Apple ID)
3. **Web**: `npm run web` để test trên browser

## 🎯 Next Steps

1. Tạo assets (icon, splash screen) trong thư mục `assets/`
2. Cấu hình push notifications
3. Setup EAS Build cho production
4. Test trên nhiều thiết bị khác nhau
