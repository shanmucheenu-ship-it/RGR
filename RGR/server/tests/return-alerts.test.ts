import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'

const testDbPath = path.resolve(process.cwd(), 'test-return-alerts.db')
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath)

process.env.NODE_ENV = 'test'
process.env.TURSO_DATABASE_URL = `file:${testDbPath}`
process.env.ADMIN_EMAIL = 'owner@rgr-wa.com'
process.env.ADMIN_PASSWORD = 'WaOwnerPassword123!'
process.env.JWT_SECRET = 'wa_test_jwt_secret_2026'
process.env.WHATSAPP_VERIFY_TOKEN = 'wa_verify_2026'
process.env.WHATSAPP_ADMIN_NUMBERS = '919900000001'
process.env.CRON_SECRET = 'cron_secret_2026'

const { app, ensureInitialized } = await import('../src/index.js')
const { db } = await import('../src/db/client.js')
const { runReturnAlertDispatcher, getISTParts } = await import('../src/services/returnAlerts.js')

let server: http.Server
let baseUrl = ''
const { dateIST: TODAY } = getISTParts()
const YESTERDAY = new Date(Date.now() - 24 * 60 * 60 * 1000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

async function seedBooking(opts: {
  ref: string
  name: string
  phone: string
  returnDate: string
  status: string
  returnedAt?: string | null
  optIn?: boolean
  optOut?: boolean
}) {
  const now = new Date().toISOString()
  const res = await db.execute({
    sql: `INSERT INTO bookings (reference, customer_name, mobile_number1, camera_id, camera_model, booking_date, booking_time, return_date, return_time, status, returned_at, created_at, updated_at)
          VALUES (?, ?, ?, 'canon-6d', 'Canon 6D', ?, '09:00', ?, '18:00', ?, ?, ?, ?)`,
    args: [opts.ref, opts.name, opts.phone, YESTERDAY, opts.returnDate, opts.status, opts.returnedAt || null, now, now],
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO customers (name, phone, whatsapp_opt_in, whatsapp_opted_in_at, whatsapp_opt_out, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [opts.name, opts.phone, opts.optIn ? 1 : 0, opts.optIn ? now : null, opts.optOut ? 1 : 0, now, now],
  })
  return Number(res.lastInsertRowid)
}

test.before(async () => {
  await ensureInitialized()
  await db.execute('DELETE FROM bookings')
  await db.execute('DELETE FROM customers')
  await new Promise<void>(resolve => {
    server = app.listen(0, () => {
      const addr = server.address() as any
      baseUrl = `http://127.0.0.1:${addr.port}`
      resolve()
    })
  })
})

test.after(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()))
  try { db.close() } catch { /* ignore */ }
  if (fs.existsSync(testDbPath)) {
    try { fs.unlinkSync(testDbPath) } catch { /* ignore */ }
  }
})

test('1. Due Today, Overdue, Already Returned, No Opt-In, and Duplicate Slot Suppression', async () => {
  const idDue = await seedBooking({
    ref: 'RGR-DUE-01',
    name: 'Due Customer',
    phone: '9811111111',
    returnDate: TODAY,
    status: 'picked_up',
    optIn: true,
  })
  const idOverdue = await seedBooking({
    ref: 'RGR-OVR-01',
    name: 'Overdue Customer',
    phone: '9822222222',
    returnDate: YESTERDAY,
    status: 'picked_up',
    optIn: true,
  })
  const idReturned = await seedBooking({
    ref: 'RGR-RET-01',
    name: 'Already Returned',
    phone: '9833333333',
    returnDate: TODAY,
    status: 'returned',
    returnedAt: new Date().toISOString(),
    optIn: true,
  })
  const idNoOptIn = await seedBooking({
    ref: 'RGR-NOOPT-01',
    name: 'No OptIn User',
    phone: '9844444444',
    returnDate: TODAY,
    status: 'confirmed',
    optIn: false,
  })

  // Run morning slot
  const r1 = await runReturnAlertDispatcher({ forceSlot: 'morning' })
  // Expect:
  // - idDue: 1 customer + 1 admin = 2
  // - idOverdue: 0 customer (morning reminder is due-today only) + 1 admin = 1
  // - idReturned: 0
  // - idNoOptIn: 0 customer + 1 admin = 1
  assert.equal(r1.sent, 4)

  // Verify customer message for idDue never contains other customers' data
  const dueCustLog = await db.execute({
    sql: "SELECT message_preview FROM notifications WHERE booking_id = ? AND type = 'return_customer_morning'",
    args: [idDue],
  })
  assert.equal(dueCustLog.rows.length, 1)
  const preview = String(dueCustLog.rows[0].message_preview)
  assert.ok(preview.includes('Due Customer'))
  assert.ok(!preview.includes('Overdue Customer'))
  assert.ok(!preview.includes('No OptIn User'))

  // Verify Already Returned received 0 alerts
  const retLogs = await db.execute({ sql: 'SELECT id FROM notifications WHERE booking_id = ?', args: [idReturned] })
  assert.equal(retLogs.rows.length, 0)

  // Verify No Opt-In customer received 0 customer alerts
  const noOptLogs = await db.execute({
    sql: "SELECT id FROM notifications WHERE booking_id = ? AND type = 'return_customer_morning'",
    args: [idNoOptIn],
  })
  assert.equal(noOptLogs.rows.length, 0)

  // Running morning slot again must skip all 4 (zero duplicates)
  const r2 = await runReturnAlertDispatcher({ forceSlot: 'morning' })
  assert.equal(r2.sent, 0)
  assert.equal(r2.skipped, 4)

  // Closing slot: sends to admin + opted-in customers (idDue + idOverdue)
  const rClose = await runReturnAlertDispatcher({ forceSlot: 'closing' })
  assert.ok(rClose.sent >= 4)

  void idOverdue
})

test('2. Customer STOP opt-out honours opt-out immediately', async () => {
  const stopEvt = {
    object: 'whatsapp_business_account',
    entry: [{
      changes: [{
        value: {
          messages: [{ id: 'wamid-stop-1', from: '919811111111', type: 'text', text: { body: 'STOP' } }],
        },
      }],
    }],
  }
  const res = await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(stopEvt),
  })
  assert.equal(await res.text(), 'OPT_OUT_RECORDED')

  const cust = await db.execute({ sql: 'SELECT whatsapp_opt_out FROM customers WHERE phone = ?', args: ['9811111111'] })
  assert.equal(Number(cust.rows[0].whatsapp_opt_out), 1)
})

test('3. Unknown number ignored, Not Yet keeps pending, Popup Cancel keeps alerts, Received -> Confirm updates once (Double-Tap safe)', async () => {
  const bId = await seedBooking({
    ref: 'RGR-BTN-01',
    name: 'Button Test User',
    phone: '9855555555',
    returnDate: TODAY,
    status: 'picked_up',
    optIn: true,
  })

  // Unknown number tap -> ignored, booking stays picked_up
  await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid-unk-1', from: '919000000000', type: 'interactive', interactive: { button_reply: { id: `RETURN_RECEIVED:${bId}` } } }] } }] }],
    }),
  })
  let bRow = (await db.execute({ sql: 'SELECT status, returned_at FROM bookings WHERE id = ?', args: [bId] })).rows[0] as any
  assert.equal(bRow.status, 'picked_up')
  assert.equal(bRow.returned_at, null)

  // Allow-listed admin taps "Not yet" -> stays picked_up
  await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid-ny-1', from: '919900000001', type: 'interactive', interactive: { button_reply: { id: `RETURN_NOT_YET:${bId}` } } }] } }] }],
    }),
  })
  bRow = (await db.execute({ sql: 'SELECT status FROM bookings WHERE id = ?', args: [bId] })).rows[0] as any
  assert.equal(bRow.status, 'picked_up')

  // Allow-listed admin taps "Received" -> sends confirmation prompt, does NOT mark returned yet
  await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid-rec-1', from: '919900000001', type: 'interactive', interactive: { button_reply: { id: `RETURN_RECEIVED:${bId}` } } }] } }] }],
    }),
  })
  bRow = (await db.execute({ sql: 'SELECT status FROM bookings WHERE id = ?', args: [bId] })).rows[0] as any
  assert.equal(bRow.status, 'picked_up')

  // Admin taps "Cancel" on popup -> clears pending, booking still picked_up (alerts continue!)
  await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid-can-1', from: '919900000001', type: 'interactive', interactive: { button_reply: { id: `RETURN_CANCEL:${bId}` } } }] } }] }],
    }),
  })
  bRow = (await db.execute({ sql: 'SELECT status FROM bookings WHERE id = ?', args: [bId] })).rows[0] as any
  assert.equal(bRow.status, 'picked_up')

  // Admin taps "Received" then "Confirm" -> marks returned and records admin phone + timestamp
  await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid-rec-2', from: '919900000001', type: 'interactive', interactive: { button_reply: { id: `RETURN_RECEIVED:${bId}` } } }] } }] }],
    }),
  })
  await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid-conf-1', from: '919900000001', type: 'interactive', interactive: { button_reply: { id: `RETURN_CONFIRM:${bId}` } } }] } }] }],
    }),
  })

  bRow = (await db.execute({ sql: 'SELECT status, returned_at FROM bookings WHERE id = ?', args: [bId] })).rows[0] as any
  assert.equal(bRow.status, 'returned')
  assert.ok(bRow.returned_at)

  const confRow = (await db.execute({ sql: 'SELECT * FROM return_alert_confirmations WHERE booking_id = ?', args: [bId] })).rows[0] as any
  assert.equal(confRow.confirmed_by_phone, '919900000001')
  assert.ok(confRow.confirmed_at)

  // Double-tap Confirm -> does NOT overwrite confirmed_at or change data twice
  const firstConfirmedAt = confRow.confirmed_at
  await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ changes: [{ value: { messages: [{ id: 'wamid-conf-2', from: '919900000001', type: 'interactive', interactive: { button_reply: { id: `RETURN_CONFIRM:${bId}` } } }] } }] }],
    }),
  })
  const confRow2 = (await db.execute({ sql: 'SELECT confirmed_at FROM return_alert_confirmations WHERE booking_id = ?', args: [bId] })).rows[0] as any
  assert.equal(confRow2.confirmed_at, firstConfirmedAt)
})

test('4. Send Failure retries 3 times and logs failed status; Cron endpoint enforces CRON_SECRET', async () => {
  await seedBooking({
    ref: 'RGR-FAIL-01',
    name: 'Fail Test',
    phone: '9866666666',
    returnDate: TODAY,
    status: 'picked_up',
    optIn: true,
  })

  const failRes = await runReturnAlertDispatcher({ forceSlot: 'morning', testForceFail: true })
  assert.ok(failRes.failed > 0)

  const failedRows = await db.execute({
    sql: "SELECT status, retries, error FROM notifications WHERE booking_reference = 'RGR-FAIL-01' AND status = 'failed'",
    args: [],
  })
  assert.ok(failedRows.rows.length > 0)
  assert.equal(Number(failedRows.rows[0].retries), 3)

  // Cron endpoint rejects missing/wrong secret and accepts valid CRON_SECRET
  const unauthCron = await fetch(`${baseUrl}/api/cron/return-alerts`, { method: 'POST' })
  assert.equal(unauthCron.status, 401)

  const okCron = await fetch(`${baseUrl}/api/cron/return-alerts`, {
    method: 'POST',
    headers: { Authorization: 'Bearer cron_secret_2026' },
  })
  assert.equal(okCron.status, 200)
})
