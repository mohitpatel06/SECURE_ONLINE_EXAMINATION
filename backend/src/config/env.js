import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT) || 5000,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/secure-exam',
  jwtSecret: process.env.JWT_SECRET || 'dev-super-secret-jwt-key-min-32-chars-long-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'no-reply@secureexamportal.edu',
  },
  adminSeed: {
    email: process.env.ADMIN_EMAIL || 'admin@secureexam.edu',
    password: process.env.ADMIN_PASSWORD || 'Admin@Secure2026',
    name: process.env.ADMIN_NAME || 'Chief Examination Controller',
  },
};
