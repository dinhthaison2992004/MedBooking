const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config(); // Load biến môi trường từ .env

// Cho phép dùng DATABASE_URL (ví dụ Render/Neon/Heroku) hoặc từng biến rời
const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);

const commonOptions = {
  dialect: 'postgres',
  logging: false,
  pool: {
    max: Number(process.env.DB_POOL_MAX) || 10,
    min: Number(process.env.DB_POOL_MIN) || 0,
    acquire: Number(process.env.DB_POOL_ACQUIRE_MS) || 30000,
    idle: Number(process.env.DB_POOL_IDLE_MS) || 10000,
  },
};

// Thiết lập SSL khi cần (nhiều dịch vụ Postgres yêu cầu SSL)
const sslEnabled = String(process.env.DB_SSL || '').toLowerCase() === 'true' || hasDatabaseUrl;
if (sslEnabled) {
  commonOptions.dialectOptions = {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  };
}

let sequelize;

if (hasDatabaseUrl) {
  sequelize = new Sequelize(process.env.DATABASE_URL, commonOptions);
} else {
  const required = ['DB_NAME', 'DB_USER', 'DB_PASSWORD'];
  const missing = required.filter((k) => !process.env[k] || process.env[k].trim() === '');
  if (missing.length) {
    console.error(`❌ Thiếu biến môi trường: ${missing.join(', ')}. Vui lòng cấu hình trong .env`);
  }

  sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      ...commonOptions,
    }
  );
}

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ PostgreSQL connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    throw error;
  }
};

module.exports = { sequelize, connectDB };
