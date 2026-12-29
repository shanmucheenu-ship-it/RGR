import { Router } from 'express'
import crypto from 'crypto'
import { db } from '../../db/client.js'
import { AuthenticatedRequest } from '../../middleware/auth.js'
import { WhatsAppService } from '../../services/whatsapp.js'
import { checkEquipmentAvailability, resolveEquipmentForCameraId } from '../../services/availability.js'
import { logAudit } from '../../services/audit.js'

export const bookingsAdminRouter = Router()

function hashPickupCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex')
}

function mapBookingRow(row: any) {
  const confirmed = Number(row.confirmed_amount ?? 0)
  const rental = Number(row.rental_amount ?? 0)
  const totalAmount = confirmed > 0 ? confirmed : rental
  const paidAmount = Number(row.paid_amount ?? 0)
  const remainingBalance = Math.max(0, totalAmount - paidAmount)
  return {
    id: Number(row.id),
    reference: row.reference,
    bookingCode: row.booking_code,
    customerName: row.customer_name,
    customerPhone: row.mobile_number1,
    cameraId: row.camera_id,
    cameraModel: row.camera_model,
    lens: row.lens_label,
    quantity: Number(row.quantity ?? 1),
    assignedUnitId: row.assigned_unit_id ? Number(row.assigned_unit_id) : null,
    bookingDate: row.booking_date,
    bookingTime: row.booking_time,
    returnDate: row.return_date,
    returnTime: row.return_time,
    rentalAmount: totalAmount,
    advanceAmount: Number(row.advance_amount ?? 0),
    paidAmount,
    remainingBalance,
    securityDeposit: Number(row.security_deposit ?? 0),
    depositStatus: row.deposit_status || 'none',
    refundedDepositAmount: Number(row.refunded_deposit_amount ?? 0),
    lateFee: Number(row.late_fee ?? 0),
    damageFee: Number(row.damage_fee ?? 0),
    missingItemsFee: Number(row.missing_items_fee ?? 0),
    paymentStatus: row.payment_status || 'unpaid',
    verificationStatus: row.verification_status || 'pending',
    status: row.status,
    createdAt: row.created_at,
  }
}

/**
 * List Bookings with Server-Side Search, Filters & Pagination
 */
bookingsAdminRouter.get('/', async (req, res) => {
  try {
    const {
      status,
      paymentStatus,
      search,
      dateFrom,
      dateTo,
      overdueOnly,
      page = '1',
      limit = '25',
    } = req.query as Record<string, string>

    const pageNum = Math.max(1, Number(page) || 1)
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 25))
    const offset = (pageNum - 1) * limitNum
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

    let where = 'WHERE 1=1'
    const args: any[] = []

    if (status && status !== 'all') {
      where += ' AND status = ?'
      args.push(status)
    }
    if (paymentStatus && paymentStatus !== 'all') {
      where += ' AND COALESCE(payment_status, \'unpaid\') = ?'
      args.push(paymentStatus)
    }
    if (dateFrom) {
      where += ' AND booking_date >= ?'
      args.push(dateFrom)
    }
    if (dateTo) {
      where += ' AND return_date <= ?'
      args.push(dateTo)
    }
    if (overdueOnly === 'true') {
      where += " AND status IN ('picked_up', 'active', 'overdue') AND return_date < ?"
      args.push(today)
    }
    if (search && search.trim()) {
      const q = `%${search.trim()}%`
      where += ' AND (customer_name LIKE ? OR reference LIKE ? OR mobile_number1 LIKE ? OR booking_code LIKE ? OR camera_model LIKE ?)'
      args.push(q, q, q, q, q)
    }

    const countRes = await db.execute({ sql: `SELECT COUNT(*) as total FROM bookings ${where}`, args })
    const total = Number(countRes.rows[0]?.total ?? 0)

    const result = await db.execute({
      sql: `
        SELECT b.*,
               c.id as cust_id,
               c.is_flagged as cust_flagged,
               c.is_blocked as cust_blocked,
               c.notes as cust_notes,
               (SELECT COUNT(*) FROM bookings b2 WHERE b2.mobile_number1 = b.mobile_number1) as cust_total_orders
        FROM bookings b
        LEFT JOIN customers c ON c.phone = b.mobile_number1
        ${where.replace(/\b(status|payment_status|booking_date|return_date|customer_name|reference|mobile_number1|booking_code|camera_model)\b/g, 'b.$1')}
        ORDER BY b.id DESC LIMIT ? OFFSET ?
      `,
      args: [...args, limitNum, offset],
    })

    return res.json({
      success: true,
      bookings: result.rows.map((row: any) => ({
        ...mapBookingRow(row),
        customerId: row.cust_id ? Number(row.cust_id) : null,
        isBadCustomer: Boolean(row.cust_flagged || row.cust_blocked),
        isBlockedCustomer: Boolean(row.cust_blocked),
        customerFlagNotes: row.cust_notes || '',
        customerTotalOrders: Number(row.cust_total_orders ?? 1),
        isRepeatCustomer: Number(row.cust_total_orders ?? 1) > 1,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    })
  } catch (err) {
    console.error('List bookings error:', err)
    return res.status(500).json({ success: false, message: 'Error retrieving bookings' })
  }
})

/**
 * Get Booking Detail + Conflicts + Payments + Activity Logs
 */
bookingsAdminRouter.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const result = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }

    const b = result.rows[0] as any

    const [conflictResult, paymentsResult, auditResult, availUnitsResult, custRes, custOrdersRes] = await Promise.all([
      db.execute({
        sql: `SELECT id, reference, customer_name, booking_date, return_date, status
              FROM bookings
              WHERE camera_id = ? AND id != ? AND status IN ('confirmed', 'picked_up', 'active', 'overdue')
                AND ((booking_date <= ? AND return_date >= ?) OR (booking_date <= ? AND return_date >= ?) OR (booking_date >= ? AND return_date <= ?))`,
        args: [b.camera_id, b.id, b.booking_date, b.booking_date, b.return_date, b.return_date, b.booking_date, b.return_date],
      }),
      db.execute({ sql: 'SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC', args: [b.id] }),
      db.execute({
        sql: "SELECT id, admin_email, action, details, created_at FROM audit_logs WHERE entity_type = 'booking' AND entity_id = ? ORDER BY id DESC LIMIT 30",
        args: [String(b.id)],
      }),
      (async () => {
        const eq = await resolveEquipmentForCameraId(String(b.camera_id))
        if (!eq) return { rows: [] }
        return db.execute({
          sql: 'SELECT id, asset_code, serial_number, status, condition FROM equipment_units WHERE equipment_id = ?',
          args: [eq.id],
        })
      })(),
      db.execute({ sql: 'SELECT * FROM customers WHERE phone = ?', args: [b.mobile_number1] }),
      db.execute({
        sql: `SELECT id, reference, camera_model, booking_date, return_date, status, COALESCE(confirmed_amount, rental_amount, 0) as amount, COALESCE(paid_amount, 0) as paid
              FROM bookings WHERE mobile_number1 = ? ORDER BY id DESC`,
        args: [b.mobile_number1],
      }),
    ])

    let accessories: string[] = []
    try {
      accessories = JSON.parse(b.additional_items || '[]')
    } catch {
      accessories = []
    }

    const base = mapBookingRow(b)
    return res.json({
      success: true,
      booking: {
        ...base,
        alternatePhone: b.mobile_number2,
        familyFriendName: b.family_friend_name,
        customerEmail: b.customer_email,
        address: b.address,
        accessories,
        batteryCount: b.extra_battery === 'yes' ? '2 (1 Standard + 1 Extra)' : '1 (Standard)',
        shootType: b.shoot_type,
        shootLocation: b.shoot_location,
        idProofType: b.id_proof_type,
        idProofNumber: b.id_proof_number
          ? String(b.id_proof_number).length > 4
            ? `XXXX-XXXX-${String(b.id_proof_number).slice(-4)}`
            : 'XXXX'
          : null,
        idProofFile: b.id_proof_file,
        adminNotes: b.admin_notes,
        rejectionReason: b.rejection_reason,
        cancellationReason: b.cancellation_reason,
        conditionNotes: b.condition_notes,
        handoverChecklist: b.handover_checklist ? JSON.parse(b.handover_checklist) : null,
        returnChecklist: b.return_checklist ? JSON.parse(b.return_checklist) : null,
        pickedUpAt: b.picked_up_at,
        returnedAt: b.returned_at,
        completedAt: b.completed_at,
        pickupCodeExpiresAt: b.pickup_code_expires_at,
        pickupCodeUsed: Boolean(b.pickup_code_used_at),
        conflicts: conflictResult.rows.map((c: any) => ({
          id: c.id,
          reference: c.reference,
          customerName: c.customer_name,
          bookingDate: c.booking_date,
          returnDate: c.return_date,
          status: c.status,
        })),
        payments: paymentsResult.rows,
        activityLogs: auditResult.rows,
        availableUnits: availUnitsResult.rows,
        customerProfile: (() => {
          const c = custRes.rows[0] as any
          const orders = custOrdersRes.rows as any[]
          return {
            id: c ? Number(c.id) : null,
            kycStatus: c?.kyc_status || 'pending',
            isFlagged: Boolean(c?.is_flagged),
            isBlocked: Boolean(c?.is_blocked),
            isBadCustomer: Boolean(c?.is_flagged || c?.is_blocked),
            notes: c?.notes || '',
            totalOrders: orders.length,
            isRepeatCustomer: orders.length > 1,
            orderHistory: orders.map(o => ({
              id: Number(o.id),
              reference: o.reference,
              cameraModel: o.camera_model,
              bookingDate: o.booking_date,
              returnDate: o.return_date,
              status: o.status,
              amount: Number(o.amount ?? 0),
              paid: Number(o.paid ?? 0),
            })),
          }
        })(),
      },
    })
  } catch (err) {
    console.error('Error fetching booking detail:', err)
    return res.status(500).json({ success: false, message: 'Server error' })
  }
})

/**
 * Approve Booking & Issue Secure Single-Use Pickup Code
 */
bookingsAdminRouter.post('/:id/approve', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const { adminNotes, confirmedAmount, securityDeposit } = req.body

    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }
    const b = existing.rows[0] as any

    if (b.status !== 'pending') {
      return res.status(409).json({
        success: false,
        message: `Cannot approve booking in '${b.status}' state. Only pending bookings can be approved.`,
      })
    }

    // Revalidate availability before approving
    const avail = await checkEquipmentAvailability({
      cameraId: String(b.camera_id),
      bookingDate: String(b.booking_date),
      bookingTime: String(b.booking_time),
      returnDate: String(b.return_date),
      returnTime: String(b.return_time),
      quantity: Number(b.quantity ?? 1),
      excludeBookingId: Number(b.id),
      includePending: false,
    })

    if (!avail.available) {
      return res.status(409).json({
        success: false,
        message: avail.reason || 'Equipment is no longer available for these dates.',
      })
    }

    const randomCode = crypto.randomInt(100000, 999999).toString()
    const bookingCode = b.booking_code || `RGR-BK-${new Date().getFullYear()}-${randomCode.slice(0, 4)}`
    const codeHash = hashPickupCode(bookingCode)
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()
    const now = new Date().toISOString()
    const finalAmount = confirmedAmount !== undefined ? Number(confirmedAmount) : Number(b.confirmed_amount ?? b.rental_amount ?? 0)
    const finalDeposit = securityDeposit !== undefined ? Number(securityDeposit) : Number(b.security_deposit ?? 0)

    await db.execute({
      sql: `UPDATE bookings
            SET status = 'confirmed',
                booking_code = ?,
                pickup_code_hash = ?,
                pickup_code_expires_at = ?,
                pickup_code_attempts = 0,
                confirmed_amount = ?,
                security_deposit = ?,
                admin_notes = ?,
                updated_at = ?
            WHERE id = ?`,
      args: [
        bookingCode,
        codeHash,
        expiresAt,
        finalAmount,
        finalDeposit,
        adminNotes || b.admin_notes || null,
        now,
        id,
      ],
    })

    let whatsappStatus = ''
    try {
      const waRes = await WhatsAppService.sendBookingConfirmed({
        id: b.id,
        reference: b.reference,
        booking_code: bookingCode,
        customer_name: b.customer_name,
        mobile_number1: b.mobile_number1,
        camera_model: b.camera_model,
        booking_date: b.booking_date,
        booking_time: b.booking_time,
        return_date: b.return_date,
        return_time: b.return_time,
      })
      whatsappStatus = waRes.message
    } catch (waErr: any) {
      whatsappStatus = `WhatsApp dispatch warning: ${waErr.message}`
    }

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BOOKING_APPROVED',
      entityType: 'booking',
      entityId: id,
      details: { bookingCode, finalAmount, finalDeposit },
      ipAddress: req.ip,
    })

    const updated = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    return res.json({
      success: true,
      message: 'Booking approved successfully!',
      whatsappStatus,
      booking: mapBookingRow(updated.rows[0]),
    })
  } catch (err) {
    console.error('Approve error:', err)
    return res.status(500).json({ success: false, message: 'Failed to approve booking' })
  }
})

/**
 * Reject Booking
 */
bookingsAdminRouter.post('/:id/reject', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const { rejectionReason } = req.body

    if (!rejectionReason || !String(rejectionReason).trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' })
    }

    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }
    const b = existing.rows[0] as any

    if (!['pending', 'confirmed'].includes(b.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot reject booking in '${b.status}' state.`,
      })
    }

    const now = new Date().toISOString()
    await db.execute({
      sql: `UPDATE bookings SET status = 'rejected', rejection_reason = ?, updated_at = ? WHERE id = ?`,
      args: [String(rejectionReason).trim(), now, id],
    })

    let whatsappStatus = ''
    try {
      const waRes = await WhatsAppService.sendBookingRejected(
        {
          id: b.id,
          reference: b.reference,
          customer_name: b.customer_name,
          mobile_number1: b.mobile_number1,
          camera_model: b.camera_model,
        },
        rejectionReason
      )
      whatsappStatus = waRes.message
    } catch (waErr: any) {
      whatsappStatus = `WhatsApp dispatch warning: ${waErr.message}`
    }

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BOOKING_REJECTED',
      entityType: 'booking',
      entityId: id,
      details: { rejectionReason },
      ipAddress: req.ip,
    })

    return res.json({
      success: true,
      message: 'Booking rejected',
      whatsappStatus,
    })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to reject booking' })
  }
})

/**
 * Cancel Booking
 */
bookingsAdminRouter.post('/:id/cancel', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const { cancellationReason } = req.body

    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }
    const b = existing.rows[0] as any

    if (!['pending', 'confirmed'].includes(b.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot cancel booking in '${b.status}' state.`,
      })
    }

    await db.execute({
      sql: `UPDATE bookings SET status = 'cancelled', cancellation_reason = ?, updated_at = ? WHERE id = ?`,
      args: [cancellationReason || 'Cancelled by admin', new Date().toISOString(), id],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BOOKING_CANCELLED',
      entityType: 'booking',
      entityId: id,
      details: { cancellationReason },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Booking cancelled' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to cancel booking' })
  }
})

/**
 * Reschedule Booking (Revalidates availability)
 */
bookingsAdminRouter.post('/:id/reschedule', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const { bookingDate, bookingTime, returnDate, returnTime } = req.body

    if (!bookingDate || !returnDate) {
      return res.status(400).json({ success: false, message: 'New bookingDate and returnDate are required' })
    }

    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }
    const b = existing.rows[0] as any

    if (['rejected', 'cancelled', 'completed'].includes(b.status)) {
      return res.status(409).json({ success: false, message: `Cannot reschedule '${b.status}' booking.` })
    }

    const avail = await checkEquipmentAvailability({
      cameraId: String(b.camera_id),
      bookingDate,
      bookingTime: bookingTime || b.booking_time,
      returnDate,
      returnTime: returnTime || b.return_time,
      quantity: Number(b.quantity ?? 1),
      excludeBookingId: Number(b.id),
      includePending: false,
    })

    if (!avail.available) {
      return res.status(409).json({ success: false, message: avail.reason || 'Requested dates are unavailable.' })
    }

    await db.execute({
      sql: `UPDATE bookings
            SET booking_date = ?, booking_time = ?, return_date = ?, return_time = ?, updated_at = ?
            WHERE id = ?`,
      args: [bookingDate, bookingTime || b.booking_time, returnDate, returnTime || b.return_time, new Date().toISOString(), id],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BOOKING_RESCHEDULED',
      entityType: 'booking',
      entityId: id,
      details: { bookingDate, returnDate },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Booking rescheduled successfully' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to reschedule booking' })
  }
})

/**
 * Confirm Equipment Pickup / Handover (Verifies single-use pickup code + assigns unit)
 */
bookingsAdminRouter.post('/:id/pickup', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const { pickupCode, assignedUnitId, handoverChecklist, conditionNotes, securityDepositCollected } = req.body

    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }
    const b = existing.rows[0] as any

    if (b.status !== 'confirmed') {
      return res.status(409).json({
        success: false,
        message: `Cannot mark pickup for booking in '${b.status}' state. Must be confirmed first.`,
      })
    }

    if (b.pickup_code_used_at) {
      return res.status(409).json({ success: false, message: 'Pickup code has already been used.' })
    }

    const attempts = Number(b.pickup_code_attempts ?? 0)
    if (attempts >= 5) {
      return res.status(429).json({
        success: false,
        message: 'Too many invalid pickup code attempts. Please re-issue or verify manually as Owner.',
      })
    }

    if (b.pickup_code_expires_at && new Date(b.pickup_code_expires_at).getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: 'Pickup verification code has expired.' })
    }

    const expectedHash = b.pickup_code_hash || (b.booking_code ? hashPickupCode(b.booking_code) : null)
    if (expectedHash) {
      if (!pickupCode || hashPickupCode(String(pickupCode)) !== expectedHash) {
        await db.execute({
          sql: 'UPDATE bookings SET pickup_code_attempts = COALESCE(pickup_code_attempts, 0) + 1 WHERE id = ?',
          args: [id],
        })
        return res.status(400).json({ success: false, message: 'Invalid pickup verification code.' })
      }
    }

    const now = new Date().toISOString()
    const depositHeld = securityDepositCollected !== undefined ? Number(securityDepositCollected) : Number(b.security_deposit ?? 0)

    await db.execute({
      sql: `UPDATE bookings
            SET status = 'picked_up',
                assigned_unit_id = ?,
                handover_checklist = ?,
                condition_notes = ?,
                pickup_code_used_at = ?,
                picked_up_at = ?,
                security_deposit = ?,
                deposit_status = CASE WHEN ? > 0 THEN 'held' ELSE COALESCE(deposit_status, 'none') END,
                updated_at = ?
            WHERE id = ?`,
      args: [
        assignedUnitId || null,
        handoverChecklist ? JSON.stringify(handoverChecklist) : null,
        conditionNotes || null,
        now,
        now,
        depositHeld,
        depositHeld,
        now,
        id,
      ],
    })

    // Update equipment & unit counts
    if (assignedUnitId) {
      await db.execute({
        sql: "UPDATE equipment_units SET status = 'rented', updated_at = ? WHERE id = ?",
        args: [now, assignedUnitId],
      })
    }
    const equip = await resolveEquipmentForCameraId(String(b.camera_id))
    if (equip) {
      const qty = Number(b.quantity ?? 1)
      await db.execute({
        sql: 'UPDATE equipment SET available_count = MAX(0, available_count - ?) WHERE id = ?',
        args: [qty, equip.id],
      })
    }

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BOOKING_PICKUP_CONFIRMED',
      entityType: 'booking',
      entityId: id,
      details: { assignedUnitId, depositHeld },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Equipment handover confirmed. Rental is now active.' })
  } catch (err) {
    console.error('Pickup error:', err)
    return res.status(500).json({ success: false, message: 'Failed to confirm pickup' })
  }
})

/**
 * Process Equipment Return & Calculate Late/Damage Fees + Refundable Deposit
 */
bookingsAdminRouter.post('/:id/return', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const {
      returnChecklist,
      conditionNotes,
      lateFee = 0,
      damageFee = 0,
      missingItemsFee = 0,
      markUnitDamaged = false,
    } = req.body

    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' })
    }
    const b = existing.rows[0] as any

    if (!['picked_up', 'active', 'overdue'].includes(b.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot process return for booking in '${b.status}' state.`,
      })
    }

    const now = new Date().toISOString()
    const late = Math.max(0, Math.round(Number(lateFee) || 0))
    const damage = Math.max(0, Math.round(Number(damageFee) || 0))
    const missing = Math.max(0, Math.round(Number(missingItemsFee) || 0))
    const totalDeductions = late + damage + missing

    const heldDeposit = Number(b.security_deposit ?? 0)
    const refundableDeposit = Math.max(0, heldDeposit - totalDeductions)
    const nextStatus = refundableDeposit > 0 && b.deposit_status === 'held' ? 'refund_pending' : 'returned'

    await db.execute({
      sql: `UPDATE bookings
            SET status = ?,
                return_checklist = ?,
                condition_notes = COALESCE(?, condition_notes),
                late_fee = ?,
                damage_fee = ?,
                missing_items_fee = ?,
                returned_at = ?,
                updated_at = ?
            WHERE id = ?`,
      args: [
        nextStatus,
        returnChecklist ? JSON.stringify(returnChecklist) : null,
        conditionNotes || null,
        late,
        damage,
        missing,
        now,
        now,
        id,
      ],
    })

    // Restore unit & inventory stock (unless marked damaged)
    if (b.assigned_unit_id) {
      await db.execute({
        sql: `UPDATE equipment_units SET status = ?, last_inspection_date = ?, updated_at = ? WHERE id = ?`,
        args: [markUnitDamaged ? 'damaged' : 'available', now.slice(0, 10), now, b.assigned_unit_id],
      })
    }
    if (!markUnitDamaged) {
      const equip = await resolveEquipmentForCameraId(String(b.camera_id))
      if (equip) {
        const qty = Number(b.quantity ?? 1)
        await db.execute({
          sql: 'UPDATE equipment SET available_count = MIN(total_count, available_count + ?) WHERE id = ?',
          args: [qty, equip.id],
        })
      }
    }

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BOOKING_RETURN_PROCESSED',
      entityType: 'booking',
      entityId: id,
      details: { late, damage, missing, refundableDeposit, markUnitDamaged },
      ipAddress: req.ip,
    })

    return res.json({
      success: true,
      message: 'Equipment return processed.',
      refundableDeposit,
      nextStatus,
    })
  } catch (err) {
    console.error('Return error:', err)
    return res.status(500).json({ success: false, message: 'Failed to process return' })
  }
})

/**
 * Mark Booking Completed
 */
bookingsAdminRouter.post('/:id/complete', async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Booking not found' })
    const b = existing.rows[0] as any

    if (!['returned', 'refund_pending'].includes(b.status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot complete booking in '${b.status}' state. Process return first.`,
      })
    }

    const now = new Date().toISOString()
    await db.execute({
      sql: `UPDATE bookings SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?`,
      args: [now, now, id],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BOOKING_COMPLETED',
      entityType: 'booking',
      entityId: id,
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Booking marked as completed' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to complete booking' })
  }
})

/**
 * Resend Notification
 */
bookingsAdminRouter.post('/:id/resend-notification', async (req, res) => {
  try {
    const { id } = req.params
    const existing = await db.execute({ sql: 'SELECT * FROM bookings WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Booking not found' })

    const b = existing.rows[0] as any
    let waRes
    if (b.status === 'confirmed' && b.booking_code) {
      waRes = await WhatsAppService.sendBookingConfirmed({
        id: b.id,
        reference: b.reference,
        booking_code: b.booking_code,
        customer_name: b.customer_name,
        mobile_number1: b.mobile_number1,
        camera_model: b.camera_model,
        booking_date: b.booking_date,
        booking_time: b.booking_time,
        return_date: b.return_date,
        return_time: b.return_time,
      })
    } else {
      waRes = await WhatsAppService.sendBookingReceived({
        id: b.id,
        reference: b.reference,
        customer_name: b.customer_name,
        mobile_number1: b.mobile_number1,
        camera_model: b.camera_model,
        booking_date: b.booking_date,
        booking_time: b.booking_time,
      })
    }

    return res.json({ success: true, message: waRes.message })
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message })
  }
})
