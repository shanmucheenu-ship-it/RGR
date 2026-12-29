import { ENV } from '../config/env.js'
import { db } from '../db/client.js'

export interface WhatsAppNotificationResult {
  success: boolean
  status: 'sent' | 'mock_sent' | 'failed' | 'skipped'
  notificationId?: number
  wamid?: string
  retries?: number
  message: string
  error?: string
}

export function normalizeWhatsAppPhone(phone: string): string {
  let clean = String(phone || '').replace(/[^0-9]/g, '')
  if (clean.length === 10) clean = `91${clean}`
  return clean
}

export function formatTwilioWhatsAppAddress(phone: string): string {
  const trimmed = String(phone || '').trim()
  if (trimmed.toLowerCase().startsWith('whatsapp:')) {
    const num = trimmed.slice('whatsapp:'.length).trim()
    return `whatsapp:${num.startsWith('+') ? num : `+${normalizeWhatsAppPhone(num)}`}`
  }
  return `whatsapp:+${normalizeWhatsAppPhone(trimmed)}`
}

export class WhatsAppService {
  /**
   * Check if Twilio WhatsApp credentials are configured
   */
  static isTwilioConfigured(): boolean {
    return Boolean(ENV.TWILIO_ACCOUNT_SID && ENV.TWILIO_AUTH_TOKEN && ENV.TWILIO_WHATSAPP_FROM)
  }

  /**
   * Check if Meta Cloud API credentials are configured
   */
  static isMetaConfigured(): boolean {
    return Boolean(ENV.WHATSAPP_TOKEN && ENV.WHATSAPP_PHONE_ID)
  }

  /**
   * Check if WhatsApp credentials are fully configured (Twilio or Meta Cloud API)
   */
  static isConfigured(): boolean {
    return this.isTwilioConfigured() || this.isMetaConfigured()
  }

  /**
   * Send a Meta-approved Utility Template (with optional quick-reply button payloads),
   * deduplicated by slotKey and retried up to 3 times on temporary failures.
   */
  static async sendUtilityTemplate(options: {
    phone: string
    templateName: string
    languageCode?: string
    bodyParams: string[]
    buttons?: Array<{ index: number; payload: string; label?: string }>
    previewText: string
    metadata: {
      bookingId?: number
      bookingReference?: string
      customerName?: string
      type: string
      slotKey?: string
    }
    testForceFail?: boolean
  }): Promise<WhatsAppNotificationResult> {
    const cleanPhone = normalizeWhatsAppPhone(options.phone)
    const now = new Date().toISOString()

    // Enforce 1 message per order, recipient, and slot
    if (options.metadata.slotKey) {
      const existing = await db.execute({
        sql: `SELECT id, status FROM notifications WHERE slot_key = ? AND status IN ('sent', 'mock_sent', 'delivered')`,
        args: [options.metadata.slotKey],
      })
      if (existing.rows.length > 0) {
        return {
          success: true,
          status: 'skipped',
          message: `Duplicate suppressed for slot ${options.metadata.slotKey}`,
        }
      }
    }

    const components: any[] = [
      {
        type: 'body',
        parameters: options.bodyParams.map(val => ({ type: 'text', text: String(val) })),
      },
    ]
    if (options.buttons && options.buttons.length > 0) {
      for (const btn of options.buttons) {
        components.push({
          type: 'button',
          sub_type: 'quick_reply',
          index: String(btn.index),
          parameters: [{ type: 'payload', payload: btn.payload }],
        })
      }
    }

    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: cleanPhone,
      type: 'template',
      template: {
        name: options.templateName,
        language: { code: options.languageCode || ENV.WHATSAPP_TEMPLATE_LANGUAGE || 'en' },
        components,
      },
    }

    if (!this.isConfigured() && !options.testForceFail) {
      const mockWamid = `wamid.mock.${Date.now()}.${Math.floor(Math.random() * 10000)}`
      console.log('──────────────────────────────────────────────────')
      console.log(`[WHATSAPP MOCK UTILITY TEMPLATE] ${options.templateName}`)
      console.log(`To: +${cleanPhone} | Slot: ${options.metadata.slotKey || 'none'}`)
      console.log(`Preview:\n${options.previewText}`)
      if (options.buttons?.length) {
        console.log(`Buttons: ${options.buttons.map(b => `[${b.label || b.payload}]`).join(' ')}`)
      }
      console.log('──────────────────────────────────────────────────')

      const res = await db.execute({
        sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, response, wamid, slot_key, retries, created_at)
              VALUES (?, ?, ?, ?, ?, 'mock_sent', ?, ?, ?, ?, ?, 0, ?)`,
        args: [
          options.metadata.bookingId || null,
          options.metadata.bookingReference || null,
          cleanPhone,
          options.metadata.customerName || null,
          options.metadata.type,
          options.previewText.substring(0, 180),
          JSON.stringify(payload),
          JSON.stringify({ mock: true, wamid: mockWamid }),
          mockWamid,
          options.metadata.slotKey || null,
          now,
        ],
      })
      return {
        success: true,
        status: 'mock_sent',
        notificationId: Number(res.lastInsertRowid),
        wamid: mockWamid,
        retries: 0,
        message: 'Logged utility template in mock/test mode.',
      }
    }

    if (this.isTwilioConfigured() && !this.isMetaConfigured() && !options.testForceFail) {
      const twilioRes = await this.sendTextMessage(cleanPhone, options.previewText, options.metadata)
      if (twilioRes.notificationId && options.metadata.slotKey) {
        await db.execute({
          sql: `UPDATE notifications SET slot_key = ? WHERE id = ?`,
          args: [options.metadata.slotKey, twilioRes.notificationId],
        })
      }
      return twilioRes
    }

    // Live Meta Graph API (or forced failure test) with up to 3 retries on temporary failures
    let lastError = 'Unknown error'
    let attempts = 0
    const maxRetries = 3

    while (attempts <= maxRetries) {
      try {
        if (options.testForceFail) {
          throw new Error('Simulated temporary Meta API 503 failure')
        }
        const url = `https://graph.facebook.com/v20.0/${ENV.WHATSAPP_PHONE_ID}/messages`
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${ENV.WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })
        const data: any = await response.json()
        if (!response.ok) {
          const isTemporary = response.status === 429 || response.status >= 500
          const errMsg = data?.error?.message || `HTTP ${response.status}`
          if (isTemporary && attempts < maxRetries) {
            attempts++
            await new Promise(r => setTimeout(r, process.env.NODE_ENV === 'test' ? 10 : 500 * attempts))
            continue
          }
          throw new Error(errMsg)
        }

        const wamid = data?.messages?.[0]?.id || null
        const ins = await db.execute({
          sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, response, wamid, slot_key, retries, created_at)
                VALUES (?, ?, ?, ?, ?, 'sent', ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            options.metadata.bookingId || null,
            options.metadata.bookingReference || null,
            cleanPhone,
            options.metadata.customerName || null,
            options.metadata.type,
            options.previewText.substring(0, 180),
            JSON.stringify(payload),
            JSON.stringify(data),
            wamid,
            options.metadata.slotKey || null,
            attempts,
            now,
          ],
        })
        return {
          success: true,
          status: 'sent',
          notificationId: Number(ins.lastInsertRowid),
          wamid: wamid || undefined,
          retries: attempts,
          message: 'Utility template sent via Meta Cloud API.',
        }
      } catch (err: any) {
        lastError = err?.message || 'Send failed'
        if (attempts < maxRetries) {
          attempts++
          await new Promise(r => setTimeout(r, process.env.NODE_ENV === 'test' ? 10 : 500 * attempts))
          continue
        }
        break
      }
    }

    const failIns = await db.execute({
      sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, error, retries, created_at)
            VALUES (?, ?, ?, ?, ?, 'failed', ?, ?, ?, ?, ?)`,
      args: [
        options.metadata.bookingId || null,
        options.metadata.bookingReference || null,
        cleanPhone,
        options.metadata.customerName || null,
        options.metadata.type,
        options.previewText.substring(0, 180),
        JSON.stringify(payload),
        lastError,
        attempts,
        now,
      ],
    })
    return {
      success: false,
      status: 'failed',
      notificationId: Number(failIns.lastInsertRowid),
      retries: attempts,
      message: `Failed after ${attempts} retries: ${lastError}`,
      error: lastError,
    }
  }

  /**
   * Send interactive reply buttons inside 24h service window (e.g., 2-step Confirm Return prompt)
   */
  static async sendInteractiveButtons(options: {
    phone: string
    bodyText: string
    buttons: Array<{ id: string; title: string }>
    metadata: { bookingId?: number; bookingReference?: string; customerName?: string; type: string }
  }): Promise<WhatsAppNotificationResult> {
    const cleanPhone = normalizeWhatsAppPhone(options.phone)
    const now = new Date().toISOString()
    const payload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: cleanPhone,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: { text: options.bodyText },
        action: {
          buttons: options.buttons.map(b => ({ type: 'reply', reply: { id: b.id, title: b.title } })),
        },
      },
    }

    if (!this.isConfigured()) {
      console.log(`[WHATSAPP MOCK INTERACTIVE] To: +${cleanPhone} | ${options.bodyText} | Buttons: ${options.buttons.map(b => b.title).join(', ')}`)
      const res = await db.execute({
        sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, response, created_at)
              VALUES (?, ?, ?, ?, ?, 'mock_sent', ?, ?, ?, ?)`,
        args: [
          options.metadata.bookingId || null,
          options.metadata.bookingReference || null,
          cleanPhone,
          options.metadata.customerName || null,
          options.metadata.type,
          options.bodyText.substring(0, 180),
          JSON.stringify(payload),
          JSON.stringify({ mock: true }),
          now,
        ],
      })
      return { success: true, status: 'mock_sent', notificationId: Number(res.lastInsertRowid), message: 'Interactive prompt logged in mock mode.' }
    }

    if (this.isTwilioConfigured() && !this.isMetaConfigured()) {
      return this.sendTextMessage(cleanPhone, options.bodyText, options.metadata)
    }

    try {
      const url = `https://graph.facebook.com/v20.0/${ENV.WHATSAPP_PHONE_ID}/messages`
      const response = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ENV.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data: any = await response.json()
      if (!response.ok) throw new Error(data?.error?.message || response.statusText)
      const wamid = data?.messages?.[0]?.id || null
      const ins = await db.execute({
        sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, response, wamid, created_at)
              VALUES (?, ?, ?, ?, ?, 'sent', ?, ?, ?, ?, ?)`,
        args: [
          options.metadata.bookingId || null,
          options.metadata.bookingReference || null,
          cleanPhone,
          options.metadata.customerName || null,
          options.metadata.type,
          options.bodyText.substring(0, 180),
          JSON.stringify(payload),
          JSON.stringify(data),
          wamid,
          now,
        ],
      })
      return { success: true, status: 'sent', notificationId: Number(ins.lastInsertRowid), wamid: wamid || undefined, message: 'Interactive prompt sent.' }
    } catch (err: any) {
      return { success: false, status: 'failed', message: err.message, error: err.message }
    }
  }

  /**
   * Core dispatcher: sends via Twilio WhatsApp API (if configured), Meta Graph API, or mocks with logging
   */
  static async sendTextMessage(
    phone: string,
    messageBody: string,
    metadata?: { bookingId?: number; bookingReference?: string; customerName?: string; type: string }
  ): Promise<WhatsAppNotificationResult> {
    // Sanitize phone number to international format (e.g., 919876543210)
    const cleanPhone = normalizeWhatsAppPhone(phone)
    const now = new Date().toISOString()

    if (this.isTwilioConfigured()) {
      const fromAddress = formatTwilioWhatsAppAddress(ENV.TWILIO_WHATSAPP_FROM)
      const toAddress = formatTwilioWhatsAppAddress(cleanPhone)
      const requestPayload = { From: fromAddress, To: toAddress, Body: messageBody }

      try {
        const url = `https://api.twilio.com/2010-04-01/Accounts/${ENV.TWILIO_ACCOUNT_SID}/Messages.json`
        const authHeader = Buffer.from(`${ENV.TWILIO_ACCOUNT_SID}:${ENV.TWILIO_AUTH_TOKEN}`).toString('base64')
        const form = new URLSearchParams(requestPayload)

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        })

        const data: any = await response.json()
        if (!response.ok) {
          throw new Error(data?.message || `Twilio API error: ${response.status} ${response.statusText}`)
        }

        const sid = data?.sid || null
        const result = await db.execute({
          sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, response, wamid, created_at)
                VALUES (?, ?, ?, ?, ?, 'sent', ?, ?, ?, ?, ?)`,
          args: [
            metadata?.bookingId || null,
            metadata?.bookingReference || null,
            cleanPhone,
            metadata?.customerName || null,
            metadata?.type || 'general',
            messageBody.substring(0, 150) + '...',
            JSON.stringify(requestPayload),
            JSON.stringify(data),
            sid,
            now,
          ],
        })

        return {
          success: true,
          status: 'sent',
          notificationId: Number(result.lastInsertRowid),
          wamid: sid || undefined,
          message: 'WhatsApp notification delivered via Twilio Messaging API.',
        }
      } catch (err: any) {
        console.error('[TWILIO WHATSAPP API ERROR]', err.message)

        const result = await db.execute({
          sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, error, created_at)
                VALUES (?, ?, ?, ?, ?, 'failed', ?, ?, ?, ?)`,
          args: [
            metadata?.bookingId || null,
            metadata?.bookingReference || null,
            cleanPhone,
            metadata?.customerName || null,
            metadata?.type || 'general',
            messageBody.substring(0, 150) + '...',
            JSON.stringify(requestPayload),
            err.message,
            now,
          ],
        })

        return {
          success: false,
          status: 'failed',
          notificationId: Number(result.lastInsertRowid),
          message: `Failed to deliver Twilio WhatsApp message: ${err.message}`,
          error: err.message,
        }
      }
    }

    const configured = Boolean(ENV.WHATSAPP_TOKEN && ENV.WHATSAPP_PHONE_ID)

    if (!configured) {
      // Mock / Dev mode
      console.log('──────────────────────────────────────────────────')
      console.log('[WHATSAPP MOCK DISPATCH] Mode: Dev / Unconfigured')
      console.log(`To: +${cleanPhone}`)
      console.log(`Type: ${metadata?.type || 'general'}`)
      console.log(`Body:\n${messageBody}`)
      console.log('──────────────────────────────────────────────────')

      const result = await db.execute({
        sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, response, created_at)
              VALUES (?, ?, ?, ?, ?, 'mock_sent', ?, ?, ?, ?)`,
        args: [
          metadata?.bookingId || null,
          metadata?.bookingReference || null,
          cleanPhone,
          metadata?.customerName || null,
          metadata?.type || 'general',
          messageBody.substring(0, 150) + '...',
          JSON.stringify({ to: cleanPhone, body: messageBody }),
          JSON.stringify({ mock: true, timestamp: now }),
          now,
        ],
      })

      return {
        success: true,
        status: 'mock_sent',
        notificationId: Number(result.lastInsertRowid),
        message: 'WhatsApp message logged in mock mode (credentials unconfigured).',
      }
    }

    // Live Meta Cloud API mode
    try {
      const url = `https://graph.facebook.com/v20.0/${ENV.WHATSAPP_PHONE_ID}/messages`
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanPhone,
        type: 'text',
        text: { preview_url: false, body: messageBody },
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ENV.WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data?.error?.message || `WhatsApp API error: ${response.statusText}`)
      }

      const result = await db.execute({
        sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, response, created_at)
              VALUES (?, ?, ?, ?, ?, 'sent', ?, ?, ?, ?)`,
        args: [
          metadata?.bookingId || null,
          metadata?.bookingReference || null,
          cleanPhone,
          metadata?.customerName || null,
          metadata?.type || 'general',
          messageBody.substring(0, 150) + '...',
          JSON.stringify(payload),
          JSON.stringify(data),
          now,
        ],
      })

      return {
        success: true,
        status: 'sent',
        notificationId: Number(result.lastInsertRowid),
        message: 'WhatsApp notification delivered via Meta Cloud API.',
      }
    } catch (err: any) {
      console.error('[WHATSAPP API ERROR]', err.message)

      const result = await db.execute({
        sql: `INSERT INTO notifications (booking_id, booking_reference, phone, customer_name, type, status, message_preview, payload, error, created_at)
              VALUES (?, ?, ?, ?, ?, 'failed', ?, ?, ?, ?)`,
        args: [
          metadata?.bookingId || null,
          metadata?.bookingReference || null,
          cleanPhone,
          metadata?.customerName || null,
          metadata?.type || 'general',
          messageBody.substring(0, 150) + '...',
          JSON.stringify({ to: cleanPhone, body: messageBody }),
          err.message,
          now,
        ],
      })

      return {
        success: false,
        status: 'failed',
        notificationId: Number(result.lastInsertRowid),
        message: `Failed to deliver WhatsApp message: ${err.message}`,
        error: err.message,
      }
    }
  }

  /**
   * 1. Booking Received Confirmation
   */
  static async sendBookingReceived(booking: {
    id: number
    reference: string
    customer_name: string
    mobile_number1: string
    camera_model: string
    booking_date: string
    booking_time: string
  }) {
    const text = `📸 *RGR Camera Rental — Coimbatore*

Hello ${booking.customer_name},

Thank you for choosing RGR Camera Rental!
Your booking request has been successfully received.

🔖 *Reference ID:* ${booking.reference}
📷 *Camera:* ${booking.camera_model}
📅 *Pickup Date:* ${booking.booking_date} at ${booking.booking_time}

⏳ *Status:* Under Review
Our team will verify equipment availability and send your official Pickup Code shortly.

Track your status anytime: ${ENV.CLIENT_URL}/booking/${booking.reference}

📞 Need urgent assistance? Call us at +91 86104 42279`

    return this.sendTextMessage(booking.mobile_number1, text, {
      bookingId: booking.id,
      bookingReference: booking.reference,
      customerName: booking.customer_name,
      type: 'booking_received',
    })
  }

  /**
   * 2. Booking Approved & Official Pickup Code Issued
   */
  static async sendBookingConfirmed(booking: {
    id: number
    reference: string
    booking_code: string
    customer_name: string
    mobile_number1: string
    camera_model: string
    booking_date: string
    booking_time: string
    return_date: string
    return_time: string
  }) {
    const text = `🎉 *CONFIRMED: RGR Camera Rental*

Hello ${booking.customer_name},

Great news! Your camera rental booking has been APPROVED.

🔑 *OFFICIAL PICKUP CODE:* *${booking.booking_code}*
🔖 *Reference:* ${booking.reference}
📷 *Equipment:* ${booking.camera_model}
🗓️ *Pickup Date:* ${booking.booking_date} at ${booking.booking_time}
🔄 *Return Date:* ${booking.return_date} at ${booking.return_time}

⚠️ *Important Pickup Requirements:*
1. Original Government ID Proof (Aadhaar / Voter ID / Driving License) is mandatory at pickup.
2. Please bring family/relative contact verification details.
3. Show this WhatsApp confirmation and your *Pickup Code* (${booking.booking_code}) at our store.

📍 Store Location: Gandhipuram, Coimbatore.
📞 Contact: +91 86104 42279`

    return this.sendTextMessage(booking.mobile_number1, text, {
      bookingId: booking.id,
      bookingReference: booking.reference,
      customerName: booking.customer_name,
      type: 'booking_confirmed',
    })
  }

  /**
   * 3. Booking Rejected Notification
   */
  static async sendBookingRejected(booking: {
    id: number
    reference: string
    customer_name: string
    mobile_number1: string
    camera_model: string
  }, reason: string) {
    const text = `⚠️ *RGR Camera Rental — Booking Update*

Hello ${booking.customer_name},

Regarding your rental booking request #${booking.reference} for ${booking.camera_model}:
We regret to inform you that we could not confirm this booking.

📌 *Reason:*
${reason}

We apologize for any inconvenience. You can check alternative rental dates or available cameras here:
${ENV.CLIENT_URL}/cameras

📞 For questions or special arrangements, please contact us at +91 86104 42279`

    return this.sendTextMessage(booking.mobile_number1, text, {
      bookingId: booking.id,
      bookingReference: booking.reference,
      customerName: booking.customer_name,
      type: 'booking_rejected',
    })
  }

  /**
   * 4. Retry failed notification
   */
  static async retry(notificationId: number): Promise<WhatsAppNotificationResult> {
    const rows = await db.execute({
      sql: 'SELECT * FROM notifications WHERE id = ?',
      args: [notificationId],
    })

    if (rows.rows.length === 0) {
      throw new Error('Notification record not found')
    }

    const n = rows.rows[0] as any
    const payload = JSON.parse(n.payload || '{}')
    const body = payload.body || payload.text?.body || n.message_preview

    // Update retry counter
    await db.execute({
      sql: 'UPDATE notifications SET retries = retries + 1 WHERE id = ?',
      args: [notificationId],
    })

    return this.sendTextMessage(n.phone, body, {
      bookingId: n.booking_id,
      bookingReference: n.booking_reference,
      customerName: n.customer_name,
      type: n.type,
    })
  }
}
