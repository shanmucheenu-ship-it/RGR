import { Router } from 'express'
import { db } from '../../db/client.js'
import { AuthenticatedRequest, requireOwner } from '../../middleware/auth.js'
import { logAudit } from '../../services/audit.js'

export const calendarAdminRouter = Router()

/**
 * Get Rental Calendar Events (Bookings + Blocked Dates + Equipment list)
 */
calendarAdminRouter.get('/', async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query as Record<string, string>

    let bookingSql = `
      SELECT id, reference, booking_code, customer_name, mobile_number1,
             camera_id, camera_model, booking_date, booking_time,
             return_date, return_time, status, quantity
      FROM bookings
      WHERE status NOT IN ('rejected', 'cancelled')
    `
    const bArgs: any[] = []
    if (startDate && endDate) {
      bookingSql += ' AND return_date >= ? AND booking_date <= ?'
      bArgs.push(startDate, endDate)
    }
    bookingSql += ' ORDER BY booking_date ASC'

    let equipSql = 'SELECT id, name, type, category, model, total_count, available_count, status FROM equipment WHERE is_archived = 0 OR is_archived IS NULL'
    const eArgs: any[] = []
    if (category && category !== 'all') {
      equipSql += ' AND (type = ? OR category = ?)'
      eArgs.push(category, category)
    }
    equipSql += ' ORDER BY type, id'

    const [bookingsRes, blocksRes, equipRes] = await Promise.all([
      db.execute({ sql: bookingSql, args: bArgs }),
      db.execute('SELECT * FROM blocked_dates ORDER BY start_date ASC'),
      db.execute({ sql: equipSql, args: eArgs }),
    ])

    return res.json({
      success: true,
      bookings: bookingsRes.rows,
      blockedDates: blocksRes.rows,
      equipment: equipRes.rows,
    })
  } catch (err) {
    console.error('Calendar fetch error:', err)
    return res.status(500).json({ success: false, message: 'Failed to load calendar data' })
  }
})

/**
 * Add Blocked Date / Holiday / Maintenance Window (Owner only)
 */
calendarAdminRouter.post('/blocks', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { equipmentId, startDate, endDate, reason, type = 'blocked' } = req.body
    if (!startDate || !endDate || !reason) {
      return res.status(400).json({ success: false, message: 'startDate, endDate, and reason are required' })
    }

    const now = new Date().toISOString()
    const result = await db.execute({
      sql: `INSERT INTO blocked_dates (equipment_id, start_date, end_date, reason, type, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [equipmentId || null, startDate, endDate, reason, type, req.admin!.id, now],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'CALENDAR_BLOCK_CREATED',
      entityType: 'blocked_dates',
      entityId: Number(result.lastInsertRowid),
      details: { equipmentId, startDate, endDate, reason, type },
      ipAddress: req.ip,
    })

    return res.status(201).json({ success: true, id: Number(result.lastInsertRowid) })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to create blocked date' })
  }
})

/**
 * Remove Blocked Date (Owner only)
 */
calendarAdminRouter.delete('/blocks/:id', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    await db.execute({ sql: 'DELETE FROM blocked_dates WHERE id = ?', args: [id] })
    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'CALENDAR_BLOCK_DELETED',
      entityType: 'blocked_dates',
      entityId: id,
      ipAddress: req.ip,
    })
    return res.json({ success: true, message: 'Blocked date removed' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to remove blocked date' })
  }
})
