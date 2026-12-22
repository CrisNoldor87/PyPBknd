import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pyp_lounge',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  adminApiKey: process.env.ADMIN_API_KEY || 'pyp-lounge-dev-key-change-me',
  socrataAppToken: process.env.SOCRATA_APP_TOKEN || '',
  twelveDataApiKey: process.env.TWELVE_DATA_API_KEY || '',
  enableCron: process.env.ENABLE_CRON !== 'false',
};
