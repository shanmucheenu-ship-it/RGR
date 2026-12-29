import { Router } from 'express'
import crypto from 'crypto'
import { ENV } from '../config/env.js'
import { db } from '../db/client.js'
import { handleAdminButtonAction, handleCustomerStopOptOut } from '../services/returnAlerts.js'

export const webhookRouter = Router()

function verifyMetaSignature(rawBody: Buffer | undefined, signatureHeader: string | undefined): boolean {
  if (!ENV.WHATSAPP_APP_SECRET) return true // Secret not configured in dev/mock mode
  if (!rawBody || !signatureHeader || !signatureHeader.startsWith('sha256=')) return false
  const expected = crypto
    .createHmac('sha256', ENV.WHATSAPP_APP_SECRET)
    .update(rawBody)
    .digest('hex')
  const provided = signatureHeader.slice('sha256='.length)
  if (expected.length !== provided.length) return false
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(provided, 'hex'))
}

/**
 * Meta Webhook Verification Challenge
 */
webhookRouter.get('/', (req, res) => {
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']

  if (mode === 'subscribe' && token === ENV.WHATSAPP_VERIFY_TOKEN) {
    console.log('[WHATSAPP WEBHOOK] Verified successfully with Meta.')
    return res.type('text/plain').status(200).send(String(challenge || ''))
  }

  return res.sendStatus(403)
})

/**
 * Meta Webhook Event Receiver (Signature-verified, idempotent, handles statuses, STOP, & Admin buttons)
 */
webhookRouter.post('/', async (req: any, res) => {
  if (!verifyMetaSignature(req.rawBody, req.headers['x-hub-signature-256'])) {
    return res.status(401).json({ success: false, message: 'Invalid webhook signature' })
  }

  const body = req.body
  if (body?.object) {
    const value = body.entry?.[0]?.changes?.[0]?.value

    // 1. Handle delivery status callbacks (sent / delivered / failed)
    const statusObj = value?.statuses?.[0]
    if (statusObj?.id && statusObj?.status) {
      const wamid = String(statusObj.id)
      const st = String(statusObj.status).toLowerCase()
      const errMsg = statusObj.errors?.[0]?.message || statusObj.errors?.[0]?.title || null
      if (['sent', 'delivered', 'failed'].includes(st)) {
        await db.execute({
          sql: `UPDATE notifications
                SET status = ?,
                    delivered_at = CASE WHEN ? = 'delivered' THEN ? ELSE delivered_at END,
                    error = COALESCE(?, error)
                WHERE wamid = ?`,
          args: [st, st, new Date().toISOString(), errMsg, wamid],
        })
      }
      return res.status(200).send('STATUS_UPDATED')
    }

    // 2. Handle incoming messages / button replies
    const message = value?.messages?.[0]
    if (message?.id) {
      const dup = await db.execute({
        sql: 'INSERT OR IGNORE INTO webhook_events (event_id, created_at) VALUES (?, ?)',
        args: [String(message.id), new Date().toISOString()],
      })
      if (Number(dup.rowsAffected) === 0) {
        return res.status(200).send('EVENT_ALREADY_PROCESSED')
      }

      const fromPhone = String(message.from || '')

      // Button reply (from template quick_reply or interactive button)
      const buttonPayload =
        message.interactive?.button_reply?.id ||
        message.button?.payload ||
        null

      if (buttonPayload) {
        await handleAdminButtonAction(fromPhone, String(buttonPayload))
        return res.status(200).send('EVENT_RECEIVED')
      }

      // Customer STOP opt-out
      const textBody = String(message.text?.body || '').trim().toUpperCase()
      if (textBody === 'STOP' || textBody === 'UNSUBSCRIBE') {
        await handleCustomerStopOptOut(fromPhone)
        console.log(`[WHATSAPP OPT-OUT] Customer ${fromPhone} sent STOP.`)
        return res.status(200).send('OPT_OUT_RECORDED')
      }

      console.log(`[WHATSAPP INCOMING] Message from ${fromPhone}: ${message.type || 'text'}`)
    }

    return res.status(200).send('EVENT_RECEIVED')
  }

  return res.sendStatus(404)
})
