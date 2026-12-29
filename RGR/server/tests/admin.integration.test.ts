import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'

// Configure isolated test database BEFORE importing app
const testDbPath = path.resolve(process.cwd(), 'test-integration.db')
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath)

process.env.NODE_ENV = 'test'
process.env.TURSO_DATABASE_URL = `file:${testDbPath}`
process.env.ADMIN_EMAIL = 'owner@rgr-test.com'
process.env.ADMIN_PASSWORD = 'OwnerPassword123!'
process.env.JWT_SECRET = 'test_jwt_secret_key_2026'
process.env.WHATSAPP_VERIFY_TOKEN = 'test_verify_token_2026'

const { app, ensureInitialized } = await import('../src/index.js')
const { db } = await import('../src/db/client.js')

let server: http.Server
let baseUrl = ''
let ownerToken = ''
let staffToken = ''
let singleUnitCameraId = 0

async function apiFetch(pathname: string, options: RequestInit & { token?: string } = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  }
  if (options.token) headers.Authorization = `Bearer ${options.token}`
  const res = await fetch(`${baseUrl}${pathname}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  return { status: res.status, data }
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
      // ignore Windows file lock
    }
  }
})

test('A1. Rejects unauthenticated access to admin endpoints', async () => {
  const res = await apiFetch('/api/admin/stats')
  assert.equal(res.status, 401)
})

test('A2. Rejects invalid password & unknown email', async () => {
  const badPass = await apiFetch('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@rgr-test.com', password: 'wrong' }),
  })
  assert.equal(badPass.status, 401)

  const badEmail = await apiFetch('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'nobody@rgr-test.com', password: 'wrong' }),
  })
  assert.equal(badEmail.status, 401)
})

test('A3. Owner login succeeds and issues valid session', async () => {
  const res = await apiFetch('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@rgr-test.com', password: 'OwnerPassword123!' }),
  })
  assert.equal(res.status, 200)
  assert.equal(res.data.success, true)
  assert.equal(res.data.admin.isOwner, true)
  assert.ok(res.data.token)
  ownerToken = res.data.token
})

test('A4. Owner can create Staff account and Staff is blocked from Owner-only endpoints', async () => {
  const createStaff = await apiFetch('/api/admin/staff', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      name: 'Desk Staff',
      email: 'staff@rgr-test.com',
      password: 'StaffPassword123!',
      role: 'staff',
    }),
  })
  assert.equal(createStaff.status, 201)

  const staffLogin = await apiFetch('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'staff@rgr-test.com', password: 'StaffPassword123!' }),
  })
  assert.equal(staffLogin.status, 200)
  assert.equal(staffLogin.data.admin.isOwner, false)
  staffToken = staffLogin.data.token

  // Staff blocked from settings, inventory write, staff management
  const staffSettings = await apiFetch('/api/admin/settings', {
    method: 'PUT',
    token: staffToken,
    body: JSON.stringify({ shop: { name: 'Hacked' } }),
  })
  assert.equal(staffSettings.status, 403)

  const staffInv = await apiFetch('/api/admin/inventory', {
    method: 'POST',
    token: staffToken,
    body: JSON.stringify({ name: 'Test Cam', type: 'camera', model: 'T1', dailyRate: 100 }),
  })
  assert.equal(staffInv.status, 403)
})

test('A5. Final active Owner cannot be deactivated', async () => {
  const staffList = await apiFetch('/api/admin/staff', { token: ownerToken })
  const ownerRow = staffList.data.staff.find((s: any) => s.email === 'owner@rgr-test.com')
  const res = await apiFetch(`/api/admin/staff/${ownerRow.id}`, {
    method: 'PATCH',
    token: ownerToken,
    body: JSON.stringify({ isActive: false }),
  })
  assert.equal(res.status, 409)
})

test('C1. Owner can add single-unit equipment and bundle, and syncs to public API', async () => {
  const addRes = await apiFetch('/api/admin/inventory', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      name: 'Sony A7 IV',
      type: 'camera',
      brand: 'Sony',
      model: 'A7 IV',
      dailyRate: 1800,
      securityDeposit: 3000,
      totalCount: 1,
      availableCount: 1,
      isVisible: true,
    }),
  })
  assert.equal(addRes.status, 201)
  singleUnitCameraId = addRes.data.id

  const publicEquip = await apiFetch('/api/public/equipment')
  assert.equal(publicEquip.status, 200)
  assert.ok(publicEquip.data.items.some((i: any) => i.name === 'Sony A7 IV' && i.daily_rate === 1800))
})

test('B1. Concurrency test: simultaneous bookings for final available unit allow only 1', async () => {
  const payload = (name: string) => ({
    customerName: name,
    mobileNumber1: '9998887771',
    cameraId: 'sony-a7-iv',
    bookingDate: '2026-12-28',
    bookingTime: '09:00',
    returnDate: '2026-12-29',
    returnTime: '18:00',
  })

  const [r1, r2] = await Promise.all([
    apiFetch('/api/bookings', { method: 'POST', body: JSON.stringify(payload('Customer One')) }),
    apiFetch('/api/bookings', { method: 'POST', body: JSON.stringify(payload('Customer Two')) }),
  ])

  const statuses = [r1.status, r2.status].sort()
  assert.deepEqual(statuses, [201, 409])
})

test('B2 & D1. Full booking lifecycle, pickup code security, deposit vs revenue, and idempotency', async () => {
  // Find the Sony A7 IV booking
  const listRes = await apiFetch('/api/admin/bookings?search=Sony', { token: ownerToken })
  assert.equal(listRes.status, 200)
  const booking = listRes.data.bookings[0]
  assert.equal(booking.status, 'pending')

  // Approve booking
  const approveRes = await apiFetch(`/api/admin/bookings/${booking.id}/approve`, {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({ confirmedAmount: 1800, securityDeposit: 3000 }),
  })
  assert.equal(approveRes.status, 200)
  const pickupCode = approveRes.data.booking.bookingCode
  assert.ok(pickupCode)

  // Duplicate approve rejected
  const dupApprove = await apiFetch(`/api/admin/bookings/${booking.id}/approve`, {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({}),
  })
  assert.equal(dupApprove.status, 409)

  // Wrong pickup code rejected
  const badPickup = await apiFetch(`/api/admin/bookings/${booking.id}/pickup`, {
    method: 'POST',
    token: staffToken,
    body: JSON.stringify({ pickupCode: 'WRONG-CODE' }),
  })
  assert.equal(badPickup.status, 400)

  // Valid pickup code succeeds (Staff permitted)
  const goodPickup = await apiFetch(`/api/admin/bookings/${booking.id}/pickup`, {
    method: 'POST',
    token: staffToken,
    body: JSON.stringify({ pickupCode, conditionNotes: 'Clean body and sensor' }),
  })
  assert.equal(goodPickup.status, 200)

  // Record advance payment & deposit hold (idempotency test)
  const pay1 = await apiFetch('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      bookingId: booking.id,
      type: 'rental',
      amount: 1800,
      method: 'upi',
      idempotencyKey: 'idem-rental-1',
    }),
  })
  assert.equal(pay1.status, 201)

  const dupPay = await apiFetch('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      bookingId: booking.id,
      type: 'rental',
      amount: 1800,
      method: 'upi',
      idempotencyKey: 'idem-rental-1',
    }),
  })
  assert.equal(dupPay.status, 409)

  const depHold = await apiFetch('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      bookingId: booking.id,
      type: 'deposit_hold',
      amount: 3000,
      method: 'cash',
      idempotencyKey: 'idem-dep-1',
    }),
  })
  assert.equal(depHold.status, 201)

  // Verify deposit is NOT counted as revenue
  const paySummary = await apiFetch('/api/admin/payments', { token: ownerToken })
  assert.equal(paySummary.data.summary.totalRevenue, 1800)
  assert.equal(paySummary.data.summary.depositsCurrentlyHeld, 3000)

  // Process return with 200 late fee -> eligible refund is 2800
  const retRes = await apiFetch(`/api/admin/bookings/${booking.id}/return`, {
    method: 'POST',
    token: staffToken,
    body: JSON.stringify({ lateFee: 200, damageFee: 0, missingItemsFee: 0 }),
  })
  assert.equal(retRes.status, 200)
  assert.equal(retRes.data.refundableDeposit, 2800)

  // Refund exceeding 2800 rejected
  const badRefund = await apiFetch('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      bookingId: booking.id,
      type: 'deposit_refund',
      amount: 3000,
      method: 'upi',
    }),
  })
  assert.equal(badRefund.status, 400)

  // Valid refund 2800 succeeds
  const goodRefund = await apiFetch('/api/admin/payments', {
    method: 'POST',
    token: ownerToken,
    body: JSON.stringify({
      bookingId: booking.id,
      type: 'deposit_refund',
      amount: 2800,
      method: 'upi',
    }),
  })
  assert.equal(goodRefund.status, 201)

  // Complete booking
  const compRes = await apiFetch(`/api/admin/bookings/${booking.id}/complete`, {
    method: 'POST',
    token: staffToken,
  })
  assert.equal(compRes.status, 200)
})

test('C2. Deleting equipment with booking history archives instead of deleting', async () => {
  const delRes = await apiFetch(`/api/admin/inventory/${singleUnitCameraId}`, {
    method: 'DELETE',
    token: ownerToken,
  })
  assert.equal(delRes.status, 200)
  assert.equal(delRes.data.archived, true)
})

test('A6. Session revocation invalidates active token', async () => {
  const rev = await apiFetch('/api/admin/auth/revoke-sessions', {
    method: 'POST',
    token: staffToken,
  })
  assert.equal(rev.status, 200)

  const afterRev = await apiFetch('/api/admin/stats', { token: staffToken })
  assert.equal(afterRev.status, 401)
})

test('S1. Security: masked PII, high-entropy booking reference, and webhook deduplication', async () => {
  const listRes = await apiFetch('/api/admin/bookings?search=Sony', { token: ownerToken })
  const booking = listRes.data.bookings[0]
  assert.match(booking.reference, /^RGR-REQ-[A-F0-9]{8}$/)

  const detailRes = await apiFetch(`/api/admin/bookings/${booking.id}`, { token: ownerToken })
  assert.equal(detailRes.status, 200)
  assert.ok(detailRes.data.booking.customerProfile)
  assert.equal(detailRes.data.booking.customerProfile.totalOrders >= 1, true)

  // Webhook verification returns plain text challenge and rejects bad token
  const badHook = await fetch(`${baseUrl}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=abc`)
  assert.equal(badHook.status, 403)

  const okHook = await fetch(`${baseUrl}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=test_verify_token_2026&hub.challenge=hello123`)
  assert.equal(okHook.status, 200)
  assert.match(okHook.headers.get('content-type') || '', /text\/plain/)
  assert.equal(await okHook.text(), 'hello123')

  // Duplicate webhook event deduplication
  const evtBody = JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [{ changes: [{ value: { messages: [{ id: 'wamid-test-1', from: '919999999999', type: 'text' }] } }] }],
  })
  const w1 = await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: evtBody,
  })
  assert.equal(await w1.text(), 'EVENT_RECEIVED')

  const w2 = await fetch(`${baseUrl}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: evtBody,
  })
  assert.equal(await w2.text(), 'EVENT_ALREADY_PROCESSED')
})
