# MedBooking - Healthcare Management Platform

MedBooking là một nền tảng quản lý chăm sóc sức khỏe toàn diện, được xây dựng với kiến trúc full-stack hiện đại. Dự án bao gồm backend API, web application và mobile application.

## 🏗️ Kiến trúc dự án

```
MedBooking/
├── backend/                    # Backend API (Node.js + Express)
├── frontend/
│   ├── web/                    # Web Application (React + Vite)
│   └── mobile/                  # Mobile App (React Native + Expo)
├── README.md
└── .gitignore
```

## 🚀 Tính năng chính

### Backend API
- **Authentication & Authorization**: JWT-based authentication
- **User Management**: Đăng ký, đăng nhập, quản lý profile
- **Product Management**: CRUD operations cho sản phẩm y tế
- **Database**: PostgreSQL với Sequelize ORM
- **Security**: Password hashing, input validation, error handling

### Web Application
- **Modern UI**: React 18 + Tailwind CSS
- **State Management**: React Query cho data fetching
- **Authentication**: Protected routes và user context
- **Responsive Design**: Mobile-first approach
- **Components**: Reusable UI components

### Mobile Application
- **Cross-platform**: React Native + Expo
- **Navigation**: React Navigation với Tab và Stack navigators
- **Offline Support**: AsyncStorage cho data persistence
- **Native Features**: Camera, notifications, device APIs

## 🛠️ Công nghệ sử dụng

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Sequelize
- **Authentication**: JWT (jsonwebtoken)
- **Security**: bcryptjs, express-validator
- **Environment**: dotenv

### Frontend Web
- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: React Query
- **Routing**: React Router DOM
- **Forms**: React Hook Form
- **Notifications**: React Hot Toast

### Frontend Mobile
- **Framework**: React Native
- **Platform**: Expo
- **Navigation**: React Navigation
- **Storage**: AsyncStorage
- **UI**: Custom components với React Native
- **Gradients**: Expo Linear Gradient

## 📦 Cài đặt và chạy dự án

### Yêu cầu hệ thống
- Node.js (v16 trở lên)
- PostgreSQL
- npm hoặc yarn
- Expo CLI (cho mobile app)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Cấu hình các biến môi trường trong .env
npm run dev
```

Backend sẽ chạy tại `http://localhost:5000`

### 2. Web Application Setup

```bash
cd frontend/web
npm install
npm run dev
```

Web app sẽ chạy tại `http://localhost:3000`

### 3. Mobile Application Setup

```bash
cd frontend/mobile
npm install
npx expo start
```

Sử dụng Expo Go app để test trên thiết bị thật hoặc chạy trên simulator.

## 🔧 Cấu hình môi trường

### Backend (.env)
```env
NODE_ENV=development
PORT=5000
DB_NAME=medbooking
DB_USER=postgres
DB_PASSWORD=password
DB_HOST=localhost
DB_PORT=5432
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
CORS_ORIGIN=http://localhost:3000
```

### Frontend Web (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## 📱 API Endpoints

### Authentication
- `POST /api/users/register` - Đăng ký user mới
- `POST /api/users/login` - Đăng nhập
- `GET /api/users/profile` - Lấy thông tin profile
- `PUT /api/users/profile` - Cập nhật profile

### Products
- `GET /api/products` - Lấy danh sách sản phẩm
- `GET /api/products/:id` - Lấy chi tiết sản phẩm
- `POST /api/products` - Tạo sản phẩm mới
- `PUT /api/products/:id` - Cập nhật sản phẩm
- `DELETE /api/products/:id` - Xóa sản phẩm

## 🗂️ Cấu trúc thư mục chi tiết

### Backend
```
backend/
├── config/
│   └── db.js                 # Database connection
├── controllers/
│   ├── userController.js     # User business logic
│   └── productController.js  # Product business logic
├── middlewares/
│   ├── authMiddleware.js     # JWT authentication
│   └── errorMiddleware.js    # Error handling
├── models/
│   ├── userModel.js          # User schema
│   └── productModel.js       # Product schema
├── routes/
│   ├── userRoutes.js         # User routes
│   └── productRoutes.js      # Product routes
├── utils/
│   └── generateToken.js      # JWT token generation
├── server.js                 # Main server file
└── package.json
```

### Frontend Web
```
frontend/web/
├── public/
├── src/
│   ├── components/           # Reusable components
│   ├── pages/               # Page components
│   ├── services/            # API services
│   ├── hooks/               # Custom hooks
│   ├── styles/              # Global styles
│   ├── App.jsx              # Main app component
│   └── main.jsx             # Entry point
├── package.json
└── vite.config.js
```

### Frontend Mobile
```
frontend/mobile/
├── src/
│   ├── screens/             # Screen components
│   ├── components/          # Reusable components
│   ├── navigation/          # Navigation setup
│   ├── services/           # API services
│   ├── hooks/              # Custom hooks
│   └── styles/             # Global styles
├── App.js                   # Main app component
├── package.json
└── app.json
```

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Web app tests
cd frontend/web
npm test

# Mobile app tests
cd frontend/mobile
npm test
```

## 🚀 Deployment

### Backend
- Deploy lên Heroku, Railway, hoặc DigitalOcean
- Cấu hình PostgreSQL database cho production
- Set up environment variables

### Web App
- Build và deploy lên Vercel, Netlify, hoặc AWS
- Cấu hình API URL cho production

### Mobile App
- Build APK/IPA với Expo Build Service
- Deploy lên App Store và Google Play Store

## 🤝 Contributing

1. Fork repository
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

## 👥 Authors

- **Your Name** - *Initial work* - [YourGitHub](https://github.com/yourusername)

## 🙏 Acknowledgments

- React team cho framework tuyệt vời
- Expo team cho mobile development tools
- MongoDB team cho database solution
- Tất cả contributors và open source community
