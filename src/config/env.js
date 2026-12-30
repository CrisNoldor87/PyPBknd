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
  // Parámetros económicos de Colombia 2026 (sobreescribibles por env)
  smmlvCop: Number(process.env.SMMLV_COP || 1750905),
  uvbCop: Number(process.env.UVB_COP || 12110),
  c14UvbFactor: Number(process.env.C14_UVB_FACTOR || 52.29),
  // Endpoints opcionales para indicadores BanRep (SDMX / Socrata)
  banrepTpmUrl: process.env.BANREP_TPM_URL || '',
  banrepUvrUrl: process.env.BANREP_UVR_URL || '',
  banrepDtfUrl: process.env.BANREP_DTF_URL || '',
};
