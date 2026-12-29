import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { ENV } from './config/env.js'
import { runMigrations } from './db/migrate.js'
import { runSeed } from './db/seed.js'
import { authRouter } from './routes/auth.routes.js'
import { adminRouter } from './routes/admin.routes.js'
import { bookingRouter } from './routes/booking.routes.js'
import { webhookRouter } from './routes/webhook.routes.js'
import { WhatsAppService } from './services/whatsapp.js'
import { runReturnAlertDispatcher } from './services/returnAlerts.js'
import { db } from './db/client.js'

const app = express()

// Build explicit CORS allowlist (never unrestricted wildcard with credentials)
function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    ENV.CLIENT_URL,
    ENV.ADMIN_URL,
  ])
  if (ENV.CORS_ORIGINS) {
    for (const o of ENV.CORS_ORIGINS.split(',')) {
      const trimmed = o.trim()
      if (trimmed) origins.add(trimmed)
    }
  }
  return origins
}

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  if (ENV.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
  next()
})

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      const allowed = getAllowedOrigins()
      if (allowed.has(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`))
    },
    credentials: true,
  })
)

app.use(cookieParser())
app.use(
  express.json({
    limit: '10mb',
    verify: (req: any, _res, buf) => {
      req.rawBody = buf
    },
  })
)
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Share one initialization per warm instance. Retry after transient failures.
let initializing: Promise<void> | undefined
async function initializeDatabase() {
  if (process.env.VERCEL) {
    if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN ||
        ENV.TURSO_DATABASE_URL.startsWith('file:') || !process.env.ADMIN_PASSWORD) {
      throw new Error('Missing remote database or admin configuration')
    }
    const schema = await db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='rgr_bootstrap'")
    if (schema.rows.length) {
      const ready = await db.execute("SELECT 1 FROM rgr_bootstrap WHERE version=1")
      if (ready.rows.length) return
    }
  }
  await runMigrations()
  await runSeed()
  if (process.env.VERCEL) {
    await db.execute('CREATE TABLE IF NOT EXISTS rgr_bootstrap (version INTEGER PRIMARY KEY)')
    await db.execute('INSERT OR IGNORE INTO rgr_bootstrap (version) VALUES (1)')
  }
}

export function ensureInitialized() {
  if (!initializing) {
    initializing = initializeDatabase().catch(error => {
      initializing = undefined
      throw error
    })
  }
  return initializing
}

app.use('/api', async (_req, res, next) => {
  if (!process.env.VERCEL) return next()
  try {
    await ensureInitialized()
    next()
  } catch (error) {
    console.error('Database initialization failed:', error instanceof Error ? error.message : 'unknown')
    res.status(503).json({ success: false, message: 'Database unavailable' })
  }
})

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    whatsappConfigured: WhatsAppService.isConfigured(),
    database: ENV.TURSO_DATABASE_URL.startsWith('file:') ? 'local_sqlite' : 'turso_remote',
  })
})

// Public read-only catalog & store settings for customer website synchronization
app.get('/api/public/equipment', async (_req, res) => {
  try {
    const result = await db.execute(
      'SELECT id, name, name_tamil, type, category, brand, model, daily_rate, security_deposit, discount_percent, total_count, available_count, status, is_featured, image_url, specs, description, description_tamil FROM equipment WHERE (is_archived = 0 OR is_archived IS NULL) AND (is_visible = 1 OR is_visible IS NULL) ORDER BY is_featured DESC, type, id'
    )
    return res.json({ success: true, items: result.rows })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load equipment' })
  }
})

app.get('/api/public/settings', async (_req, res) => {
  try {
    const result = await db.execute('SELECT key, value FROM store_settings')
    const settings: Record<string, any> = {}
    for (const row of result.rows as any[]) {
      try {
        settings[row.key] = JSON.parse(row.value)
      } catch {
        settings[row.key] = row.value
      }
    }
    return res.json({ success: true, settings })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load store settings' })
  }
})

// Routes
app.use('/api/admin/auth', authRouter)
app.use('/api/admin', adminRouter)
app.use('/api/bookings', bookingRouter)
app.use('/api/whatsapp/webhook', webhookRouter)

// External Scheduler Endpoint (Vercel Hobby-compatible via GitHub Actions / cron-job.org)
app.post('/api/cron/return-alerts', async (req, res) => {
  const authHeader = req.headers.authorization || ''
  if (!ENV.CRON_SECRET || authHeader !== `Bearer ${ENV.CRON_SECRET}`) {
    return res.status(401).json({ success: false, message: 'Unauthorized cron trigger' })
  }
  try {
    const result = await runReturnAlertDispatcher()
    return res.json({ success: true, result })
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message })
  }
})

// Error Handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[SERVER ERROR]', err)
  const isCors = typeof err?.message === 'string' && err.message.includes('not allowed by CORS')
  res.status(isCors ? 403 : 500).json({
    success: false,
    message: isCors ? 'CORS policy blocked this origin' : 'Internal server error',
  })
})

// Initialize DB and Start Server for standalone environments
async function start() {
  try {
    await ensureInitialized()

    app.listen(ENV.PORT, () => {
      console.log(`===============================================`)
      console.log(`  RGR Camera Rental Server listening on port ${ENV.PORT}`)
      console.log(`  Health Check: http://localhost:${ENV.PORT}/api/health`)
      console.log(`  Admin Email:  ${ENV.ADMIN_EMAIL}`)
      console.log(`  Database:     ${ENV.TURSO_DATABASE_URL}`)
      console.log(`  WhatsApp:     ${WhatsAppService.isConfigured() ? 'Live Connected' : 'Mock Mode (logged)'}`)
      console.log(`===============================================`)
    })

    // Local standalone scheduler (Asia/Kolkata check every 60s)
    setInterval(() => {
      runReturnAlertDispatcher().catch(err => console.error('[RETURN ALERT SCHEDULER]', err))
    }, 60 * 1000)
  } catch (err) {
    console.error('Failed to initialize server:', err)
    process.exit(1)
  }
}

if (!process.env.VERCEL && process.env.NODE_ENV !== 'test') {
  start()
}

export default app
export { app }
