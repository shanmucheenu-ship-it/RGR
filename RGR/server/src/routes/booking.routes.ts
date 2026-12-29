import { Router } from 'express'
import crypto from 'crypto'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { db } from '../db/client.js'
import { WhatsAppService } from '../services/whatsapp.js'
import { checkEquipmentAvailability, resolveEquipmentForCameraId } from '../services/availability.js'
import { calculateBookingPricing } from '../services/pricing.js'

export const bookingRouter = Router()

const publicBookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many booking requests. Please wait a few minutes.' },
})

const statusLookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many status lookup attempts. Please try again later.' },
})

const CAMERA_NAMES: Record<string, string> = {
  'canon-760d': 'Canon 760D',
  'canon-1500d': 'Canon 1500D',
  'canon-1300d': 'Canon 1300D',
  'canon-6d': 'Canon 6D',
  'canon-200d-mark2': 'Canon 200D Mark II',
  'nikon-d7100': 'Nikon D7100',
  'other': 'Other Camera',
}

const LENS_NAMES: Record<string, string> = {
  'lens-18-55': '18-55mm lens',
  'lens-55-250': '55-250mm lens (extra charge)',
  'lens-18-55-stm': '18-55mm STM — 200D only',
  'lens-18-55-and-55-250': '18-55mm and 55-250mm lens (extra charge)',
  'lens-75-300-6d': '75-300mm only (6D, extra charge)',
  'lens-28-80-6d': '28-80mm only (6D)',
  'lens-28-80-and-75-300-6d': '28-80mm and 75-300mm lens (extra charge, 6D)',
  'lens-other': 'Other Lens',
}

const customerBookingSchema = z.object({
  customerName: z.string().min(2),
  mobileNumber1: z.string().min(10),
  familyFriendName: z.string().optional(),
  mobileNumber2: z.string().optional(),
  customerEmail: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  cameraId: z.string().min(1),
  lensId: z.string().optional(),
  bookingDate: z.string().min(1),
  bookingTime: z.string().min(1),
  returnDate: z.string().min(1),
  returnTime: z.string().min(1),
  quantity: z.number().int().min(1).max(10).optional(),
  additionalItems: z.array(z.string()).optional(),
  extraBattery: z.string().optional(),
  idProofConfirm: z.string().optional(),
  hasReadTerms: z.string().optional(),
  screenshotConfirm: z.string().optional(),
  joinWhatsapp: z.string().optional(),
  shootType: z.string().optional(),
  shootLocation: z.string().optional(),
})

// Simple in-process mutex to serialize availability-checked writes across concurrent requests
let bookingLock: Promise<void> = Promise.resolve()
function withBookingLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = bookingLock
  let release!: () => void
  bookingLock = new Promise<void>(resolve => {
    release = resolve
  })
  return prev.then(fn).finally(() => release())
}

/**
 * Public: Check Equipment Availability
 */
bookingRouter.get('/availability', async (req, res) => {
  try {
    const { cameraId, bookingDate, returnDate, bookingTime, returnTime, quantity } = req.query as Record<string, string>
    if (!cameraId || !bookingDate || !returnDate) {
      return res.status(400).json({
        success: false,
        message: 'cameraId, bookingDate, and returnDate are required',
      })
    }
    const result = await checkEquipmentAvailability({
      cameraId,
      bookingDate,
      returnDate,
      bookingTime,
      returnTime,
      quantity: quantity ? Number(quantity) : 1,
      includePending: true,
    })
    return res.json({ success: true, ...result })
  } catch (err) {
    console.error('Availability check error:', err)
    return res.status(500).json({ success: false, message: 'Failed to check availability' })
  }
})

/**
 * Public: Submit a New Booking (Atomic Double-Booking Prevention)
 */
bookingRouter.post('/', publicBookingLimiter, async (req, res) => {
  try {
    const parsed = customerBookingSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid form data',
        errors: parsed.error.issues,
      })
    }

    const data = parsed.data
    const equipMatch = await resolveEquipmentForCameraId(data.cameraId)
    const cameraModel = CAMERA_NAMES[data.cameraId] || (equipMatch?.name ? String(equipMatch.name) : data.cameraId)
    const lensLabel = data.lensId ? (LENS_NAMES[data.lensId] || data.lensId) : 'Standard Kit Lens'
    const quantity = data.quantity ?? 1

    const outcome = await withBookingLock(async () => {
      let tx: Awaited<ReturnType<typeof db.transaction>> | null = null
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          tx = await db.transaction('write')
          break
        } catch (err: any) {
          if (String(err?.message || '').includes('SQLITE_BUSY') && attempt < 4) {
            await new Promise(r => setTimeout(r, 40 * (attempt + 1)))
            continue
          }
          throw err
        }
      }
      if (!tx) throw new Error('Could not acquire database write transaction')
      try {
        const avail = await checkEquipmentAvailability(
          {
            cameraId: data.cameraId,
            bookingDate: data.bookingDate,
            bookingTime: data.bookingTime,
            returnDate: data.returnDate,
            returnTime: data.returnTime,
            quantity,
            includePending: true,
          },
          tx
        )

        if (!avail.available) {
          await tx.rollback()
          return { conflict: true as const, reason: avail.reason || 'Equipment unavailable for selected dates.' }
        }

        // Calculate exact rental amount & security deposit matching customer checkout
        const { rentalAmount, securityDeposit } = await calculateBookingPricing(
          {
            cameraId: data.cameraId,
            lensId: data.lensId,
            bookingDate: data.bookingDate,
            returnDate: data.returnDate,
            quantity,
            additionalItems: data.additionalItems || [],
            extraBattery: data.extraBattery,
          },
          tx
        )

        const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase()
        const reference = `RGR-REQ-${randomHex}`
        const now = new Date().toISOString()

        const result = await tx.execute({
          sql: `INSERT INTO bookings (
            reference, customer_name, mobile_number1, family_friend_name, mobile_number2,
            customer_email, address, camera_id, camera_model, lens_id, lens_label,
            booking_date, booking_time, return_date, return_time, quantity, additional_items,
            extra_battery, id_proof_confirm, has_read_terms, screenshot_confirm,
            join_whatsapp, shoot_type, shoot_location, rental_amount, security_deposit,
            status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
          args: [
            reference,
            data.customerName,
            data.mobileNumber1,
            data.familyFriendName || null,
            data.mobileNumber2 || null,
            data.customerEmail || null,
            data.address || null,
            data.cameraId,
            cameraModel,
            data.lensId || null,
            lensLabel,
            data.bookingDate,
            data.bookingTime,
            data.returnDate,
            data.returnTime,
            quantity,
            JSON.stringify(data.additionalItems || []),
            data.extraBattery || 'no',
            data.idProofConfirm || 'confirmed',
            data.hasReadTerms || 'yes',
            data.screenshotConfirm || 'yes',
            data.joinWhatsapp || 'yes',
            data.shootType || null,
            data.shootLocation || null,
            rentalAmount,
            securityDeposit,
            now,
            now,
          ],
        })

        // Sync customer directory atomically (record WhatsApp opt-in only when explicitly consented)
        const optedIn = data.joinWhatsapp === 'yes' ? 1 : 0
        await tx.execute({
          sql: `INSERT INTO customers (name, phone, email, address, whatsapp_opt_in, whatsapp_opted_in_at, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(phone) DO UPDATE SET
                  name = excluded.name,
                  email = COALESCE(excluded.email, customers.email),
                  address = COALESCE(excluded.address, customers.address),
                  whatsapp_opt_in = CASE WHEN excluded.whatsapp_opt_in = 1 THEN 1 ELSE customers.whatsapp_opt_in END,
                  whatsapp_opted_in_at = CASE WHEN excluded.whatsapp_opt_in = 1 AND customers.whatsapp_opted_in_at IS NULL THEN excluded.whatsapp_opted_in_at ELSE customers.whatsapp_opted_in_at END,
                  updated_at = excluded.updated_at`,
          args: [
            data.customerName,
            data.mobileNumber1,
            data.customerEmail || null,
            data.address || null,
            optedIn,
            optedIn ? now : null,
            now,
            now,
          ],
        })

        await tx.commit()
        return { conflict: false as const, reference, bookingId: Number(result.lastInsertRowid) }
      } catch (txErr) {
        try {
          await tx.rollback()
        } catch {
          // ignore rollback error
        }
        throw txErr
      }
    })

    if (outcome.conflict) {
      return res.status(409).json({
        success: false,
        message: outcome.reason,
      })
    }

    try {
      await WhatsAppService.sendBookingReceived({
        id: outcome.bookingId,
        reference: outcome.reference,
        customer_name: data.customerName,
        mobile_number1: data.mobileNumber1,
        camera_model: cameraModel,
        booking_date: data.bookingDate,
        booking_time: data.bookingTime,
      })
    } catch (whatsappErr) {
      console.error('Failed to trigger WhatsApp notification on booking:', whatsappErr)
    }

    return res.status(201).json({
      success: true,
      reference: outcome.reference,
      bookingId: outcome.bookingId,
      message: 'Booking submitted successfully',
    })
  } catch (err: any) {
    console.error('Error submitting booking:', err)
    return res.status(500).json({ success: false, message: 'Server error processing booking' })
  }
})

/**
 * Public: Check Status by Reference
 */
bookingRouter.get('/:reference/status', statusLookupLimiter, async (req, res) => {
  try {
    const { reference } = req.params
    const result = await db.execute({
      sql: `SELECT reference, booking_code, status, customer_name, camera_model,
                   lens_label, additional_items, extra_battery, booking_date,
                   booking_time, return_date, return_time, confirmed_amount,
                   rejection_reason
            FROM bookings WHERE reference = ?`,
      args: [reference],
    })

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }

    const row = result.rows[0] as any
    let items: string[] = []
    try {
      items = JSON.parse(row.additional_items || '[]')
    } catch {
      items = []
    }

    return res.json({
      reference: row.reference,
      bookingCode: row.booking_code,
      status: row.status,
      customerName: row.customer_name,
      cameraModel: row.camera_model,
      lensLabel: row.lens_label,
      additionalItems: items,
      extraBattery: row.extra_battery === 'yes',
      bookingDate: row.booking_date,
      bookingTime: row.booking_time,
      returnDate: row.return_date,
      returnTime: row.return_time,
      confirmedAmount: row.confirmed_amount,
      rejectionReason: row.rejection_reason,
    })
  } catch (err) {
    console.error('Error checking booking status:', err)
    return res.status(500).json({ success: false, message: 'Server error checking status' })
  }
})

bookingRouter.get('/:reference', (req, res) => {
  res.redirect(`/api/bookings/${req.params.reference}/status`)
})
