import { Router } from 'express'
import { db } from '../../db/client.js'
import { AuthenticatedRequest, requireOwner } from '../../middleware/auth.js'
import { logAudit } from '../../services/audit.js'

export const inventoryAdminRouter = Router()

function mapEquipment(r: any) {
  let specs: string[] = []
  try {
    specs = r.specs ? JSON.parse(r.specs) : []
  } catch {
    specs = []
  }
  return {
    id: Number(r.id),
    name: r.name,
    type: r.type,
    category: r.category || r.type,
    brand: r.brand || '',
    model: r.model,
    dailyRate: Number(r.daily_rate ?? 0),
    securityDeposit: Number(r.security_deposit ?? 0),
    discountPercent: Number(r.discount_percent ?? 0),
    totalCount: Number(r.total_count ?? 1),
    availableCount: Number(r.available_count ?? 0),
    status: r.status || 'available',
    isFeatured: Boolean(r.is_featured),
    isVisible: r.is_visible !== 0,
    isArchived: Boolean(r.is_archived),
    imageUrl: r.image_url || '',
    specs,
    description: r.description || '',
  }
}

/**
 * List Inventory (Supports includeArchived=true)
 */
inventoryAdminRouter.get('/', async (req, res) => {
  try {
    const includeArchived = req.query.includeArchived === 'true'
    const sql = includeArchived
      ? 'SELECT * FROM equipment ORDER BY is_archived ASC, type, id'
      : 'SELECT * FROM equipment WHERE is_archived = 0 OR is_archived IS NULL ORDER BY type, id'

    const [equipRes, unitsRes] = await Promise.all([
      db.execute(sql),
      db.execute('SELECT equipment_id, status, COUNT(*) as cnt FROM equipment_units GROUP BY equipment_id, status'),
    ])

    const unitStatsMap = new Map<number, Record<string, number>>()
    for (const u of unitsRes.rows as any[]) {
      const eqId = Number(u.equipment_id)
      if (!unitStatsMap.has(eqId)) unitStatsMap.set(eqId, {})
      unitStatsMap.get(eqId)![String(u.status)] = Number(u.cnt)
    }

    const items = equipRes.rows.map((r: any) => ({
      ...mapEquipment(r),
      unitStats: unitStatsMap.get(Number(r.id)) || {},
    }))

    return res.json({ success: true, items })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to fetch inventory' })
  }
})

/**
 * Add Equipment (Owner only)
 */
inventoryAdminRouter.post('/', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const {
      name,
      type,
      category,
      brand,
      model,
      dailyRate = 0,
      securityDeposit = 0,
      discountPercent = 0,
      totalCount = 1,
      availableCount,
      status = 'available',
      isFeatured = false,
      isVisible = true,
      imageUrl = '',
      specs = [],
      description = '',
    } = req.body

    if (!name || !type || !model) {
      return res.status(400).json({ success: false, message: 'Name, type, and model are required' })
    }

    const total = Math.max(0, Math.round(Number(totalCount)))
    const avail = Math.min(total, Math.max(0, Math.round(Number(availableCount ?? total))))
    const now = new Date().toISOString()

    const result = await db.execute({
      sql: `INSERT INTO equipment (
              name, type, category, brand, model, daily_rate, security_deposit, discount_percent,
              total_count, available_count, status, is_featured, is_visible, is_archived,
              image_url, specs, description, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
      args: [
        name,
        type,
        category || type,
        brand || null,
        model,
        Math.max(0, Math.round(Number(dailyRate))),
        Math.max(0, Math.round(Number(securityDeposit))),
        Math.min(100, Math.max(0, Math.round(Number(discountPercent)))),
        total,
        avail,
        status,
        isFeatured ? 1 : 0,
        isVisible ? 1 : 0,
        imageUrl || null,
        JSON.stringify(Array.isArray(specs) ? specs : []),
        description || null,
        now,
        now,
      ],
    })

    const newId = Number(result.lastInsertRowid)
    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'EQUIPMENT_CREATED',
      entityType: 'equipment',
      entityId: newId,
      details: { name, dailyRate, total },
      ipAddress: req.ip,
    })

    return res.status(201).json({ success: true, id: newId })
  } catch (err) {
    console.error('Add equipment error:', err)
    return res.status(500).json({ success: false, message: 'Failed to add item' })
  }
})

/**
 * Update Equipment (Owner only for pricing/catalog; Staff can only update unit condition/notes)
 */
inventoryAdminRouter.put('/:id', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const existing = await db.execute({ sql: 'SELECT * FROM equipment WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Equipment not found' })
    }
    const cur = existing.rows[0] as any

    const {
      name = cur.name,
      type = cur.type,
      category = cur.category,
      brand = cur.brand,
      model = cur.model,
      dailyRate = cur.daily_rate,
      securityDeposit = cur.security_deposit,
      discountPercent = cur.discount_percent,
      totalCount = cur.total_count,
      availableCount = cur.available_count,
      status = cur.status,
      isFeatured = cur.is_featured,
      isVisible = cur.is_visible,
      isArchived = cur.is_archived,
      imageUrl = cur.image_url,
      specs,
      description = cur.description,
    } = req.body

    const total = Math.max(0, Math.round(Number(totalCount)))
    const avail = Math.min(total, Math.max(0, Math.round(Number(availableCount))))

    await db.execute({
      sql: `UPDATE equipment
            SET name = ?, type = ?, category = ?, brand = ?, model = ?,
                daily_rate = ?, security_deposit = ?, discount_percent = ?,
                total_count = ?, available_count = ?, status = ?,
                is_featured = ?, is_visible = ?, is_archived = ?,
                image_url = ?, specs = ?, description = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        name,
        type,
        category || type,
        brand || null,
        model,
        Math.max(0, Math.round(Number(dailyRate))),
        Math.max(0, Math.round(Number(securityDeposit))),
        Math.min(100, Math.max(0, Math.round(Number(discountPercent)))),
        total,
        avail,
        status,
        isFeatured ? 1 : 0,
        isVisible ? 1 : 0,
        isArchived ? 1 : 0,
        imageUrl || null,
        specs !== undefined ? JSON.stringify(Array.isArray(specs) ? specs : []) : cur.specs,
        description || null,
        new Date().toISOString(),
        id,
      ],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'EQUIPMENT_UPDATED',
      entityType: 'equipment',
      entityId: id,
      details: { name, dailyRate, total, avail, status },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Equipment updated' })
  } catch (err) {
    console.error('Update equipment error:', err)
    return res.status(500).json({ success: false, message: 'Failed to update equipment' })
  }
})

/**
 * Delete or Archive Equipment (Blocks permanent delete if active/historical bookings exist)
 */
inventoryAdminRouter.delete('/:id', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params
    const existing = await db.execute({ sql: 'SELECT * FROM equipment WHERE id = ?', args: [id] })
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Equipment not found' })
    }
    const eq = existing.rows[0] as any

    const depRes = await db.execute({
      sql: "SELECT COUNT(*) as cnt FROM bookings WHERE LOWER(camera_model) = LOWER(?) OR camera_id = ? OR LOWER(REPLACE(camera_id, '-', ' ')) = LOWER(?)",
      args: [String(eq.name), String(id), String(eq.name)],
    })
    if (Number(depRes.rows[0]?.cnt ?? 0) > 0) {
      // Soft-archive instead of destructive delete to preserve historical booking references
      await db.execute({
        sql: 'UPDATE equipment SET is_archived = 1, is_visible = 0, updated_at = ? WHERE id = ?',
        args: [new Date().toISOString(), id],
      })
      await logAudit({
        adminId: req.admin!.id,
        adminEmail: req.admin!.email,
        adminRole: req.admin!.role,
        action: 'EQUIPMENT_ARCHIVED',
        entityType: 'equipment',
        entityId: id,
        details: { reason: 'has_booking_history' },
        ipAddress: req.ip,
      })
      return res.json({
        success: true,
        archived: true,
        message: 'Equipment has booking history and was archived instead of permanently deleted.',
      })
    }

    await db.execute({ sql: 'DELETE FROM equipment_units WHERE equipment_id = ?', args: [id] })
    await db.execute({ sql: 'DELETE FROM equipment WHERE id = ?', args: [id] })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'EQUIPMENT_DELETED',
      entityType: 'equipment',
      entityId: id,
      ipAddress: req.ip,
    })

    return res.json({ success: true, archived: false, message: 'Equipment removed' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete equipment' })
  }
})

/**
 * Unit-Level Tracking
 */
inventoryAdminRouter.get('/:id/units', async (req, res) => {
  try {
    const result = await db.execute({
      sql: 'SELECT * FROM equipment_units WHERE equipment_id = ? ORDER BY id ASC',
      args: [req.params.id],
    })
    return res.json({ success: true, units: result.rows })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to fetch units' })
  }
})

inventoryAdminRouter.post('/:id/units', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { assetCode, serialNumber, condition = 'excellent', status = 'available', purchaseDate, purchaseCost, notes } = req.body
    if (!assetCode) return res.status(400).json({ success: false, message: 'Asset code is required' })

    const now = new Date().toISOString()
    const result = await db.execute({
      sql: `INSERT INTO equipment_units (equipment_id, asset_code, serial_number, condition, status, purchase_date, purchase_cost, notes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        req.params.id,
        assetCode.trim(),
        serialNumber || null,
        condition,
        status,
        purchaseDate || null,
        purchaseCost ? Math.round(Number(purchaseCost)) : null,
        notes || null,
        now,
        now,
      ],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'UNIT_CREATED',
      entityType: 'equipment_unit',
      entityId: Number(result.lastInsertRowid),
      details: { equipmentId: req.params.id, assetCode },
      ipAddress: req.ip,
    })

    return res.status(201).json({ success: true, id: Number(result.lastInsertRowid) })
  } catch (err: any) {
    const msg = String(err?.message || '').includes('UNIQUE') ? 'Asset code already exists' : 'Failed to create unit'
    return res.status(400).json({ success: false, message: msg })
  }
})

inventoryAdminRouter.put('/units/:unitId', async (req: AuthenticatedRequest, res) => {
  try {
    const { condition, status, notes, lastInspectionDate } = req.body
    const existing = await db.execute({ sql: 'SELECT * FROM equipment_units WHERE id = ?', args: [req.params.unitId] })
    if (existing.rows.length === 0) return res.status(404).json({ success: false, message: 'Unit not found' })
    const cur = existing.rows[0] as any

    const now = new Date().toISOString()
    await db.execute({
      sql: `UPDATE equipment_units
            SET condition = ?, status = ?, notes = ?, last_inspection_date = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        condition || cur.condition,
        status || cur.status,
        notes !== undefined ? notes : cur.notes,
        lastInspectionDate || cur.last_inspection_date,
        now,
        req.params.unitId,
      ],
    })

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'UNIT_UPDATED',
      entityType: 'equipment_unit',
      entityId: req.params.unitId,
      details: { condition, status },
      ipAddress: req.ip,
    })

    return res.json({ success: true, message: 'Unit updated' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to update unit' })
  }
})

/**
 * Bundles Management
 */
inventoryAdminRouter.get('/bundles/list', async (_req, res) => {
  try {
    const [bundlesRes, itemsRes] = await Promise.all([
      db.execute('SELECT * FROM bundles ORDER BY id DESC'),
      db.execute(`
        SELECT bi.*, e.name as equipment_name, e.available_count, e.total_count
        FROM bundle_items bi
        JOIN equipment e ON e.id = bi.equipment_id
      `),
    ])

    const itemsByBundle = new Map<number, any[]>()
    for (const row of itemsRes.rows as any[]) {
      const bId = Number(row.bundle_id)
      if (!itemsByBundle.has(bId)) itemsByBundle.set(bId, [])
      itemsByBundle.get(bId)!.push(row)
    }

    const bundles = bundlesRes.rows.map((b: any) => {
      const components = itemsByBundle.get(Number(b.id)) || []
      const availableSets =
        components.length > 0
          ? Math.min(...components.map(c => Math.floor(Number(c.available_count || 0) / Math.max(1, Number(c.quantity || 1)))))
          : 0
      return {
        id: Number(b.id),
        name: b.name,
        description: b.description,
        dailyRate: Number(b.daily_rate),
        securityDeposit: Number(b.security_deposit),
        isActive: Boolean(b.is_active),
        availableSets,
        items: components,
      }
    })

    return res.json({ success: true, bundles })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load bundles' })
  }
})

inventoryAdminRouter.post('/bundles', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, description, dailyRate, securityDeposit = 0, items = [] } = req.body
    if (!name || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Bundle name and at least one equipment item are required' })
    }

    const now = new Date().toISOString()
    const bRes = await db.execute({
      sql: `INSERT INTO bundles (name, description, daily_rate, security_deposit, is_active, created_at, updated_at)
            VALUES (?, ?, ?, ?, 1, ?, ?)`,
      args: [name, description || null, Math.round(Number(dailyRate || 0)), Math.round(Number(securityDeposit)), now, now],
    })
    const bundleId = Number(bRes.lastInsertRowid)

    for (const item of items) {
      await db.execute({
        sql: 'INSERT INTO bundle_items (bundle_id, equipment_id, quantity) VALUES (?, ?, ?)',
        args: [bundleId, Number(item.equipmentId), Math.max(1, Number(item.quantity || 1))],
      })
    }

    await logAudit({
      adminId: req.admin!.id,
      adminEmail: req.admin!.email,
      adminRole: req.admin!.role,
      action: 'BUNDLE_CREATED',
      entityType: 'bundle',
      entityId: bundleId,
      details: { name, dailyRate },
      ipAddress: req.ip,
    })

    return res.status(201).json({ success: true, id: bundleId })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to create bundle' })
  }
})

inventoryAdminRouter.delete('/bundles/:bundleId', requireOwner, async (req: AuthenticatedRequest, res) => {
  try {
    await db.execute({ sql: 'DELETE FROM bundle_items WHERE bundle_id = ?', args: [req.params.bundleId] })
    await db.execute({ sql: 'DELETE FROM bundles WHERE id = ?', args: [req.params.bundleId] })
    return res.json({ success: true, message: 'Bundle removed' })
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete bundle' })
  }
})
