# Hướng dẫn chạy Expo Mobile App

## 1. Cài đặt dependencies

```bash
cd DACN_MedBooking/frontend/mobile
npm install
```

## 2. Cài đặt Expo CLI (nếu chưa có)

```bash
npm install -g @expo/cli
```

## 3. Tạo assets cần thiết

Tạo thư mục `assets` và thêm các file sau:
- `icon.png` (1024x1024px) - App icon
- `splash.png` (1242x2436px) - Splash screen
- `adaptive-icon.png` (1024x1024px) - Android adaptive icon
- `favicon.png` (48x48px) - Web favicon

## 4. Cấu hình IP address

Trong file `src/services/api.js`, thay đổi IP address:
```javascript
const API_BASE_URL = 'http://YOUR_IP_ADDRESS:5000/api'
```

Để tìm IP address của máy tính:
- Windows: `ipconfig`
- Mac/Linux: `ifconfig`

## 5. Chạy Expo development server

```bash
# Chạy Expo development server
npm start
# hoặc
expo start
```

## 6. Kết nối với mobile device

### Cách 1: Expo Go App (Khuyến nghị cho development)
1. Cài đặt Expo Go trên điện thoại
2. Quét QR code từ terminal/browser
3. App sẽ tự động load trên điện thoại

### Cách 2: Development Build
1. Cài đặt EAS CLI: `npm install -g eas-cli`
2. Login: `eas login`
3. Build development client: `eas build --profile development --platform android`
4. Cài đặt APK trên điện thoại

## 7. Troubleshooting

### Lỗi kết nối API
- Kiểm tra IP address trong `api.js`
- Đảm bảo backend server đang chạy
- Kiểm tra firewall settings

### Lỗi Metro bundler
```bash
# Clear cache
expo start --clear
```

### Lỗi dependencies
```bash
# Xóa node_modules và cài lại
rm -rf node_modules
npm install
```

## 8. Scripts có sẵn

- `npm start` - Chạy Expo development server
- `npm run android` - Chạy trên Android emulator
- `npm run ios` - Chạy trên iOS simulator
- `npm run web` - Chạy trên web browser

## 9. Cấu trúc project

```
mobile/
├── App.js                 # Entry point
├── app.json              # Expo configuration
├── eas.json              # EAS build configuration
├── babel.config.js       # Babel configuration
├── metro.config.js       # Metro bundler configuration
├── assets/               # App assets (icons, images)
└── src/
    ├── screens/          # Screen components
    ├── hooks/            # Custom hooks
    ├── services/         # API services
    └── styles/           # Global styles
```

## 10. Development Tips

1. **Hot Reload**: App sẽ tự động reload khi code thay đổi
2. **Debugging**: Sử dụng React Native Debugger hoặc Flipper
3. **Performance**: Sử dụng `expo start --tunnel` nếu có vấn đề network
4. **Testing**: Test trên cả Android và iOS devices
