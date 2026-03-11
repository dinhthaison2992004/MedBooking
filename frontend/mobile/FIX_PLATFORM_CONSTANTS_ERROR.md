# Hướng dẫn sửa lỗi PlatformConstants

## Lỗi
```
[runtime not ready]: Invariant Violation: TurboModuleRegistry.getEnforcing(...): 'PlatformConstants' could not be found.
```

## Nguyên nhân
- Metro bundler cache bị lỗi
- Native modules chưa được rebuild
- Expo Go không hỗ trợ một số native modules

## Giải pháp

### Bước 1: Dừng Metro bundler
- Nhấn `Ctrl+C` trong terminal đang chạy `expo start`

### Bước 2: Clear cache và rebuild

**Trên Windows (PowerShell):**
```powershell
cd frontend\mobile
npx expo start --clear
```

**Hoặc clear cache thủ công:**
```powershell
# Xóa cache Metro
Remove-Item -Recurse -Force .\.expo
Remove-Item -Recurse -Force .\node_modules\.cache

# Xóa và cài lại node_modules (nếu cần)
Remove-Item -Recurse -Force .\node_modules
npm install

# Start lại
npx expo start --clear
```

### Bước 3: Rebuild app trên điện thoại

**Nếu đang dùng Expo Go:**
1. Đóng app Expo Go hoàn toàn
2. Mở lại Expo Go
3. Quét QR code mới từ terminal

**Nếu đang dùng Development Build:**
1. Rebuild development build:
   ```powershell
   npx expo prebuild --clean
   npx expo run:ios
   # hoặc
   npx expo run:android
   ```

### Bước 4: Kiểm tra expo-constants

Đảm bảo `expo-constants` đã được cài đặt:
```powershell
npm list expo-constants
```

Nếu chưa có, cài đặt:
```powershell
npx expo install expo-constants
```

### Bước 5: Nếu vẫn lỗi - Kiểm tra app.config.js

Đảm bảo `app.config.js` có cấu hình đúng:
```javascript
export default {
  expo: {
    // ... các config khác
    plugins: [
      // Không cần thêm gì, expo-constants tự động được link
    ]
  }
};
```

## Lưu ý

1. **Expo Go limitations**: Một số native modules không được hỗ trợ trong Expo Go. Nếu vẫn lỗi, cần tạo Development Build.

2. **Development Build**: Nếu app sử dụng nhiều native modules, nên dùng Development Build thay vì Expo Go:
   ```powershell
   npx expo prebuild
   npx expo run:ios
   # hoặc
   npx expo run:android
   ```

3. **Cache issues**: Nếu vẫn lỗi sau khi clear cache, thử:
   - Xóa folder `.expo`
   - Xóa `node_modules` và cài lại
   - Xóa cache npm: `npm cache clean --force`

## Test

Sau khi fix, test lại app:
1. Mở app trên điện thoại
2. Kiểm tra console không còn lỗi `PlatformConstants`
3. Test các chức năng cần `expo-constants` (như lấy API URL từ config)


