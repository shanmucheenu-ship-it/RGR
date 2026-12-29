import { db } from '../db/client.js'
import { ENV } from '../config/env.js'
import { WhatsAppService, normalizeWhatsAppPhone } from './whatsapp.js'
import { resolveEquipmentForCameraId } from './availability.js'
import { logAudit } from './audit.js'

export interface ReturnAlertSettings {
  adminNumbers: string[]
  openingTime: string
  closingTime: string
  enableCustomerMorning: boolean
  enableAdminMorning: boolean
  enableClosingAlert: boolean
}

export function getISTParts(date = new Date()): { dateIST: string; minutesIST: number } {
  const dateIST = date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const timeStr = date.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  })
  const [hh, mm] = timeStr.split(':').map(Number)
  return { dateIST, minutesIST: (hh || 0) * 60 + (mm || 0) }
}

function parseMinutes(hhmm: string, fallback: number): number {
  const [h, m] = String(hhmm || '').split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback
  return h * 60 + m
}

export async function getReturnAlertSettings(): Promise<ReturnAlertSettings> {
  const res = await db.execute({
    sql: "SELECT key, value FROM store_settings WHERE key IN ('whatsapp_alerts', 'shop')",
    args: [],
  })
  let alerts: any = {}
  let shop: any = {}
  for (const row of res.rows as any[]) {
    try {
      if (row.key === 'whatsapp_alerts') alerts = JSON.parse(row.value)
      if (row.key === 'shop') shop = JSON.parse(row.value)
    } catch {
      // ignore
    }
  }

  const envNums = ENV.WHATSAPP_ADMIN_NUMBERS
    ? ENV.WHATSAPP_ADMIN_NUMBERS.split(',').map(s => normalizeWhatsAppPhone(s)).filter(Boolean)
    : []
  const dbNums = Array.isArray(alerts.adminNumbers)
    ? alerts.adminNumbers.map((s: string) => normalizeWhatsAppPhone(s)).filter(Boolean)
    : []

  const mergedAdmins = Array.from(new Set([...envNums, ...dbNums]))

  return {
    adminNumbers: mergedAdmins,
    openingTime: alerts.openingTime || shop.openingHours || '08:00',
    closingTime: alerts.closingTime || shop.closingHours || '21:00',
    enableCustomerMorning: alerts.enableCustomerMorning !== false,
    enableAdminMorning: alerts.enableAdminMorning !== false,
    enableClosingAlert: alerts.enableClosingAlert !== false,
  }
}

export async function isAllowListedAdminPhone(phone: string): Promise<boolean> {
  const clean = normalizeWhatsAppPhone(phone)
  if (!clean) return false
  const settings = await getReturnAlertSettings()
  return settings.adminNumbers.includes(clean)
}

async function isBookingStillUnreturned(bookingId: number): Promise<any | null> {
  const res = await db.execute({
    sql: `SELECT * FROM bookings WHERE id = ?`,
    args: [bookingId],
  })
  if (res.rows.length === 0) return null
  const b = res.rows[0] as any
  if (b.returned_at || !['confirmed', 'picked_up', 'active', 'overdue'].includes(b.status)) {
    return null
  }
  return b
}

async function canMessageCustomer(phone: string): Promise<boolean> {
  const clean = normalizeWhatsAppPhone(phone)
  const last10 = clean.length >= 10 ? clean.slice(-10) : clean
  const res = await db.execute({
    sql: `SELECT whatsapp_opt_in, whatsapp_opt_out FROM customers WHERE phone = ? OR phone = ? OR phone = ?`,
    args: [phone, clean, last10],
  })
  if (res.rows.length === 0) return false
  const c = res.rows[0] as any
  return Number(c.whatsapp_opt_in) === 1 && Number(c.whatsapp_opt_out) !== 1
}

export async function runReturnAlertDispatcher(options?: {
  forceSlot?: 'morning' | 'closing' | 'all'
  now?: Date
  testForceFail?: boolean
}) {
  const settings = await getReturnAlertSettings()
  const { dateIST, minutesIST } = getISTParts(options?.now)

  const openMin = parseMinutes(settings.openingTime, 8 * 60)
  const closeMin = parseMinutes(settings.closingTime, 21 * 60)
  const closingAlertMin = Math.max(0, closeMin - 60)

  const runMorning =
    options?.forceSlot === 'morning' ||
    options?.forceSlot === 'all' ||
    (!options?.forceSlot && minutesIST >= openMin && minutesIST < closingAlertMin)

  const runClosing =
    options?.forceSlot === 'closing' ||
    options?.forceSlot === 'all' ||
    (!options?.forceSlot && minutesIST >= closingAlertMin)

  const summary = {
    dateIST,
    runMorning,
    runClosing,
    sent: 0,
    skipped: 0,
    failed: 0,
  }

  if (!runMorning && !runClosing) {
    return summary
  }

  const candidates = await db.execute({
    sql: `SELECT id FROM bookings
          WHERE return_date <= ?
            AND returned_at IS NULL
            AND status IN ('confirmed', 'picked_up', 'active', 'overdue')
          ORDER BY return_date ASC, id ASC`,
    args: [dateIST],
  })

  for (const row of candidates.rows as any[]) {
    // Re-check order status just before sending
    const b = await isBookingStillUnreturned(Number(row.id))
    if (!b) continue

    const isDueToday = String(b.return_date) === dateIST
    const isOverdue = String(b.return_date) < dateIST
    const statusLabel = isOverdue ? 'OVERDUE' : 'Due Today'

    // 1. Customer Morning Reminder (morning of return date only, opted-in & not opted-out)
    if (runMorning && isDueToday && settings.enableCustomerMorning) {
      if (await canMessageCustomer(String(b.mobile_number1))) {
        const cleanCust = normalizeWhatsAppPhone(String(b.mobile_number1))
        const slotKey = `${b.id}:${cleanCust}:customer_morning:${dateIST}`
        const res = await WhatsAppService.sendUtilityTemplate({
          phone: cleanCust,
          templateName: ENV.WHATSAPP_TEMPLATE_CUSTOMER_REMINDER,
          bodyParams: [
            String(b.customer_name),
            String(b.reference),
            String(b.camera_model),
            String(b.return_date),
            String(b.return_time),
          ],
          previewText: `Return Reminder: Hi ${b.customer_name}, your ${b.camera_model} (Order ${b.reference}) is due today (${b.return_date} ${b.return_time}).`,
          metadata: {
            bookingId: Number(b.id),
            bookingReference: String(b.reference),
            customerName: String(b.customer_name),
            type: 'return_customer_morning',
            slotKey,
          },
          testForceFail: options?.testForceFail,
        })
        if (res.status === 'skipped') summary.skipped++
        else if (res.success) summary.sent++
        else summary.failed++
      }
    }

    // 2. Admin Morning Alert (at shop opening, 1 message per due-today or overdue order)
    if (runMorning && (isDueToday || isOverdue) && settings.enableAdminMorning) {
      for (const adminPhone of settings.adminNumbers) {
        const slotKey = `${b.id}:${adminPhone}:admin_morning:${dateIST}`
        const res = await WhatsAppService.sendUtilityTemplate({
          phone: adminPhone,
          templateName: ENV.WHATSAPP_TEMPLATE_ADMIN_ALERT,
          bodyParams: [
            statusLabel,
            String(b.reference),
            String(b.customer_name),
            String(b.mobile_number1),
            String(b.camera_model),
            `${b.return_date} ${b.return_time}`,
          ],
          buttons: [
            { index: 0, payload: `RETURN_RECEIVED:${b.id}`, label: 'Received' },
            { index: 1, payload: `RETURN_NOT_YET:${b.id}`, label: 'Not yet' },
          ],
          previewText: `[${statusLabel}] Order ${b.reference} | ${b.customer_name} (${b.mobile_number1}) | ${b.camera_model} | Return: ${b.return_date} ${b.return_time}`,
          metadata: {
            bookingId: Number(b.id),
            bookingReference: String(b.reference),
            customerName: String(b.customer_name),
            type: 'return_admin_morning',
            slotKey,
          },
          testForceFail: options?.testForceFail,
        })
        if (res.status === 'skipped') summary.skipped++
        else if (res.success) summary.sent++
        else summary.failed++
      }
    }

    // 3. Closing Alert (60m before closing, only for orders still not returned, to admin & customer)
    if (runClosing && (isDueToday || isOverdue) && settings.enableClosingAlert) {
      for (const adminPhone of settings.adminNumbers) {
        const slotKey = `${b.id}:${adminPhone}:admin_closing:${dateIST}`
        const res = await WhatsAppService.sendUtilityTemplate({
          phone: adminPhone,
          templateName: ENV.WHATSAPP_TEMPLATE_ADMIN_ALERT,
          bodyParams: [
            `Closing Check (${statusLabel})`,
            String(b.reference),
            String(b.customer_name),
            String(b.mobile_number1),
            String(b.camera_model),
            `${b.return_date} ${b.return_time}`,
          ],
          buttons: [
            { index: 0, payload: `RETURN_RECEIVED:${b.id}`, label: 'Received' },
            { index: 1, payload: `RETURN_NOT_YET:${b.id}`, label: 'Not yet' },
          ],
          previewText: `[Closing Check - ${statusLabel}] Order ${b.reference} | ${b.customer_name} (${b.mobile_number1}) | ${b.camera_model} | Return: ${b.return_date} ${b.return_time}`,
          metadata: {
            bookingId: Number(b.id),
            bookingReference: String(b.reference),
            customerName: String(b.customer_name),
            type: 'return_admin_closing',
            slotKey,
          },
          testForceFail: options?.testForceFail,
        })
        if (res.status === 'skipped') summary.skipped++
        else if (res.success) summary.sent++
        else summary.failed++
      }

      if (await canMessageCustomer(String(b.mobile_number1))) {
        const cleanCust = normalizeWhatsAppPhone(String(b.mobile_number1))
        const slotKey = `${b.id}:${cleanCust}:customer_closing:${dateIST}`
        const res = await WhatsAppService.sendUtilityTemplate({
          phone: cleanCust,
          templateName: ENV.WHATSAPP_TEMPLATE_CUSTOMER_REMINDER,
          bodyParams: [
            String(b.customer_name),
            String(b.reference),
            String(b.camera_model),
            String(b.return_date),
            String(b.return_time),
          ],
          previewText: `Closing Return Alert: Hi ${b.customer_name}, please return ${b.camera_model} (Order ${b.reference}) before closing (${b.return_date} ${b.return_time}).`,
          metadata: {
            bookingId: Number(b.id),
            bookingReference: String(b.reference),
            customerName: String(b.customer_name),
            type: 'return_customer_closing',
            slotKey,
          },
          testForceFail: options?.testForceFail,
        })
        if (res.status === 'skipped') summary.skipped++
        else if (res.success) summary.sent++
        else summary.failed++
      }
    }
  }

  return summary
}

export async function handleCustomerStopOptOut(fromPhone: string) {
  const clean = normalizeWhatsAppPhone(fromPhone)
  const last10 = clean.length >= 10 ? clean.slice(-10) : clean
  const now = new Date().toISOString()
  await db.execute({
    sql: `UPDATE customers SET whatsapp_opt_out = 1, whatsapp_opted_out_at = ?, updated_at = ?
          WHERE phone = ? OR phone = ? OR phone = ?`,
    args: [now, now, fromPhone, clean, last10],
  })
}

export async function handleAdminButtonAction(fromPhone: string, payload: string) {
  const cleanAdmin = normalizeWhatsAppPhone(fromPhone)
  const allowed = await isAllowListedAdminPhone(cleanAdmin)
  if (!allowed) {
    await logAudit({
      action: 'WHATSAPP_UNAUTHORIZED_REPLY_IGNORED',
      entityType: 'webhook',
      details: { fromPhone: cleanAdmin, payload },
    })
    return { ok: false, reason: 'unauthorized_number' }
  }

  const [action, rawId] = String(payload || '').split(':')
  const bookingId = Number(rawId)
  if (!bookingId) return { ok: false, reason: 'invalid_booking_id' }

  const now = new Date().toISOString()

  if (action === 'RETURN_NOT_YET') {
    await db.execute({
      sql: 'UPDATE return_alert_confirmations SET pending_admin_phone = NULL, pending_expires_at = NULL, updated_at = ? WHERE booking_id = ? AND confirmed_at IS NULL',
      args: [now, bookingId],
    })
    return { ok: true, action: 'kept_pending' }
  }

  if (action === 'RETURN_CANCEL') {
    await db.execute({
      sql: 'UPDATE return_alert_confirmations SET pending_admin_phone = NULL, pending_expires_at = NULL, updated_at = ? WHERE booking_id = ? AND confirmed_at IS NULL',
      args: [now, bookingId],
    })
    return { ok: true, action: 'popup_cancelled_alerts_continue' }
  }

  if (action === 'RETURN_RECEIVED') {
    const b = await isBookingStillUnreturned(bookingId)
    if (!b) return { ok: true, action: 'already_returned_ignored' }

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()
    await db.execute({
      sql: `INSERT INTO return_alert_confirmations (booking_id, pending_admin_phone, pending_expires_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(booking_id) DO UPDATE SET
              pending_admin_phone = CASE WHEN return_alert_confirmations.confirmed_at IS NULL THEN excluded.pending_admin_phone ELSE return_alert_confirmations.pending_admin_phone END,
              pending_expires_at = CASE WHEN return_alert_confirmations.confirmed_at IS NULL THEN excluded.pending_expires_at ELSE return_alert_confirmations.pending_expires_at END,
              updated_at = excluded.updated_at`,
      args: [bookingId, cleanAdmin, expiresAt, now, now],
    })

    await WhatsAppService.sendInteractiveButtons({
      phone: cleanAdmin,
      bodyText: `Confirm return of order ${b.reference} (${b.camera_model} - ${b.customer_name})?`,
      buttons: [
        { id: `RETURN_CONFIRM:${bookingId}`, title: 'Confirm' },
        { id: `RETURN_CANCEL:${bookingId}`, title: 'Cancel' },
      ],
      metadata: {
        bookingId,
        bookingReference: String(b.reference),
        customerName: String(b.customer_name),
        type: 'return_admin_confirm_prompt',
      },
    })
    return { ok: true, action: 'confirmation_prompt_sent' }
  }

  if (action === 'RETURN_CONFIRM') {
    const confRes = await db.execute({
      sql: 'SELECT * FROM return_alert_confirmations WHERE booking_id = ?',
      args: [bookingId],
    })
    if (confRes.rows.length === 0) return { ok: false, reason: 'no_pending_confirmation' }
    const conf = confRes.rows[0] as any

    // Prevent repeated taps or expired taps
    if (conf.confirmed_at) return { ok: true, action: 'already_confirmed_ignored' }
    if (conf.pending_admin_phone !== cleanAdmin) return { ok: false, reason: 'admin_mismatch' }
    if (!conf.pending_expires_at || new Date(conf.pending_expires_at).getTime() < Date.now()) {
      return { ok: false, reason: 'confirmation_expired' }
    }

    const b = await isBookingStillUnreturned(bookingId)
    if (!b) return { ok: true, action: 'already_returned_ignored' }

    const nextStatus = Number(b.security_deposit ?? 0) > 0 && b.deposit_status === 'held' ? 'refund_pending' : 'returned'

    await db.execute({
      sql: `UPDATE return_alert_confirmations
            SET confirmed_by_phone = ?, confirmed_at = ?, pending_admin_phone = NULL, pending_expires_at = NULL, updated_at = ?
            WHERE booking_id = ? AND confirmed_at IS NULL`,
      args: [cleanAdmin, now, now, bookingId],
    })

    await db.execute({
      sql: `UPDATE bookings SET status = ?, returned_at = ?, updated_at = ? WHERE id = ? AND returned_at IS NULL`,
      args: [nextStatus, now, now, bookingId],
    })

    if (b.assigned_unit_id) {
      await db.execute({
        sql: `UPDATE equipment_units SET status = 'available', last_inspection_date = ?, updated_at = ? WHERE id = ?`,
        args: [now.slice(0, 10), now, b.assigned_unit_id],
      })
    }
    const equip = await resolveEquipmentForCameraId(String(b.camera_id))
    if (equip) {
      const qty = Number(b.quantity ?? 1)
      await db.execute({
        sql: 'UPDATE equipment SET available_count = MIN(total_count, available_count + ?) WHERE id = ?',
        args: [qty, equip.id],
      })
    }

    await logAudit({
      adminEmail: `whatsapp:${cleanAdmin}`,
      adminRole: 'whatsapp_admin',
      action: 'WHATSAPP_RETURN_CONFIRMED',
      entityType: 'booking',
      entityId: bookingId,
      details: { reference: b.reference, confirmedBy: cleanAdmin, nextStatus },
    })

    return { ok: true, action: 'return_confirmed', nextStatus }
  }

  return { ok: false, reason: 'unknown_action' }
}
