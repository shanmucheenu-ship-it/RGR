import { Router } from 'express'
import { db } from '../../db/client.js'
import { AuthenticatedRequest } from '../../middleware/auth.js'
import { logAudit } from '../../services/audit.js'

export const customersAdminRouter = Router()

function maskDocNumber(raw?: string | null): string {
  if (!raw) return '—'
  const cleaned = String(raw).trim()
  if (cleaned.length <= 4) return 'XXXX'
  return `XXXX-XXXX-${cleaned.slice(-4)}`
}

/**
 * List Customers with Aggregated Booking & Spend Stats
 */
customersAdminRouter.get('/', async (req, res) => {
  try {
    const { search, kycStatus, blocked } = req.query as Record<string, string>
    let where = 'WHERE 1=1'
    const args: any[] = []

    if (kycStatus && kycStatus !== 'all') {
      where += ' AND c.kyc_status = ?'
      args.push(kycStatus)
    }
    if (blocked === 'true') {
      where += ' AND c.is_blocked = 1'
    }
    if (search && search.trim()) {
      const q = `%${search.trim()}%`
      where += ' AND (c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)'
      args.push(q, q, q)
    }

    const result = await db.execute({
      sql: `
        SELECT c.*,
               COUNT(b.id) as total_bookings,
               SUM(CASE WHEN b.status IN ('returned', 'completed') THEN 1 ELSE 0 END) as completed_rentals,
               COALESCE(SUM(CASE WHEN b.status NOT IN ('rejected', 'cancelled') THEN COALESCE(b.paid_amount, 0) ELSE 0 END), 0) as total_spending
        FROM customers c
        LEFT JOIN bookings b ON b.mobile_number1 = c.phone
        ${where}
        GROUP BY c.id
        ORDER BY c.id DESC
      `,
      args,
    })

    const customers = result.rows.map((r: any) => ({
      id: Number(r.id),
      name: r.name,
      phone: r.phone,
      email: r.email || '',
      address: r.address || '',
      kycStatus: r.kyc_status || 'pending',
      kycDocType: r.kyc_doc_type || '',
      kycDocMasked: maskDocNumber(r.kyc_doc_masked),
      isFlagged: Boolean(r.is_flagged),
      isBlocked: Boolean(r.is_blocked),
      notes: r.notes || '',
      totalBookings: Number(r.total_bookings ?? 0),
      completedRentals: Number(r.completed_rentals ?? 0),
      totalSpending: Number(r.total_spending ?? 0),
      createdAt: r.created_at,
    }))

    return res.json({ success: true, customers })
  } catch (err) {
    console.error('List customers error:', err)
    return res.status(500).json({ success: false, message: 'Failed to load customers' })
  }
})

/**
 * Customer Detail + Rental & Payment History
 */
customersAdminRouter.get('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const custRes = await db.execute({ sql: 'SELECT * FROM customers WHERE id = ?', args: [req.params.id] })
    if (custRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Customer not found' })
    }
    const c = custRes.rows[0] as any

    const [bookingsRes, paymentsRes] = await Promise.all([
      db.execute({
        sql: 'SELECT * FROM bookings WHERE mobile_number1 = ? ORDER BY id DESC',
        args: [c.phone],
      }),
      db.execute({
        sql: 'SELECT * FROM payments WHERE customer_phone = ? ORDER BY id DESC',
        args: [c.phone],
      }),
    ])

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'CUSTOMER_PROFILE_VIEWED',
      entityType: 'customer',
      entityId: c.id,
      ipAddress: req.ip,
    })

    return res.json({
      success: true,
      customer: {
        id: Number(c.id),
        name: c.name,
        phone: c.phone,
        email: c.email,
        address: c.address,
        kycStatus: c.kyc_status || 'pending',
        kycDocType: c.kyc_doc_type,
        kycDocMasked: maskDocNumber(c.kyc_doc_masked),
        kycRejectionReason: c.kyc_rejection_reason,
        isFlagged: Boolean(c.is_flagged),
        isBlocked: Boolean(c.is_blocked),
        notes: c.notes,
        createdAt: c.created_at,
      },
      bookings: bookingsRes.rows,
      payments: paymentsRes.rows,
    })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load customer details' })
  }
})

/**
 * Approve or Reject Customer KYC
 */
customersAdminRouter.patch('/:id/kyc', async (req: AuthenticatedRequest, res) => {
  try {
    const { kycStatus, rejectionReason, kycDocType, kycDocNumber } = req.body
    if (!['pending', 'verified', 'rejected'].includes(kycStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid KYC status' })
    }

    const existing = await db.execute({ sql: 'SELECT * FROM customers WHERE id = ?', args: [req.params.id] })
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Customer not found' })
    const cur = existing.rows[0] as any

    const now = new Date().toISOString()
    const masked = kycDocNumber ? maskDocNumber(kycDocNumber) : cur.kyc_doc_masked

    await db.execute({
      sql: `UPDATE customers
            SET kyc_status = ?, kyc_rejection_reason = ?, kyc_doc_type = COALESCE(?, kyc_doc_type),
                kyc_doc_masked = ?, updated_at = ?
            WHERE id = ?`,
      args: [kycStatus, rejectionReason || null, kycDocType || null, masked, now, req.params.id],
    })

    // Sync verification status to customer's active/pending bookings
    await db.execute({
      sql: 'UPDATE bookings SET verification_status = ?, updated_at = ? WHERE mobile_number1 = ?',
      args: [kycStatus, now, cur.phone],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'CUSTOMER_KYC_UPDATED',
      entityType: 'customer',
      entityId: req.params.id,
      details: { kycStatus },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: `KYC marked as ${kycStatus}` })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update KYC' })
  }
})

/**
 * Flag / Block / Add Notes (Block requires Owner)
 */
customersAdminRouter.patch('/:id/status', async (req: AuthenticatedRequest, res) => {
  try {
    const { isFlagged, isBlocked, notes } = req.body
    if (isBlocked !== undefined && !req.admin!.isOwner) {
      return res.status(403).json({ success: false, message: 'Only Owner can block or unblock customers' })
    }

    const existing = await db.execute({ sql: 'SELECT * FROM customers WHERE id = ?', args: [req.params.id] })
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Customer not found' })
    const cur = existing.rows[0] as any

    await db.execute({
      sql: `UPDATE customers
            SET is_flagged = ?, is_blocked = ?, notes = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        isFlagged !== undefined ? (isFlagged ? 1 : 0) : cur.is_flagged,
        isBlocked !== undefined ? (isBlocked ? 1 : 0) : cur.is_blocked,
        notes !== undefined ? notes : cur.notes,
        new Date().toISOString(),
        req.params.id,
      ],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'CUSTOMER_STATUS_UPDATED',
      entityType: 'customer',
      entityId: req.params.id,
      details: { isFlagged, isBlocked },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Customer updated' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update customer' })
  }
})
