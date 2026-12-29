import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { ENV } from '../config/env.js'
import { db } from '../db/client.js'

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: number
    email: string
    name: string
    role: string
    isOwner: boolean
  }
}

export function isOwnerRole(role?: string | null): boolean {
  const normalized = String(role || '').toLowerCase()
  return normalized === 'owner' || normalized === 'superadmin' || normalized === 'admin'
}

export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    let token = req.cookies?.rgr_admin_token

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1]
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please login.' })
    }

    const decoded = jwt.verify(token, ENV.JWT_SECRET) as any
    const result = await db.execute({
      sql: 'SELECT id, email, name, role, is_active, token_version FROM admins WHERE id = ?',
      args: [decoded.id],
    })

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Session invalid. Account not found.' })
    }

    const admin = result.rows[0] as any
    if (admin.is_active === 0) {
      return res.status(403).json({ success: false, message: 'Account has been deactivated.' })
    }

    const currentVersion = Number(admin.token_version ?? 0)
    const tokenVersion = Number(decoded.tv ?? 0)
    if (currentVersion !== tokenVersion) {
      return res.status(401).json({ success: false, message: 'Session revoked or expired. Please login again.' })
    }

    req.admin = {
      id: Number(admin.id),
      email: String(admin.email),
      name: String(admin.name),
      role: String(admin.role),
      isOwner: isOwnerRole(admin.role),
    }

    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session. Please login again.' })
  }
}

export function requireOwner(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.admin) {
    return res.status(401).json({ success: false, message: 'Authentication required.' })
  }
  if (!req.admin.isOwner) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Owner permissions are required for this action.',
    })
  }
  next()
}
