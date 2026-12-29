import { db } from '../db/client.js'

export interface AvailabilityCheckInput {
  cameraId: string
  bookingDate: string
  bookingTime?: string
  returnDate: string
  returnTime?: string
  quantity?: number
  excludeBookingId?: number
  includePending?: boolean
}

export interface AvailabilityResult {
  available: boolean
  totalUnits: number
  blockedUnits: number
  reservedUnits: number
  remainingUnits: number
  reason?: string
}

function slugifyModel(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export interface DbExecutor {
  execute: typeof db.execute
}

export async function resolveEquipmentForCameraId(cameraId: string, executor: DbExecutor = db) {
  const all = await executor.execute(
    'SELECT * FROM equipment WHERE is_archived = 0 OR is_archived IS NULL'
  )
  const targetSlug = slugifyModel(cameraId)
  const match = all.rows.find((row: any) => {
    if (String(row.id) === String(cameraId)) return true
    if (row.slug && String(row.slug).toLowerCase() === cameraId.toLowerCase()) return true
    const nameSlug = slugifyModel(String(row.name || ''))
    const modelSlug = slugifyModel(String(row.model || ''))
    return nameSlug === targetSlug || modelSlug === targetSlug
  })
  return match as any | undefined
}

export async function checkEquipmentAvailability(
  input: AvailabilityCheckInput,
  executor: DbExecutor = db
): Promise<AvailabilityResult> {
  const requestedQty = Math.max(1, input.quantity ?? 1)
  const equip = await resolveEquipmentForCameraId(input.cameraId, executor)

  // If equipment is not in catalog (e.g. 'other'), allow if no store-wide block
  if (!equip) {
    const storeBlock = await executor.execute({
      sql: `SELECT id, reason FROM blocked_dates
            WHERE equipment_id IS NULL
              AND start_date <= ? AND end_date >= ?`,
      args: [input.returnDate, input.bookingDate],
    })
    if (storeBlock.rows.length > 0) {
      return {
        available: false,
        totalUnits: 0,
        blockedUnits: 0,
        reservedUnits: 0,
        remainingUnits: 0,
        reason: `Store closed/blocked: ${storeBlock.rows[0].reason}`,
      }
    }
    return {
      available: true,
      totalUnits: 1,
      blockedUnits: 0,
      reservedUnits: 0,
      remainingUnits: 1,
    }
  }

  if (equip.status === 'maintenance' || equip.is_visible === 0) {
    return {
      available: false,
      totalUnits: Number(equip.total_count || 0),
      blockedUnits: Number(equip.total_count || 0),
      reservedUnits: 0,
      remainingUnits: 0,
      reason: `${equip.name} is currently ${equip.status === 'maintenance' ? 'under maintenance' : 'disabled'}.`,
    }
  }

  // Check store-wide or equipment-specific blocked dates
  const blockRes = await executor.execute({
    sql: `SELECT id, reason, type FROM blocked_dates
          WHERE (equipment_id IS NULL OR equipment_id = ?)
            AND start_date <= ? AND end_date >= ?`,
    args: [equip.id, input.returnDate, input.bookingDate],
  })
  if (blockRes.rows.length > 0) {
    return {
      available: false,
      totalUnits: Number(equip.total_count || 0),
      blockedUnits: Number(equip.total_count || 0),
      reservedUnits: 0,
      remainingUnits: 0,
      reason: `Unavailable due to ${blockRes.rows[0].type}: ${blockRes.rows[0].reason}`,
    }
  }

  // Check unit-level maintenance/damaged/retired counts if units exist
  const unitsRes = await executor.execute({
    sql: `SELECT status, COUNT(*) as cnt FROM equipment_units WHERE equipment_id = ? GROUP BY status`,
    args: [equip.id],
  })

  let totalUnits = Number(equip.total_count ?? 1)
  let nonRentableUnits = 0
  if (unitsRes.rows.length > 0) {
    let unitSum = 0
    for (const r of unitsRes.rows as any[]) {
      const cnt = Number(r.cnt)
      unitSum += cnt
      if (['maintenance', 'damaged', 'retired'].includes(String(r.status))) {
        nonRentableUnits += cnt
      }
    }
    totalUnits = Math.max(totalUnits, unitSum)
  }

  const statusesToCount = input.includePending
    ? ['pending', 'confirmed', 'picked_up', 'active', 'overdue']
    : ['confirmed', 'picked_up', 'active', 'overdue']

  const placeholders = statusesToCount.map(() => '?').join(', ')
  const startDt = `${input.bookingDate} ${input.bookingTime || '00:00'}`
  const endDt = `${input.returnDate} ${input.returnTime || '23:59'}`

  let sql = `
    SELECT COALESCE(SUM(COALESCE(quantity, 1)), 0) as reserved
    FROM bookings
    WHERE (camera_id = ? OR LOWER(camera_model) = LOWER(?))
      AND status IN (${placeholders})
      AND (booking_date || ' ' || COALESCE(booking_time, '00:00')) <= ?
      AND (return_date || ' ' || COALESCE(return_time, '23:59')) >= ?
  `
  const args: any[] = [
    input.cameraId,
    String(equip.name),
    ...statusesToCount,
    endDt,
    startDt,
  ]

  if (input.excludeBookingId !== undefined) {
    sql += ' AND id != ?'
    args.push(input.excludeBookingId)
  }

  const overlapRes = await executor.execute({ sql, args })
  const reservedUnits = Number(overlapRes.rows[0]?.reserved ?? 0)
  const remainingUnits = Math.max(0, totalUnits - nonRentableUnits - reservedUnits)

  return {
    available: remainingUnits >= requestedQty,
    totalUnits,
    blockedUnits: nonRentableUnits,
    reservedUnits,
    remainingUnits,
    reason:
      remainingUnits >= requestedQty
        ? undefined
        : `Only ${remainingUnits} unit(s) of ${equip.name} available for ${input.bookingDate} to ${input.returnDate}.`,
  }
}
