import { Router } from 'express'
import crypto from 'crypto'
import { db } from '../../db/client.js'
import { AuthenticatedRequest } from '../../middleware/auth.js'
import { logAudit } from '../../services/audit.js'

export const paymentsAdminRouter = Router()

/**
 * List Payments & Financial Ledger
 */
paymentsAdminRouter.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const { type, method, bookingId } = req.query as Record<string, string>
    let where = 'WHERE 1=1'
    const args: any[] = []

    if (type && type !== 'all') {
      where += ' AND p.type = ?'
      args.push(type)
    }
    if (method && method !== 'all') {
      where += ' AND p.method = ?'
      args.push(method)
    }
    if (bookingId) {
      where += ' AND p.booking_id = ?'
      args.push(Number(bookingId))
    }

    const result = await db.execute({
      sql: `
        SELECT p.*, b.reference as booking_reference, b.customer_name, b.camera_model
        FROM payments p
        LEFT JOIN bookings b ON b.id = p.booking_id
        ${where}
        ORDER BY p.id DESC
        LIMIT 200
      `,
      args,
    })

    const [revRes, depositHeldRes, depositRefundRes, refundRes] = await Promise.all([
      db.execute("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed' AND type IN ('advance', 'rental', 'balance', 'late_fee', 'damage_fee')"),
      db.execute("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed' AND type = 'deposit_hold'"),
      db.execute("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed' AND type = 'deposit_refund'"),
      db.execute("SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed' AND type = 'refund'"),
    ])

    const totalRevenue = Number(revRes.rows[0]?.total ?? 0)
    const depositsCollected = Number(depositHeldRes.rows[0]?.total ?? 0)
    const depositsRefunded = Number(depositRefundRes.rows[0]?.total ?? 0)
    const totalRefunds = Number(refundRes.rows[0]?.total ?? 0)

    return res.json({
      success: true,
      payments: result.rows,
      summary: {
        totalRevenue: req.admin!.isOwner ? totalRevenue : null,
        depositsCollected,
        depositsRefunded,
        depositsCurrentlyHeld: Math.max(0, depositsCollected - depositsRefunded),
        totalRefunds: req.admin!.isOwner ? totalRefunds : null,
      },
    })
  } catch (err) {
    console.error('List payments error:', err)
    return res.status(500).json({ success: false, message: 'Failed to load payments' })
  }
})

/**
 * Record Payment / Deposit / Refund (Idempotent, Integer INR amounts, Owner-only for refunds)
 */
paymentsAdminRouter.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    const { bookingId, type, amount, method = 'cash', referenceId, idempotencyKey, notes } = req.body

    if (!bookingId || !type || !amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'bookingId, type, and positive amount are required' })
    }

    const validTypes = ['advance', 'rental', 'balance', 'deposit_hold', 'deposit_refund', 'late_fee', 'damage_fee', 'refund']
    if (!validTypes.includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid payment type' })
    }

    if ((type === 'refund' || type === 'deposit_refund') && !req.admin!.isOwner) {
      return res.status(403).json({ success: false, message: 'Only Owner can authorize refunds' })
    }

    const intAmount = Math.round(Number(amount))
    const key = idempotencyKey || `pay-${bookingId}-${type}-${crypto.randomUUID()}`

    // Prevent duplicate financial transactions with same idempotencyKey
    const dupCheck = await db.execute({ sql: 'SELECT id FROM payments WHERE idempotency_key = ?', args: [key] })
    if (dupCheck.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Duplicate transaction detected (idempotency key already used)' })
    }

    const bookingRes = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [bookingId] })
    if (bookingRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }
    const b = bookingRes.rows[0] as any

    // Prevent refund exceeding eligible amounts
    if (type === 'deposit_refund') {
      const held = Number(b.security_deposit ?? 0)
      const alreadyRefunded = Number(b.refunded_deposit_amount ?? 0)
      const deductions = Number(b.late_fee ?? 0) + Number(b.damage_fee ?? 0) + Number(b.missing_items_fee ?? 0)
      const maxEligible = Math.max(0, held - alreadyRefunded - deductions)
      if (intAmount > maxEligible) {
        return res.status(400).json({
          success: false,
          message: `Deposit refund (₹${intAmount}) exceeds eligible refundable amount (₹${maxEligible}).`,
        })
      }
    }
    if (type === 'refund') {
      const paid = Number(b.paid_amount ?? 0)
      if (intAmount > paid) {
        return res.status(400).json({
          success: false,
          message: `Refund (₹${intAmount}) exceeds total paid rental amount (₹${paid}).`,
        })
      }
    }

    const now = new Date().toISOString()
    const insertRes = await db.execute({
      sql: `INSERT INTO payments (booking_id, customer_phone, type, amount, method, reference_id, idempotency_key, status, notes, recorded_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?)`,
      args: [bookingId, b.mobile_number1, type, intAmount, method, referenceId || null, key, notes || null, req.admin!.id, now],
    })

    // Update booking financial totals accurately
    if (['advance', 'rental', 'balance', 'late_fee', 'damage_fee'].includes(type)) {
      const newPaid = Number(b.paid_amount ?? 0) + intAmount
      const totalDue = Number(b.confirmed_amount ?? b.rental_amount ?? 0) + Number(b.late_fee ?? 0) + Number(b.damage_fee ?? 0)
      const nextPayStatus = newPaid >= totalDue && totalDue > 0 ? 'paid' : newPaid > 0 ? 'partial' : 'unpaid'
      const nextAdvance = type === 'advance' ? Number(b.advance_amount ?? 0) + intAmount : Number(b.advance_amount ?? 0)

      await db.execute({
        sql: 'UPDATE bookings SET paid_amount = ?, advance_amount = ?, payment_status = ?, updated_at = ? WHERE id = ?',
        args: [newPaid, nextAdvance, nextPayStatus, now, bookingId],
      })
    } else if (type === 'deposit_hold') {
      const heldRes = await db.execute({
        sql: "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE booking_id = ? AND type = 'deposit_hold' AND status = 'completed'",
        args: [bookingId],
      })
      const totalHeld = Number(heldRes.rows[0]?.total ?? intAmount)
      await db.execute({
        sql: "UPDATE bookings SET security_deposit = MAX(COALESCE(security_deposit, 0), ?), deposit_status = 'held', updated_at = ? WHERE id = ?",
        args: [totalHeld, now, bookingId],
      })
    } else if (type === 'deposit_refund') {
      const newRefunded = Number(b.refunded_deposit_amount ?? 0) + intAmount
      const held = Number(b.security_deposit ?? 0)
      const nextDepStatus = newRefunded >= held ? 'refunded' : 'partially_refunded'
      const nextBookingStatus = b.status === 'refund_pending' && newRefunded >= held ? 'returned' : b.status

      await db.execute({
        sql: 'UPDATE bookings SET refunded_deposit_amount = ?, deposit_status = ?, status = ?, updated_at = ? WHERE id = ?',
        args: [newRefunded, nextDepStatus, nextBookingStatus, now, bookingId],
      })
    } else if (type === 'refund') {
      const newPaid = Math.max(0, Number(b.paid_amount ?? 0) - intAmount)
      await db.execute({
        sql: "UPDATE bookings SET paid_amount = ?, payment_status = 'refunded', updated_at = ? WHERE id = ?",
        args: [newPaid, now, bookingId],
      })
    }

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'PAYMENT_RECORDED',
      entityType: 'payment',
      entityId: Number(insertRes.lastInsertRowid),
      details: { bookingId, type, amount: intAmount, method },
      ipAddress: req.ip,
    })

    return res.status(201).json({ success: true, id: Number(insertRes.lastInsertRowid), message: 'Transaction recorded' })
  } catch (err) {
    console.error('Record payment error:', err)
    return res.status(500).json({ success: false, message: 'Failed to record payment' })
  }
})
