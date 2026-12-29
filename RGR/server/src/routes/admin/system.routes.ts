import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { db } from '../../db/client.js'
import { AuthenticatedRequest, isOwnerRole, requireOwner } from '../../middleware/auth.js'
import { WhatsAppService } from '../../services/whatsapp.js'
import { ENV } from '../../config/env.js'
import { logAudit } from '../../services/audit.js'
import { runReturnAlertDispatcher } from '../../services/returnAlerts.js'

export const systemAdminRouter = Router()

/**
 * Notifications History & Diagnostics
 */
systemAdminRouter.get('/notifications', async (_req, res) => {
  try {
    const result = await db.execute('SELECT * FROM notifications ORDER BY id DESC LIMIT 100')
    const notifications = result.rows.map((r: any) => ({
      id: r.id,
      bookingId: r.booking_id,
      bookingReference: r.booking_reference,
      phone: r.phone,
      customerName: r.customer_name,
      type: r.type,
      status: r.status,
      messagePreview: r.message_preview,
      error: r.error,
      retries: r.retries,
      createdAt: r.created_at,
    }))

    const isConfigured = WhatsAppService.isConfigured()
    const twilioConfigured = WhatsAppService.isTwilioConfigured()
    return res.json({
      success: true,
      notifications,
      config: {
        isConfigured,
        twilioConfigured,
        provider: twilioConfigured ? 'twilio' : (ENV.WHATSAPP_TOKEN && ENV.WHATSAPP_PHONE_ID ? 'meta' : 'mock'),
        phoneNumberIdSet: Boolean(ENV.WHATSAPP_PHONE_ID),
        accessTokenSet: Boolean(ENV.WHATSAPP_TOKEN),
        mode: isConfigured ? 'live' : 'mock',
      },
    })
  } catch {
    return res.status(500).json({ success: false, message: 'Error retrieving notifications' })
  }
})

systemAdminRouter.post('/notifications/:id/retry', async (req, res) => {
  try {
    const result = await WhatsAppService.retry(Number(req.params.id))
    return res.json(result)
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message })
  }
})

systemAdminRouter.post('/notifications/test', async (req, res) => {
  try {
    const { phone, message, customerName, bookingId, bookingReference } = req.body
    if (!phone) return res.status(400).json({ success: false, message: 'Phone number required' })
    const result = await WhatsAppService.sendTextMessage(
      phone,
      message || 'Reminder from RGR Camera Rental',
      {
        type: 'custom',
        customerName: customerName || undefined,
        bookingId: bookingId ? Number(bookingId) : undefined,
        bookingReference: bookingReference || undefined,
      }
    )
    return res.json(result)
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message })
  }
})

/**
 * Store Settings (Read by all admins, Write by Owner only)
 */
systemAdminRouter.get('/settings', async (_req, res) => {
  try {
    const result = await db.execute('SELECT key, value, updated_at FROM store_settings')
    const settings: Record<string, any> = {}
    for (const row of result.rows as any[]) {
      try {
        settings[row.key] = JSON.parse(row.value)
      } catch {
        settings[row.key] = row.value
      }
    }
    return res.json({ success: true, settings })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load settings' })
  }
})

systemAdminRouter.put('/settings', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { shop, rental, system, whatsapp_alerts } = req.body
    const now = new Date().toISOString()

    for (const [key, val] of Object.entries({ shop, rental, system, whatsapp_alerts })) {
      if (val && typeof val === 'object') {
        await db.execute({
          sql: `INSERT INTO store_settings (key, value, updated_at, updated_by)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
          args: [key, JSON.stringify(val), now, req.admin!.id],
        })
      }
    }

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'SETTINGS_UPDATED',
      entityType: 'settings',
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Settings saved' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to save settings' })
  }
})

/**
 * Manually trigger Return Check WhatsApp Alert Dispatcher (Owner only)
 */
systemAdminRouter.post('/return-alerts/run', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { forceSlot } = req.body || {}
    const result = await runReturnAlertDispatcher({ forceSlot: forceSlot || 'all' })
    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'RETURN_ALERTS_DISPATCHED',
      entityType: 'notifications',
      details: result,
      ipAddress: req.ip,
    })
    return res.json({ success: true, result })
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message })
  }
})

/**
 * Staff & Owner Account Management (Owner only)
 */
systemAdminRouter.get('/staff', requireOwner, async (_req, res) => {
  try {
    const result = await db.execute('SELECT id, email, name, role, is_active, last_login_at, created_at FROM admins ORDER BY id ASC')
    return res.json({
      success: true,
      staff: result.rows.map((r: any) => ({
        id: Number(r.id),
        email: r.email,
        name: r.name,
        role: r.role,
        isOwner: isOwnerRole(r.role),
        isActive: r.is_active !== 0,
        lastLoginAt: r.last_login_at,
        createdAt: r.created_at,
      })),
    })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load staff accounts' })
  }
})

systemAdminRouter.post('/staff', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, email, password, role = 'staff' } = req.body
    if (!name || !email || !password || String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid email, and password (min 8 chars) are required.',
      })
    }
    if (!['owner', 'staff'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role must be owner or staff' })
    }

    const normalizedEmail = String(email).toLowerCase().trim()
    const dup = await db.execute({ sql: 'SELECT id FROM admins WHERE email = ?', args: [normalizedEmail] })
    if (dup.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' })
    }

    const hash = await bcrypt.hash(String(password), 10)
    const now = new Date().toISOString()
    const result = await db.execute({
      sql: `INSERT INTO admins (email, password_hash, name, role, is_active, token_version, created_at, updated_at)
            VALUES (?, ?, ?, ?, 1, 0, ?, ?)`,
      args: [normalizedEmail, hash, name.trim(), role, now, now],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'STAFF_CREATED',
      entityType: 'admin',
      entityId: Number(result.lastInsertRowid),
      details: { email: normalizedEmail, role },
      ipAddress: req.ip,
    })

    return res.status(201).json({ success: true, id: Number(result.lastInsertRowid) })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to create staff account' })
  }
})

systemAdminRouter.patch('/staff/:id', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { role, isActive, name } = req.body
    const targetId = Number(req.params.id)

    const existing = await db.execute({ sql: 'SELECT * FROM admins WHERE id = ?', args: [targetId] })
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Account not found' })
    const cur = existing.rows[0] as any

    const willDemoteOrDeactivate =
      isOwnerRole(cur.role) &&
      ((role && !isOwnerRole(role)) || isActive === false)

    if (willDemoteOrDeactivate) {
      const ownersRes = await db.execute(
        "SELECT COUNT(*) as cnt FROM admins WHERE LOWER(role) IN ('owner', 'superadmin', 'admin') AND (is_active = 1 OR is_active IS NULL)"
      )
      if (Number(ownersRes.rows[0]?.cnt ?? 0) <= 1) {
        return res.status(409).json({
          success: false,
          message: 'Cannot demote or deactivate the final active Owner account.',
        })
      }
    }

    await db.execute({
      sql: `UPDATE admins
            SET name = ?, role = ?, is_active = ?,
                token_version = CASE WHEN ? = 0 THEN COALESCE(token_version, 0) + 1 ELSE token_version END,
                updated_at = ?
            WHERE id = ?`,
      args: [
        name || cur.name,
        role || cur.role,
        isActive !== undefined ? (isActive ? 1 : 0) : cur.is_active,
        isActive === false ? 0 : 1,
        new Date().toISOString(),
        targetId,
      ],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'STAFF_UPDATED',
      entityType: 'admin',
      entityId: targetId,
      details: { role, isActive },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Account updated' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update account' })
  }
})

/**
 * Administrative Audit Logs (Owner only)
 */
systemAdminRouter.get('/audit-logs', requireOwner, async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 100))
    const result = await db.execute({
      sql: 'SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?',
      args: [limit],
    })
    return res.json({ success: true, logs: result.rows })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load audit logs' })
  }
})
