import fs from 'node:fs'
import path from 'node:path'

const dbPath = process.argv[2]
process.env.NODE_ENV = 'test'
process.env.TURSO_DATABASE_URL = `file:${dbPath}`
process.env.JWT_SECRET = 'test_jwt_secret_key_2026'

const { app } = await import('../src/index.js')

const server = app.listen(0, async () => {
  const addr = server.address() as any
  const url = `http://127.0.0.1:${addr.port}/api/bookings`
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: `Worker ${process.pid}`,
        mobileNumber1: '9888777666',
        cameraId: 'mp-test-cam',
        bookingDate: '2026-12-30',
        bookingTime: '09:00',
        returnDate: '2026-12-31',
        returnTime: '18:00',
      }),
    })
    console.log(JSON.stringify({ pid: process.pid, status: res.status }))
  } finally {
    server.close()
    process.exit(0)
  }
})
