import { db } from './client.js'
import { calculateBookingPricing } from '../services/pricing.js'

async function ensureColumn(table: string, column: string, definition: string) {
  const info = await db.execute(`PRAGMA table_info(${table})`)
  const exists = info.rows.some((r: any) => String(r.name).toLowerCase() === column.toLowerCase())
  if (!exists) {
    await db.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}

export async function runMigrations() {
  console.log('Running database migrations...')
  try {
    await db.execute('PRAGMA busy_timeout = 5000')
    await db.execute('PRAGMA journal_mode = WAL')
  } catch {
    // Ignore on remote Turso where PRAGMA journal_mode may not apply
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'owner',
      created_at TEXT NOT NULL
    );
  `)
  await ensureColumn('admins', 'is_active', 'INTEGER DEFAULT 1')
  await ensureColumn('admins', 'token_version', 'INTEGER DEFAULT 0')
  await ensureColumn('admins', 'last_login_at', 'TEXT')
  await ensureColumn('admins', 'updated_at', 'TEXT')

  await db.execute(`
    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_tamil TEXT,
      type TEXT NOT NULL,
      model TEXT NOT NULL,
      daily_rate INTEGER DEFAULT 0,
      total_count INTEGER DEFAULT 1,
      available_count INTEGER DEFAULT 1,
      status TEXT DEFAULT 'available',
      description TEXT,
      description_tamil TEXT,
      created_at TEXT NOT NULL
    );
  `)
  await ensureColumn('equipment', 'slug', 'TEXT')
  await ensureColumn('equipment', 'category', 'TEXT')
  await ensureColumn('equipment', 'brand', 'TEXT')
  await ensureColumn('equipment', 'security_deposit', 'INTEGER DEFAULT 0')
  await ensureColumn('equipment', 'discount_percent', 'INTEGER DEFAULT 0')
  await ensureColumn('equipment', 'is_featured', 'INTEGER DEFAULT 0')
  await ensureColumn('equipment', 'is_visible', 'INTEGER DEFAULT 1')
  await ensureColumn('equipment', 'is_archived', 'INTEGER DEFAULT 0')
  await ensureColumn('equipment', 'image_url', 'TEXT')
  await ensureColumn('equipment', 'specs', 'TEXT')
  await ensureColumn('equipment', 'updated_at', 'TEXT')

  await db.execute(`
    CREATE TABLE IF NOT EXISTS equipment_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id INTEGER NOT NULL,
      asset_code TEXT UNIQUE NOT NULL,
      serial_number TEXT,
      condition TEXT DEFAULT 'excellent',
      status TEXT DEFAULT 'available',
      purchase_date TEXT,
      purchase_cost INTEGER,
      last_inspection_date TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS bundles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      daily_rate INTEGER NOT NULL DEFAULT 0,
      security_deposit INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS bundle_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bundle_id INTEGER NOT NULL,
      equipment_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT UNIQUE NOT NULL,
      booking_code TEXT UNIQUE,
      customer_name TEXT NOT NULL,
      mobile_number1 TEXT NOT NULL,
      family_friend_name TEXT,
      mobile_number2 TEXT,
      customer_email TEXT,
      address TEXT,
      camera_id TEXT NOT NULL,
      camera_model TEXT NOT NULL,
      lens_id TEXT,
      lens_label TEXT,
      booking_date TEXT NOT NULL,
      booking_time TEXT NOT NULL,
      return_date TEXT NOT NULL,
      return_time TEXT NOT NULL,
      additional_items TEXT,
      extra_battery TEXT DEFAULT 'no',
      id_proof_confirm TEXT DEFAULT 'confirmed',
      has_read_terms TEXT DEFAULT 'yes',
      screenshot_confirm TEXT DEFAULT 'yes',
      join_whatsapp TEXT DEFAULT 'yes',
      shoot_type TEXT,
      shoot_location TEXT,
      id_proof_type TEXT,
      id_proof_number TEXT,
      id_proof_file TEXT,
      status TEXT DEFAULT 'pending',
      confirmed_amount INTEGER,
      admin_notes TEXT,
      rejection_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)
  await ensureColumn('bookings', 'quantity', 'INTEGER DEFAULT 1')
  await ensureColumn('bookings', 'assigned_unit_id', 'INTEGER')
  await ensureColumn('bookings', 'bundle_id', 'INTEGER')
  await ensureColumn('bookings', 'rental_amount', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'advance_amount', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'paid_amount', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'security_deposit', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'deposit_status', "TEXT DEFAULT 'none'")
  await ensureColumn('bookings', 'refunded_deposit_amount', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'late_fee', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'damage_fee', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'missing_items_fee', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'discount_amount', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'payment_status', "TEXT DEFAULT 'unpaid'")
  await ensureColumn('bookings', 'verification_status', "TEXT DEFAULT 'pending'")
  await ensureColumn('bookings', 'pickup_code_hash', 'TEXT')
  await ensureColumn('bookings', 'pickup_code_expires_at', 'TEXT')
  await ensureColumn('bookings', 'pickup_code_attempts', 'INTEGER DEFAULT 0')
  await ensureColumn('bookings', 'pickup_code_used_at', 'TEXT')
  await ensureColumn('bookings', 'picked_up_at', 'TEXT')
  await ensureColumn('bookings', 'returned_at', 'TEXT')
  await ensureColumn('bookings', 'completed_at', 'TEXT')
  await ensureColumn('bookings', 'handover_checklist', 'TEXT')
  await ensureColumn('bookings', 'return_checklist', 'TEXT')
  await ensureColumn('bookings', 'condition_notes', 'TEXT')
  await ensureColumn('bookings', 'cancellation_reason', 'TEXT')

  await db.execute(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      email TEXT,
      address TEXT,
      kyc_status TEXT DEFAULT 'pending',
      kyc_doc_type TEXT,
      kyc_doc_masked TEXT,
      kyc_rejection_reason TEXT,
      is_flagged INTEGER DEFAULT 0,
      is_blocked INTEGER DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)
  await ensureColumn('customers', 'whatsapp_opt_in', 'INTEGER DEFAULT 0')
  await ensureColumn('customers', 'whatsapp_opted_in_at', 'TEXT')
  await ensureColumn('customers', 'whatsapp_opt_out', 'INTEGER DEFAULT 0')
  await ensureColumn('customers', 'whatsapp_opted_out_at', 'TEXT')

  await db.execute(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      customer_phone TEXT,
      type TEXT NOT NULL,
      amount INTEGER NOT NULL,
      method TEXT NOT NULL,
      reference_id TEXT,
      idempotency_key TEXT UNIQUE,
      status TEXT DEFAULT 'completed',
      notes TEXT,
      recorded_by INTEGER,
      created_at TEXT NOT NULL
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS blocked_dates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id INTEGER,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      type TEXT DEFAULT 'blocked',
      created_by INTEGER,
      created_at TEXT NOT NULL
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by INTEGER
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      admin_email TEXT,
      admin_role TEXT,
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS webhook_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER,
      booking_reference TEXT,
      phone TEXT NOT NULL,
      customer_name TEXT,
      type TEXT NOT NULL,
      status TEXT NOT NULL,
      message_preview TEXT NOT NULL,
      payload TEXT,
      response TEXT,
      error TEXT,
      retries INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `)
  await ensureColumn('notifications', 'wamid', 'TEXT')
  await ensureColumn('notifications', 'slot_key', 'TEXT')
  await ensureColumn('notifications', 'delivered_at', 'TEXT')

  await db.execute(`
    CREATE TABLE IF NOT EXISTS return_alert_confirmations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id),
      pending_admin_phone TEXT,
      pending_expires_at TEXT,
      confirmed_by_phone TEXT,
      confirmed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `)

  // Indexes for fast filtering & availability checks
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status)`)
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(booking_date, return_date)`)
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_bookings_camera ON bookings(camera_id)`)
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_bookings_phone ON bookings(mobile_number1)`)
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id)`)
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_units_equipment ON equipment_units(equipment_id)`)
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at)`)
  await db.execute(`CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_slot_key ON notifications(slot_key) WHERE slot_key IS NOT NULL`)
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_notifications_wamid ON notifications(wamid)`)

  // Backfill customers from existing bookings safely (non-destructive)
  await db.execute(`
    INSERT OR IGNORE INTO customers (name, phone, email, address, kyc_status, kyc_doc_type, kyc_doc_masked, created_at, updated_at)
    SELECT customer_name, mobile_number1, customer_email, address,
           COALESCE(verification_status, 'pending'),
           id_proof_type,
           CASE
             WHEN id_proof_number IS NOT NULL AND LENGTH(id_proof_number) > 4
               THEN 'XXXX-XXXX-' || SUBSTR(id_proof_number, -4)
             ELSE id_proof_number
           END,
           created_at, updated_at
    FROM bookings
    WHERE mobile_number1 IS NOT NULL AND TRIM(mobile_number1) != ''
  `)

  // Seed default store settings if missing
  const defaultSettings: Record<string, any> = {
    shop: {
      name: 'RGR Camera Rental',
      address: 'Coimbatore, Tamil Nadu',
      phone: '+91 86104 42279',
      whatsappNumber: '+91 86104 42279',
      email: 'admin@rgr.com',
      openingHours: '08:00',
      closingHours: '21:00',
      weeklyHolidays: [],
      pickupLocation: 'RGR Camera Rental Studio, Coimbatore',
      pickupInstructions: 'Bring original Aadhaar or Driving License for verification at pickup.',
      returnInstructions: 'Return with all accessories, batteries, and memory cards in clean condition.',
    },
    rental: {
      minDurationHours: 12,
      maxDurationDays: 30,
      advancePercent: 30,
      weekendSurchargePercent: 0,
      multiDayDiscountPercent: 10,
      multiDayThresholdDays: 3,
      lateFeePerHour: 150,
      gracePeriodMinutes: 30,
      maintenanceBufferHours: 2,
      cancellationPolicy: 'Free cancellation up to 24 hours before pickup.',
      refundPolicy: 'Security deposit is refunded immediately upon clean equipment inspection.',
    },
    system: {
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      invoicePrefix: 'RGR-INV',
      pickupCodeTtlHours: 48,
      maxPickupCodeAttempts: 5,
    },
    whatsapp_alerts: {
      adminNumbers: [],
      openingTime: '08:00',
      closingTime: '21:00',
      enableCustomerMorning: true,
      enableAdminMorning: true,
      enableClosingAlert: true,
    },
  }

  const now = new Date().toISOString()
  for (const [key, val] of Object.entries(defaultSettings)) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO store_settings (key, value, updated_at) VALUES (?, ?, ?)`,
      args: [key, JSON.stringify(val), now],
    })
  }

  // Backfill default camera images for the 6 seeded cameras if image_url is empty
  const defaultCameraImages: Array<[string, string]> = [
    ['Canon 760D', '/cameras/canon-760d.jpg'],
    ['Canon 1500D', '/cameras/canon-1500d.jpg'],
    ['Canon 1300D', '/cameras/canon-1300d.jpg'],
    ['Canon 6D', '/cameras/canon-6d.jpg'],
    ['Canon 200D Mark II', '/cameras/canon-200d-mark2.jpg'],
    ['Nikon D7100', '/cameras/nikon-d7100.jpg'],
  ]
  for (const [camName, imgPath] of defaultCameraImages) {
    await db.execute({
      sql: "UPDATE equipment SET image_url = ? WHERE LOWER(name) = LOWER(?) AND (image_url IS NULL OR TRIM(image_url) = '')",
      args: [imgPath, camName],
    })
  }

  // Backfill rental_amount for existing bookings where rental_amount is 0/NULL
  const zeroBookings = await db.execute(
    'SELECT id, camera_id, lens_id, booking_date, return_date, quantity, additional_items, extra_battery, confirmed_amount, rental_amount FROM bookings WHERE (rental_amount IS NULL OR rental_amount = 0)'
  )
  for (const b of zeroBookings.rows as any[]) {
    let items: string[] = []
    try {
      items = JSON.parse(b.additional_items || '[]')
    } catch {
      items = []
    }
    const { rentalAmount, securityDeposit } = await calculateBookingPricing({
      cameraId: String(b.camera_id),
      lensId: b.lens_id ? String(b.lens_id) : null,
      bookingDate: String(b.booking_date),
      returnDate: String(b.return_date),
      quantity: Number(b.quantity ?? 1),
      additionalItems: items,
      extraBattery: b.extra_battery ? String(b.extra_battery) : 'no',
    })
    if (rentalAmount > 0 || (b.confirmed_amount && Number(b.confirmed_amount) > 0)) {
      const effectiveRental = rentalAmount > 0 ? rentalAmount : Number(b.confirmed_amount)
      await db.execute({
        sql: 'UPDATE bookings SET rental_amount = ?, security_deposit = COALESCE(NULLIF(security_deposit, 0), ?) WHERE id = ?',
        args: [effectiveRental, securityDeposit, b.id],
      })
    }
  }

  console.log('Database migrations completed successfully.')
}

const isMainModule = process.argv[1] && (process.argv[1].endsWith('migrate.ts') || process.argv[1].endsWith('migrate.js'))
if (isMainModule) {
  runMigrations()
    .then(() => {
      console.log('Migration script finished.')
      process.exit(0)
    })
    .catch(err => {
      console.error('Migration failed:', err)
      process.exit(1)
    })
}
