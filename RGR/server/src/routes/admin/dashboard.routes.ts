import { Router } from 'express'
import { db } from '../../db/client.js'
import { AuthenticatedRequest } from '../../middleware/auth.js'

export const dashboardRouter = Router()

function getTodayIST(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

/**
 * Dashboard Summary Statistics (Live DB queries, deposits separated from revenue)
 */
dashboardRouter.get('/stats', async (req: AuthenticatedRequest, res) => {
  try {
    const today = getTodayIST()
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const monthPrefix = today.slice(0, 7)

    const [
      todayBookingsRes,
      pendingRes,
      confirmedRes,
      activeRes,
      overdueRes,
      pickupRes,
      returnRes,
      equipAvailRes,
      equipMaintRes,
      customersRes,
      newCustomersRes,
      todayRevRes,
      weeklyRevRes,
      monthlyRevRes,
      depositsHeldRes,
      pendingRefundsRes,
      outstandingRes,
    ] = await Promise.all([
      db.execute({ sql: "SELECT COUNT(*) as count FROM bookings WHERE substr(created_at, 1, 10) = ?", args: [today] }),
      db.execute("SELECT COUNT(*) as count FROM bookings WHERE status = 'pending'"),
      db.execute("SELECT COUNT(*) as count FROM bookings WHERE status = 'confirmed'"),
      db.execute("SELECT COUNT(*) as count FROM bookings WHERE status IN ('picked_up', 'active')"),
      db.execute({
        sql: "SELECT COUNT(*) as count FROM bookings WHERE status IN ('picked_up', 'active', 'overdue') AND return_date < ?",
        args: [today],
      }),
      db.execute({ sql: "SELECT COUNT(*) as count FROM bookings WHERE booking_date = ? AND status = 'confirmed'", args: [today] }),
      db.execute({ sql: "SELECT COUNT(*) as count FROM bookings WHERE return_date = ? AND status IN ('confirmed', 'picked_up', 'active')", args: [today] }),
      db.execute("SELECT COALESCE(SUM(available_count), 0) as total_avail, COALESCE(SUM(total_count), 0) as total_all FROM equipment WHERE is_archived = 0 OR is_archived IS NULL"),
      db.execute("SELECT COUNT(*) as count FROM equipment WHERE status = 'maintenance' AND (is_archived = 0 OR is_archived IS NULL)"),
      db.execute("SELECT COUNT(*) as count FROM customers"),
      db.execute({ sql: "SELECT COUNT(*) as count FROM customers WHERE substr(created_at, 1, 10) >= ?", args: [monthPrefix + '-01'] }),
      db.execute({
        sql: "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed' AND type IN ('advance', 'rental', 'balance', 'late_fee', 'damage_fee') AND substr(created_at, 1, 10) = ?",
        args: [today],
      }),
      db.execute({
        sql: "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed' AND type IN ('advance', 'rental', 'balance', 'late_fee', 'damage_fee') AND created_at >= ?",
        args: [weekAgo],
      }),
      db.execute({
        sql: "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE status = 'completed' AND type IN ('advance', 'rental', 'balance', 'late_fee', 'damage_fee') AND substr(created_at, 1, 7) = ?",
        args: [monthPrefix],
      }),
      db.execute("SELECT COALESCE(SUM(security_deposit - COALESCE(refunded_deposit_amount, 0)), 0) as total FROM bookings WHERE deposit_status = 'held'"),
      db.execute("SELECT COUNT(*) as count FROM bookings WHERE status = 'refund_pending' OR payment_status = 'refund_pending'"),
      db.execute("SELECT COALESCE(SUM(MAX(0, COALESCE(confirmed_amount, rental_amount, 0) - COALESCE(paid_amount, 0))), 0) as total FROM bookings WHERE status IN ('confirmed', 'picked_up', 'active', 'returned', 'overdue')"),
    ])

    // Urgent Action Queue items
    const [overdueListRes, pendingKycRes, lowStockRes, damagedUnitsRes] = await Promise.all([
      db.execute({
        sql: "SELECT id, reference, customer_name, camera_model, return_date FROM bookings WHERE status IN ('picked_up', 'active', 'overdue') AND return_date < ? ORDER BY return_date ASC LIMIT 5",
        args: [today],
      }),
      db.execute("SELECT id, name, phone, kyc_doc_type FROM customers WHERE kyc_status = 'pending' ORDER BY id DESC LIMIT 5"),
      db.execute("SELECT id, name, available_count, total_count FROM equipment WHERE available_count <= 1 AND (is_archived = 0 OR is_archived IS NULL) LIMIT 5"),
      db.execute("SELECT id, asset_code, equipment_id, status, notes FROM equipment_units WHERE status IN ('damaged', 'maintenance') LIMIT 5"),
    ])

    const totalAvail = Number(equipAvailRes.rows[0]?.total_avail ?? 0)
    const totalAll = Number(equipAvailRes.rows[0]?.total_all ?? 0)
    const isOwner = Boolean(req.admin?.isOwner)

    return res.json({
      success: true,
      todayBookings: Number(todayBookingsRes.rows[0].count),
      pendingRequests: Number(pendingRes.rows[0].count),
      confirmedBookings: Number(confirmedRes.rows[0].count),
      activeRentals: Number(activeRes.rows[0].count),
      overdueRentals: Number(overdueRes.rows[0].count),
      todayPickups: Number(pickupRes.rows[0].count),
      todayReturns: Number(returnRes.rows[0].count),
      availableEquipment: totalAvail,
      rentedEquipment: Math.max(0, totalAll - totalAvail),
      maintenanceEquipment: Number(equipMaintRes.rows[0].count),
      totalCustomers: Number(customersRes.rows[0].count),
      newCustomers: Number(newCustomersRes.rows[0].count),
      // Financial KPIs (Owner-only for detailed revenue, masked for staff)
      todayRevenue: isOwner ? Number(todayRevRes.rows[0].total) : null,
      weeklyRevenue: isOwner ? Number(weeklyRevRes.rows[0].total) : null,
      monthlyRevenue: isOwner ? Number(monthlyRevRes.rows[0].total) : null,
      outstandingPayments: isOwner ? Number(outstandingRes.rows[0].total) : null,
      securityDepositsHeld: Number(depositsHeldRes.rows[0].total),
      pendingRefunds: Number(pendingRefundsRes.rows[0].count),
      urgentQueue: {
        overdue: overdueListRes.rows,
        pendingKyc: pendingKycRes.rows,
        lowStock: lowStockRes.rows,
        damagedOrMaintenance: damagedUnitsRes.rows,
      },
    })
  } catch (err) {
    console.error('Error getting stats:', err)
    return res.status(500).json({ success: false, message: 'Server error' })
  }
})

/**
 * Interactive Analytics (Revenue & Utilization Trends)
 */
dashboardRouter.get('/analytics', async (req: AuthenticatedRequest, res) => {
  try {
    const period = String(req.query.period || 'monthly')
    const isOwner = Boolean(req.admin?.isOwner)

    const [topCamerasRes, statusDistRes, paymentMethodsRes, revenueSeriesRes, categoryRes] = await Promise.all([
      db.execute(`
        SELECT camera_model as name, COUNT(*) as bookings,
               COALESCE(SUM(COALESCE(confirmed_amount, rental_amount, 0)), 0) as revenue
        FROM bookings
        WHERE status != 'rejected' AND status != 'cancelled'
        GROUP BY camera_model
        ORDER BY bookings DESC
        LIMIT 6
      `),
      db.execute(`SELECT status, COUNT(*) as count FROM bookings GROUP BY status`),
      db.execute(`
        SELECT method, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
        FROM payments
        WHERE status = 'completed' AND type IN ('advance', 'rental', 'balance', 'late_fee', 'damage_fee')
        GROUP BY method
      `),
      db.execute(`
        SELECT substr(created_at, 1, ${period === 'yearly' ? 7 : 10}) as date,
               COALESCE(SUM(amount), 0) as revenue,
               COUNT(*) as transactions
        FROM payments
        WHERE status = 'completed' AND type IN ('advance', 'rental', 'balance', 'late_fee', 'damage_fee')
        GROUP BY substr(created_at, 1, ${period === 'yearly' ? 7 : 10})
        ORDER BY date ASC
        LIMIT 30
      `),
      db.execute(`
        SELECT COALESCE(category, type) as category,
               COUNT(*) as itemCount,
               COALESCE(SUM(total_count), 0) as totalUnits,
               COALESCE(SUM(available_count), 0) as availableUnits
        FROM equipment
        WHERE is_archived = 0 OR is_archived IS NULL
        GROUP BY COALESCE(category, type)
      `),
    ])

    return res.json({
      success: true,
      topCameras: topCamerasRes.rows.map((r: any) => ({
        name: r.name,
        bookings: Number(r.bookings),
        revenue: isOwner ? Number(r.revenue) : 0,
      })),
      statusDistribution: statusDistRes.rows.map((r: any) => ({
        status: r.status,
        count: Number(r.count),
      })),
      paymentMethods: isOwner
        ? paymentMethodsRes.rows.map((r: any) => ({
            method: r.method,
            count: Number(r.count),
            total: Number(r.total),
          }))
        : [],
      revenueSeries: isOwner
        ? revenueSeriesRes.rows.map((r: any) => ({
            date: r.date,
            revenue: Number(r.revenue),
            transactions: Number(r.transactions),
          }))
        : [],
      categoryUtilization: categoryRes.rows.map((r: any) => {
        const total = Number(r.totalUnits)
        const avail = Number(r.availableUnits)
        const rented = Math.max(0, total - avail)
        return {
          category: r.category,
          totalUnits: total,
          rentedUnits: rented,
          utilizationPct: total > 0 ? Math.round((rented / total) * 100) : 0,
        }
      }),
    })
  } catch (err) {
    console.error('Error getting analytics:', err)
    return res.status(500).json({ success: false, message: 'Server error loading analytics' })
  }
})
