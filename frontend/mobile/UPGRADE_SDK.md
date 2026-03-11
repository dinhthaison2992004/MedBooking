# 🔄 Upgrade Expo SDK từ 49 lên 54

## Vấn đề
- Expo Go app trên điện thoại: SDK 54.0.0
- Project hiện tại: SDK 49.0.0
- **Không tương thích!**

## Giải pháp: Upgrade project lên SDK 54

### Bước 1: Cài đặt lại dependencies
```cmd
cd C:\đoanchuyennganh\main\DACN_MedBooking\frontend\mobile

# Xóa cache cũ
rmdir /s /q node_modules
del package-lock.json

# Cài đặt dependencies mới
npm install
```

### Bước 2: Chạy Expo
```cmd
npx expo start
```

### Bước 3: Test trên điện thoại
1. Mở Expo Go app
2. Quét QR code
3. App sẽ load thành công!

## Nếu vẫn gặp lỗi:

### Cách 1: Clear cache và chạy
```cmd
npx expo start --clear
```

### Cách 2: Cài đặt Expo CLI mới nhất
```cmd
npm install -g @expo/cli@latest
expo start
```

### Cách 3: Sử dụng development build
```cmd
npx expo install --fix
npx expo start
```

## Lưu ý:
- SDK 54 tương thích với React Native 0.76.1
- Tất cả dependencies đã được cập nhật
- Web support đã được loại bỏ (chỉ mobile)

