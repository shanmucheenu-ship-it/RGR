import dotenv from 'dotenv'
import path from 'path'

// Load .env from server or root
dotenv.config()
dotenv.config({ path: path.resolve(process.cwd(), '../.env') })

const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)
const DEV_JWT_FALLBACK = 'rgr_camera_rental_jwt_secret_2026'

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET === DEV_JWT_FALLBACK)) {
  throw new Error('FATAL: JWT_SECRET must be explicitly set to a strong secret in production.')
}

export const ENV = {
  PORT: Number(process.env.PORT) || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL || 'file:local.db',
  TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN || '',
  JWT_SECRET: process.env.JWT_SECRET || DEV_JWT_FALLBACK,
  WHATSAPP_TOKEN: process.env.WHATSAPP_TOKEN || '',
  WHATSAPP_PHONE_ID: process.env.WHATSAPP_PHONE_ID || '',
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
  TWILIO_WHATSAPP_FROM: process.env.TWILIO_WHATSAPP_FROM || '',
  WHATSAPP_VERIFY_TOKEN: process.env.WHATSAPP_VERIFY_TOKEN || 'rgr_verify_token_2026',
  WHATSAPP_APP_SECRET: process.env.WHATSAPP_APP_SECRET || '',
  WHATSAPP_TEMPLATE_CUSTOMER_REMINDER:
    process.env.WHATSAPP_TEMPLATE_CUSTOMER_REMINDER || 'rgr_customer_return_reminder',
  WHATSAPP_TEMPLATE_ADMIN_ALERT:
    process.env.WHATSAPP_TEMPLATE_ADMIN_ALERT || 'rgr_admin_return_check',
  WHATSAPP_TEMPLATE_ADMIN_CONFIRM:
    process.env.WHATSAPP_TEMPLATE_ADMIN_CONFIRM || 'rgr_admin_return_confirm',
  WHATSAPP_TEMPLATE_LANGUAGE: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en',
  WHATSAPP_ADMIN_NUMBERS: process.env.WHATSAPP_ADMIN_NUMBERS || '',
  CRON_SECRET: process.env.CRON_SECRET || '',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@rgr.com',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'admin123',
  CLIENT_URL:
    process.env.CLIENT_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:5173'),
  ADMIN_URL: process.env.ADMIN_URL || 'http://localhost:5174',
  CORS_ORIGINS: process.env.CORS_ORIGINS || '',
}
