import { db } from '../db/client.js'

export interface AuditEntry {
  adminId?: number | null
  adminEmail?: string | null
  adminRole?: string | null
  action: string
  entityType?: string
  entityId?: string | number
  details?: Record<string, unknown> | string
  ipAddress?: string
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    const detailsStr =
      typeof entry.details === 'string'
        ? entry.details
        : entry.details
          ? JSON.stringify(entry.details)
          : null

    await db.execute({
      sql: `INSERT INTO audit_logs (admin_id, admin_email, admin_role, action, entity_type, entity_id, details, ip_address, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        entry.adminId ?? null,
        entry.adminEmail ?? null,
        entry.adminRole ?? null,
        entry.action,
        entry.entityType ?? null,
        entry.entityId !== undefined ? String(entry.entityId) : null,
        detailsStr,
        entry.ipAddress ?? null,
        new Date().toISOString(),
      ],
    })
  } catch (err) {
    console.error('[AUDIT LOG ERROR]', err)
  }
}
