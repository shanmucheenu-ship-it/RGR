import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { db } from '../db/client.js'
import { ENV } from '../config/env.js'
import { requireAdmin, isOwnerRole, AuthenticatedRequest } from '../middleware/auth.js'
import { logAudit } from '../services/audit.js'

export const authRouter = Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again in 15 minutes.' },
})

function buildClearCookieOptions() {
  const isProd = ENV.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
  }
}

/**
 * Admin Login
 */
authRouter.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' })
    }

    const normalizedEmail = String(email).toLowerCase().trim()
    const result = await db.execute({
      sql: 'SELECT * FROM admins WHERE email = ?',
      args: [normalizedEmail],
    })

    if (result.rows.length === 0) {
      await logAudit({
        adminEmail: normalizedEmail,
        action: 'LOGIN_FAILED',
        entityType: 'auth',
        details: { reason: 'unknown_email' },
        ipAddress: req.ip,
      })
      return res.status(401).json({ success: false, message: 'Invalid email or password' })
    }

    const admin = result.rows[0] as any
    if (admin.is_active === 0) {
      return res.status(403).json({ success: false, message: 'This account has been deactivated.' })
    }

    const isMatch = await bcrypt.compare(String(password), admin.password_hash)

    if (!isMatch) {
      await logAudit({
        adminId: Number(admin.id),
        adminEmail: admin.email,
        adminRole: admin.role,
        action: 'LOGIN_FAILED',
        entityType: 'auth',
        details: { reason: 'invalid_password' },
        ipAddress: req.ip,
      })
      return res.status(401).json({ success: false, message: 'Invalid email or password' })
    }

    const tokenVersion = Number(admin.token_version ?? 0)
    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role, tv: tokenVersion },
      ENV.JWT_SECRET,
      { expiresIn: '7d' }
    )

    await db.execute({
      sql: 'UPDATE admins SET last_login_at = ? WHERE id = ?',
      args: [new Date().toISOString(), admin.id],
    })

    await logAudit({
      adminId: Number(admin.id),
      adminEmail: admin.email,
      adminRole: admin.role,
      action: 'LOGIN_SUCCESS',
      entityType: 'auth',
      ipAddress: req.ip,
    })

    res.cookie('rgr_admin_token', token, { ...buildClearCookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 })

    return res.json({
      success: true,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        isOwner: isOwnerRole(admin.role),
      },
      token,
    })
  } catch (err: any) {
    console.error('Login error:', err)
    return res.status(500).json({ success: false, message: 'Internal server error' })
  }
})

/**
 * Admin Logout
 */
authRouter.post('/logout', (_req, res) => {
  res.clearCookie('rgr_admin_token', buildClearCookieOptions())
  return res.json({ success: true, message: 'Logged out successfully' })
})

/**
 * Get Current Admin Profile
 */
authRouter.get('/me', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await db.execute({
      sql: 'SELECT id, email, name, role, last_login_at, created_at FROM admins WHERE id = ?',
      args: [req.admin!.id],
    })

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Admin not found' })
    }

    const row = result.rows[0] as any
    return res.json({
      success: true,
      admin: {
        ...row,
        isOwner: isOwnerRole(row.role),
      },
    })
  } catch (err) {
    console.error('Error fetching admin me:', err)
    return res.status(500).json({ success: false, message: 'Internal server error' })
  }
})

/**
 * Change Own Password (invalidates old sessions)
 */
authRouter.post('/change-password', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password (min 8 characters) are required.',
      })
    }

    const result = await db.execute({
      sql: 'SELECT * FROM admins WHERE id = ?',
      args: [req.admin!.id],
    })
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Account not found' })
    }

    const admin = result.rows[0] as any
    const isMatch = await bcrypt.compare(String(currentPassword), admin.password_hash)
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' })
    }

    const newHash = await bcrypt.hash(String(newPassword), 10)
    const nextTv = Number(admin.token_version ?? 0) + 1
    const now = new Date().toISOString()

    await db.execute({
      sql: 'UPDATE admins SET password_hash = ?, token_version = ?, updated_at = ? WHERE id = ?',
      args: [newHash, nextTv, now, admin.id],
    })

    const newToken = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role, tv: nextTv },
      ENV.JWT_SECRET,
      { expiresIn: '7d' }
    )
    res.cookie('rgr_admin_token', newToken, { ...buildClearCookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'PASSWORD_CHANGED',
      entityType: 'auth',
      entityId: req.admin!.id,
      ipAddress: req.ip,
    })

    return res.json({
      success: true,
      message: 'Password updated and previous sessions revoked.',
      token: newToken,
    })
  } catch (err) {
    console.error('Change password error:', err)
    return res.status(500).json({ success: false, message: 'Failed to update password' })
  }
})

/**
 * Revoke All Active Sessions for Current Admin
 */
authRouter.post('/revoke-sessions', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    await db.execute({
      sql: 'UPDATE admins SET token_version = COALESCE(token_version, 0) + 1, updated_at = ? WHERE id = ?',
      args: [new Date().toISOString(), req.admin!.id],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'SESSIONS_REVOKED',
      entityType: 'auth',
      entityId: req.admin!.id,
      ipAddress: req.ip,
    })

    res.clearCookie('rgr_admin_token', buildClearCookieOptions())
    return res.json({ success: true, message: 'All active sessions revoked. Please log in again.' })
  } catch (err) {
    console.error('Revoke sessions error:', err)
    return res.status(500).json({ success: false, message: 'Failed to revoke sessions' })
  }
})
