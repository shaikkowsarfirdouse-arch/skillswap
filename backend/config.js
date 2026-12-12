import dotenv from 'dotenv';
dotenv.config();

const environment = process.env.NODE_ENV || 'development';

const config = {
  environment,
  corsOrigin: process.env.FRONTEND_URL || 'http://localhost:5173',
  redis: {
    url: process.env.REDIS_URL || '',
  },
  port: Number(process.env.PORT) || 8000,
  mongoUri: process.env.MONGODB_URI || process.env.MONGO_URI || '',
  jwtSecret:
    process.env.JWT_SECRET ||
    (environment !== 'production' ? 'skillswap-dev-jwt-secret-change-in-prod' : ''),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
};

export default config;