import bcrypt from 'bcryptjs'
import { db } from './client.js'
import { ENV } from '../config/env.js'

export async function runSeed() {
  console.log('Seeding initial database data...')

  // 1. Seed Admin
  const adminRes = await db.execute({
    sql: 'SELECT id FROM admins WHERE email = ?',
    args: [ENV.ADMIN_EMAIL],
  })

  if (adminRes.rows.length === 0) {
    const passwordHash = await bcrypt.hash(ENV.ADMIN_PASSWORD, 10)
    await db.execute({
      sql: `INSERT INTO admins (email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?)`,
      args: [ENV.ADMIN_EMAIL, passwordHash, 'RGR Admin', 'superadmin', new Date().toISOString()],
    })
    console.log(`Admin account created: ${ENV.ADMIN_EMAIL} / (configured in .env)`)
  }

  // 2. Seed Equipment
  const equipCount = await db.execute('SELECT COUNT(*) as count FROM equipment')
  if (Number(equipCount.rows[0].count) === 0) {
    const now = new Date().toISOString()
    const equipmentItems = [
      // Cameras
      { name: 'Canon 760D', type: 'camera', model: '760D', dailyRate: 700, total: 2, imageUrl: '/cameras/canon-760d.jpg', desc: '24.2MP APS-C DSLR with articulating touchscreen' },
      { name: 'Canon 1500D', type: 'camera', model: '1500D', dailyRate: 600, total: 3, imageUrl: '/cameras/canon-1500d.jpg', desc: '24.1MP entry-level DSLR' },
      { name: 'Canon 1300D', type: 'camera', model: '1300D', dailyRate: 500, total: 2, imageUrl: '/cameras/canon-1300d.jpg', desc: '18MP beginner-friendly DSLR with Wi-Fi and NFC' },
      { name: 'Canon 6D', type: 'camera', model: '6D Full Frame', dailyRate: 1200, total: 2, imageUrl: '/cameras/canon-6d.jpg', desc: '20.2MP full-frame DSLR with low-light capability' },
      { name: 'Canon 200D Mark II', type: 'camera', model: '200D II', dailyRate: 900, total: 3, imageUrl: '/cameras/canon-200d-mark2.jpg', desc: '24.1MP lightweight DSLR with Dual Pixel AF' },
      { name: 'Nikon D7100', type: 'camera', model: 'D7100', dailyRate: 800, total: 2, imageUrl: '/cameras/nikon-d7100.jpg', desc: '24.1MP enthusiast DSLR with weather sealing' },
      // Lenses
      { name: '18-55mm Kit Lens', type: 'lens', model: 'EF-S 18-55mm', dailyRate: 200, total: 5, desc: 'Standard zoom lens' },
      { name: '55-250mm Telephoto Zoom Lens', type: 'lens', model: 'EF-S 55-250mm IS', dailyRate: 350, total: 3, desc: 'Telephoto zoom lens' },
      { name: '28-80mm Wide-to-Standard Lens', type: 'lens', model: 'EF 28-80mm', dailyRate: 300, total: 2, desc: 'Full-frame lens for Canon 6D' },
      { name: '75-300mm Telephoto Lens', type: 'lens', model: 'EF 75-300mm', dailyRate: 400, total: 2, desc: 'Telephoto zoom for Canon 6D' },
      // Accessories
      { name: 'Heavy Duty Tripod', type: 'accessory', model: 'Pro 65"', dailyRate: 150, total: 6, desc: 'Sturdy camera tripod' },
      { name: 'Wireless Collar Mic', type: 'accessory', model: 'Wireless Mic Set', dailyRate: 250, total: 4, desc: 'Wireless audio system' },
      { name: 'Reflector 5-in-1', type: 'accessory', model: '42" Oval 5-in-1', dailyRate: 100, total: 4, desc: 'Lighting reflector kit' },
      { name: 'Mobile Gimbal Stabilizer', type: 'accessory', model: '3-Axis Gimbal', dailyRate: 350, total: 2, desc: 'Smartphone stabilization gimbal' },
      { name: 'Flash Light Speedlite', type: 'accessory', model: 'TTL Speedlite', dailyRate: 250, total: 3, desc: 'External camera flash' },
      { name: 'Ring Light with Stand', type: 'accessory', model: '18" LED Ring', dailyRate: 200, total: 3, desc: 'Beauty ring light' },
    ]

    for (const item of equipmentItems as any[]) {
      await db.execute({
        sql: `INSERT INTO equipment (name, name_tamil, type, model, daily_rate, total_count, available_count, status, image_url, description, description_tamil, created_at)
              VALUES (?, null, ?, ?, ?, ?, ?, 'available', ?, ?, null, ?)`,
        args: [item.name, item.type, item.model, item.dailyRate, item.total, item.total, item.imageUrl || null, item.desc, now],
      })
    }
    console.log(`Seeded ${equipmentItems.length} equipment items.`)
  }

  // Never insert demo reservations into the live rental calendar.
  if (process.env.VERCEL || ENV.NODE_ENV === 'production') return

  // 3. Seed Sample Bookings if empty
  const bookingCount = await db.execute('SELECT COUNT(*) as count FROM bookings')
  if (Number(bookingCount.rows[0].count) === 0) {
    const now = new Date().toISOString()
    const sampleBookings = [
      {
        reference: 'RGR-REQ-7841',
        booking_code: 'RGR-BK-2026-981',
        customer_name: 'Senthil Kumar',
        mobile_number1: '9840123456',
        family_friend_name: 'Ravi',
        mobile_number2: '9840123457',
        customer_email: 'senthil@example.com',
        address: 'Gandhipuram, Coimbatore',
        camera_id: 'canon-200d-mark2',
        camera_model: 'Canon 200D Mark II',
        lens_id: 'lens-18-55-stm',
        lens_label: '18-55mm STM — 200D only',
        booking_date: '2026-10-25',
        booking_time: '09:00',
        return_date: '2026-10-26',
        return_time: '18:00',
        additional_items: JSON.stringify(['Tripod', 'Mic']),
        extra_battery: 'yes',
        id_proof_confirm: 'confirmed',
        has_read_terms: 'yes',
        screenshot_confirm: 'yes',
        join_whatsapp: 'yes',
        shoot_type: 'Pre-wedding photoshoot',
        shoot_location: 'Marudhamalai Foothills, Coimbatore',
        id_proof_type: 'Aadhaar Card',
        id_proof_number: 'XXXX-XXXX-4812',
        status: 'confirmed',
        confirmed_amount: 1950,
        admin_notes: 'Advance verified. Original Aadhaar required at pickup.',
      },
      {
        reference: 'RGR-REQ-7842',
        booking_code: null,
        customer_name: 'Praveen Raj',
        mobile_number1: '9876543210',
        family_friend_name: 'Anand',
        mobile_number2: '9876543211',
        customer_email: 'praveen@example.com',
        address: 'RS Puram, Coimbatore',
        camera_id: 'canon-6d',
        camera_model: 'Canon 6D',
        lens_id: 'lens-28-80-and-75-300-6d',
        lens_label: '28-80mm and 75-300mm lens (extra charge, 6D)',
        booking_date: '2026-10-27',
        booking_time: '10:00',
        return_date: '2026-10-28',
        return_time: '20:00',
        additional_items: JSON.stringify(['Tripod', 'Reflector']),
        extra_battery: 'no',
        id_proof_confirm: 'confirmed',
        has_read_terms: 'yes',
        screenshot_confirm: 'yes',
        join_whatsapp: 'yes',
        shoot_type: 'Short Film Shoot',
        shoot_location: 'Ukkadam, Coimbatore',
        id_proof_type: 'Driving License',
        id_proof_number: 'TN-37-XXXXXX',
        status: 'pending',
        confirmed_amount: null,
        admin_notes: null,
      },
    ]

    for (const b of sampleBookings) {
      await db.execute({
        sql: `INSERT INTO bookings (
          reference, booking_code, customer_name, mobile_number1, family_friend_name, mobile_number2,
          customer_email, address, camera_id, camera_model, lens_id, lens_label, booking_date,
          booking_time, return_date, return_time, additional_items, extra_battery, id_proof_confirm,
          has_read_terms, screenshot_confirm, join_whatsapp, shoot_type, shoot_location, id_proof_type,
          id_proof_number, status, confirmed_amount, admin_notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          b.reference, b.booking_code, b.customer_name, b.mobile_number1, b.family_friend_name, b.mobile_number2,
          b.customer_email, b.address, b.camera_id, b.camera_model, b.lens_id, b.lens_label, b.booking_date,
          b.booking_time, b.return_date, b.return_time, b.additional_items, b.extra_battery, b.id_proof_confirm,
          b.has_read_terms, b.screenshot_confirm, b.join_whatsapp, b.shoot_type, b.shoot_location, b.id_proof_type,
          b.id_proof_number, b.status, b.confirmed_amount, b.admin_notes, now, now
        ],
      })
    }
    console.log(`Seeded ${sampleBookings.length} initial bookings.`)
  }

  console.log('Seeding finished successfully.')
}

const isMainModule = process.argv[1] && (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'))
if (isMainModule) {
  runSeed()
    .then(() => {
      console.log('Seed script finished.')
      process.exit(0)
    })
    .catch(err => {
      console.error('Seed failed:', err)
      process.exit(1)
    })
}
