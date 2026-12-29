import { Router } from 'express'
import { requireAdmin } from '../middleware/auth.js'
import { dashboardRouter } from './admin/dashboard.routes.js'
import { bookingsAdminRouter } from './admin/bookings.routes.js'
import { calendarAdminRouter } from './admin/calendar.routes.js'
import { inventoryAdminRouter } from './admin/inventory.routes.js'
import { customersAdminRouter } from './admin/customers.routes.js'
import { paymentsAdminRouter } from './admin/payments.routes.js'
import { systemAdminRouter } from './admin/system.routes.js'

export const adminRouter = Router()

// All admin routes require valid session authentication
adminRouter.use(requireAdmin)

adminRouter.use('/', dashboardRouter)
adminRouter.use('/bookings', bookingsAdminRouter)
adminRouter.use('/calendar', calendarAdminRouter)
adminRouter.use('/inventory', inventoryAdminRouter)
adminRouter.use('/customers', customersAdminRouter)
adminRouter.use('/payments', paymentsAdminRouter)
adminRouter.use('/', systemAdminRouter)
