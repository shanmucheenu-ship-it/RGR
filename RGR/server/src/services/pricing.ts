import { resolveEquipmentForCameraId, DbExecutor } from './availability.js'
import { db } from '../db/client.js'

const CAMERA_FALLBACK_RATES: Record<string, number> = {
  'canon-760d': 700,
  'canon-1500d': 600,
  'canon-1300d': 500,
  'canon-6d': 1200,
  'canon-200d-mark2': 900,
  'nikon-d7100': 800,
}

const LENS_RATES: Record<string, number> = {
  'lens-18-55': 0,
  'lens-18-55-stm': 0,
  'lens-55-250': 300,
  'lens-18-55-and-55-250': 400,
  'lens-28-80-6d': 0,
  'lens-75-300-6d': 350,
  'lens-28-80-and-75-300-6d': 500,
  'lens-other': 0,
}

const ACCESSORY_RATES: Array<{ keys: string[]; price: number }> = [
  { keys: ['tripod', 'heavy duty tripod'], price: 150 },
  { keys: ['mic', 'wireless collar microphone'], price: 250 },
  { keys: ['reflector', '5-in-1 lighting reflector'], price: 100 },
  { keys: ['mobile-gimbal', 'mobile gimbal stabilizer'], price: 300 },
  { keys: ['flash-light', 'flash speedlite'], price: 200 },
  { keys: ['ring-light', '18-inch led ring light'], price: 200 },
]

export function calculateRentalDays(bookingDate: string, returnDate: string): number {
  if (!bookingDate || !returnDate) return 1
  const start = new Date(bookingDate).getTime()
  const end = new Date(returnDate).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return 1
  const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24))
  return diffDays > 0 ? diffDays : 1
}

export async function calculateBookingPricing(
  input: {
    cameraId: string
    lensId?: string | null
    bookingDate: string
    returnDate: string
    quantity?: number
    additionalItems?: string[]
    extraBattery?: string | null
  },
  executor: DbExecutor = db
): Promise<{ rentalAmount: number; securityDeposit: number; rentalDays: number }> {
  const equip = await resolveEquipmentForCameraId(input.cameraId, executor)
  const rentalDays = calculateRentalDays(input.bookingDate, input.returnDate)
  const quantity = Math.max(1, input.quantity ?? 1)

  const cameraDaily = equip
    ? Number(equip.daily_rate || 0)
    : (CAMERA_FALLBACK_RATES[input.cameraId] ?? 0)
  const lensDaily = input.lensId ? (LENS_RATES[input.lensId] ?? 0) : 0

  const extrasDaily = (input.additionalItems || []).reduce((sum, rawItem) => {
    const lower = String(rawItem || '').trim().toLowerCase()
    const match = ACCESSORY_RATES.find(a => a.keys.some(k => lower.includes(k)))
    return sum + (match ? match.price : 0)
  }, 0)

  const batteryDaily = input.extraBattery === 'yes' ? 50 : 0
  const rentalAmount = (cameraDaily * quantity + lensDaily + extrasDaily + batteryDaily) * rentalDays
  const securityDeposit = equip ? Number(equip.security_deposit || 0) * quantity : 0

  return { rentalAmount, securityDeposit, rentalDays }
}
