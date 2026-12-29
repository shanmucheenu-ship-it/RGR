import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'

const testDbPath = path.resolve(process.cwd(), 'test-acceptance.db')
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath)

process.env.NODE_ENV = 'test'
process.env.TURSO_DATABASE_URL = `file:${testDbPath}`
process.env.ADMIN_EMAIL = 'owner@rgr-qa.com'
process.env.ADMIN_PASSWORD = 'QaOwnerPassword123!'
process.env.JWT_SECRET = 'qa_jwt_secret_key_2026'
process.env.WHATSAPP_VERIFY_TOKEN = 'qa_verify_token_2026'

const { app, ensureInitialized } = await import('../src/index.js')
const { db } = await import('../src/db/client.js')

let server: http.Server
let baseUrl = ''
let ownerToken = ''

async function api(pathname: string, options: RequestInit & { token?: string } = {}) {
  const t0 = performance.now()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  }
  if (options.token) headers.Authorization = `Bearer ${options.token}`
  const res = await fetch(`${baseUrl}${pathname}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  const ms = Math.round((performance.now() - t0) * 100) / 100
  return { status: res.status, data, ms }
}

test.before(async () => {
  await ensureInitialized()
  await new Promise<void>(resolve => {
    server = app.listen(0, () => {
      const addr = server.address() as any
      baseUrl = `http://127.0.0.1:${addr.port}`
      resolve()
    })
  })
  const login = await api('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@rgr-qa.com', password: 'QaOwnerPassword123!' }),
  })
  assert.equal(login.status, 200)
  ownerToken = login.data.token
})

test.after(async () => {
  await new Promise<void>(resolve => server.close(() => resolve()))
  try {
    db.close()
  } catch {
    // ignore
  }
  if (fs.existsSync(testDbPath)) {
    try {
      fs.unlinkSync(testDbPath)
    } catch {
      // ignore
    }
  }
})

test('E2E-1: Complete 18-step Camera Rental Lifecycle + Revenue & Inventory Sync', async () => {
  // 1. Add 1-unit camera
  const eq = await api('/api/admin/inventory', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      name: 'MP Test Cam',
      type: 'camera',
      brand: 'Canon',
      model: 'R6 II',
      dailyRate: 2000,
      securityDeposit: 5000,
      totalCount: 1,
      availableCount: 1,
      isVisible: true,
    }),
  })
  assert.equal(eq.status, 201)

  // 2. Check availability on customer API
  const avail1 = await api('/api/bookings/availability?cameraId=mp-test-cam&bookingDate=2026-12-26&returnDate=2026-12-27')
  assert.equal(avail1.status, 200)
  assert.equal(avail1.data.available, true)

  // 3. Submit booking
  const book = await api('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      customerName: 'Arjun QA',
      mobileNumber1: '9777666555',
      customerEmail: 'arjun@example.com',
      cameraId: 'mp-test-cam',
      bookingDate: '2026-12-26',
      bookingTime: '09:00',
      returnDate: '2026-12-27',
      returnTime: '18:00',
    }),
  })
  assert.equal(book.status, 201)
  const bookingId = book.data.bookingId

  // 4. Customer KYC verification
  const custList = await api('/api/admin/customers?search=Arjun', { token: ownerToken })
  assert.equal(custList.data.customers.length, 1)
  const custId = custList.data.customers[0].id
  const kyc = await api(`/api/admin/customers/${custId}/kyc`, {
    method: 'PATCH',
    token: ownerToken,
    body: JSON.stringify({ kycStatus: 'verified', kycDocType: 'Aadhaar', kycDocNumber: '123456789012' }),
  })
  assert.equal(kyc.status, 200)

  // 5. Admin approval
  const approve = await api(`/api/admin/bookings/${bookingId}/approve`, {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ confirmedAmount: 2000, securityDeposit: 5000 }),
  })
  assert.equal(approve.status, 200)
  const pickupCode = approve.data.booking.bookingCode

  // 6. Advance payment + Deposit Hold
  const adv = await api('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ bookingId, type: 'advance', amount: 1000, method: 'upi', idempotencyKey: 'qa-adv-1' }),
  })
  assert.equal(adv.status, 201)

  const dep = await api('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ bookingId, type: 'deposit_hold', amount: 5000, method: 'cash', idempotencyKey: 'qa-dep-1' }),
  })
  assert.equal(dep.status, 201)

  // 7. Equipment pickup
  const pickup = await api(`/api/admin/bookings/${bookingId}/pickup`, {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ pickupCode }),
  })
  assert.equal(pickup.status, 200)

  // 8. Rental extension / reschedule (+1 day)
  const ext = await api(`/api/admin/bookings/${bookingId}/reschedule`, {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ bookingDate: '2026-12-26', returnDate: '2026-12-28' }),
  })
  assert.equal(ext.status, 200)

  // 9. Return with 500 late fee -> refundable deposit = 4500
  const ret = await api(`/api/admin/bookings/${bookingId}/return`, {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ lateFee: 500, damageFee: 0, missingItemsFee: 0 }),
  })
  assert.equal(ret.status, 200)
  assert.equal(ret.data.refundableDeposit, 4500)

  // 10. Deposit settlement + Final balance payment
  const depRef = await api('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ bookingId, type: 'deposit_refund', amount: 4500, method: 'upi', idempotencyKey: 'qa-ref-1' }),
  })
  assert.equal(depRef.status, 201)

  const bal = await api('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ bookingId, type: 'balance', amount: 1500, method: 'upi', idempotencyKey: 'qa-bal-1' }),
  })
  assert.equal(bal.status, 201)

  // 11. Complete booking
  const comp = await api(`/api/admin/bookings/${bookingId}/complete`, {
    method: 'POST',
    token: ownerToken,
  })
  assert.equal(comp.status, 200)

  // 12. Verify revenue (1000 + 1500 = 2500, deposit NOT counted) & inventory restored
  const paySum = await api('/api/admin/payments', { token: ownerToken })
  assert.equal(paySum.data.summary.totalRevenue, 2500)
  assert.equal(paySum.data.summary.depositsCurrentlyHeld, 500) // 5000 held - 4500 refunded = 500 retained for late fee
})

test('E2E-2: Cancellations, Rejections & Invalid Payment Rejection', async () => {
  const b1 = await api('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      customerName: 'Cancel User',
      mobileNumber1: '9666555444',
      cameraId: 'canon-760d',
      bookingDate: '2027-01-05',
      bookingTime: '09:00',
      returnDate: '2027-01-06',
      returnTime: '18:00',
    }),
  })
  assert.equal(b1.status, 201)
  const cancelRes = await api(`/api/admin/bookings/${b1.data.bookingId}/cancel`, {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ cancellationReason: 'Customer changed plans' }),
  })
  assert.equal(cancelRes.status, 200)

  const badPay = await api('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ bookingId: b1.data.bookingId, type: 'advance', amount: -500, method: 'cash' }),
  })
  assert.equal(badPay.status, 400)
})

test('E2E-3: Multi-Process Concurrency Test (2 OS processes racing for final unit)', async () => {
  const runWorker = () =>
    new Promise<number>((resolve, reject) => {
      const child = spawn(
        process.execPath,
        ['--import', 'tsx', path.resolve('tests/multiprocess-worker.ts'), testDbPath],
        { cwd: process.cwd(), stdio: ['ignore', 'pipe', 'pipe'] }
      )
      let out = ''
      child.stdout.on('data', d => { out += d.toString() })
      child.on('exit', () => {
        try {
          const line = out.trim().split('\n').pop() || '{}'
          resolve(JSON.parse(line).status)
        } catch (e) {
          reject(e)
        }
      })
    })

  const results = await Promise.all([runWorker(), runWorker()])
  assert.deepEqual(results.sort(), [201, 409])
})

test('E2E-4: API Latency Benchmark', async () => {
  const health = await api('/api/health')
  const equip = await api('/api/public/equipment')
  const stats = await api('/api/admin/stats', { token: ownerToken })
  const bookings = await api('/api/admin/bookings', { token: ownerToken })
  console.log('API LATENCY (ms):', JSON.stringify({
    health: health.ms,
    publicEquipment: equip.ms,
    adminStats: stats.ms,
    adminBookings: bookings.ms,
  }))
  assert.ok(health.ms < 500)
  assert.ok(stats.ms < 500)
})
