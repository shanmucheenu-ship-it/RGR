import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Settings, Save } from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { useToast } from '../context/ToastContext'
import { Card, Skeleton } from '../components/ui'

export default function SettingsPage() {
  const { toast } = useToast()
  const qc = useQueryClient()
  const [saving, setSaving] = useState(false)
  const [shop, setShop] = useState<any>({})
  const [rental, setRental] = useState<any>({})
  const [system, setSystem] = useState<any>({})
  const [whatsappAlerts, setWhatsappAlerts] = useState<any>({
    adminNumbers: [],
    openingTime: '08:00',
    closingTime: '21:00',
    enableCustomerMorning: true,
    enableAdminMorning: true,
    enableClosingAlert: true,
  })
  const [adminNumbersInput, setAdminNumbersInput] = useState('')

  const query = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => (await api.get('/admin/settings')).data,
  })

  useEffect(() => {
    if (query.data?.settings) {
      setShop(query.data.settings.shop || {})
      setRental(query.data.settings.rental || {})
      setSystem(query.data.settings.system || {})
      const wa = query.data.settings.whatsapp_alerts || {}
      setWhatsappAlerts(wa)
      setAdminNumbersInput(Array.isArray(wa.adminNumbers) ? wa.adminNumbers.join(', ') : '')
    }
  }, [query.data])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const parsedNumbers = adminNumbersInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
      await api.put('/admin/settings', {
        shop,
        rental,
        system,
        whatsapp_alerts: { ...whatsappAlerts, adminNumbers: parsedNumbers },
      })
      toast('Store settings saved & synchronized', 'success')
      qc.invalidateQueries({ queryKey: ['admin-settings'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (query.isLoading) return <Skeleton className="h-96 w-full" />

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Business Settings & Store Rules</h1>
          <p className="text-sm text-[#A1A1AA]">
            Owner-only configuration synchronized with the customer website
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Settings className="w-4 h-4 text-[#F5B82E]" /> Shop Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Shop Name</label>
            <input type="text" value={shop.name || ''} onChange={e => setShop({ ...shop, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Contact Phone</label>
            <input type="text" value={shop.phone || ''} onChange={e => setShop({ ...shop, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">WhatsApp Number</label>
            <input type="text" value={shop.whatsappNumber || ''} onChange={e => setShop({ ...shop, whatsappNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Pickup Location</label>
            <input type="text" value={shop.pickupLocation || ''} onChange={e => setShop({ ...shop, pickupLocation: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Opening Hours</label>
            <input type="time" value={shop.openingHours || '08:00'} onChange={e => setShop({ ...shop, openingHours: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Closing Hours</label>
            <input type="time" value={shop.closingHours || '21:00'} onChange={e => setShop({ ...shop, closingHours: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-semibold">Rental & Pricing Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Advance Booking (%)</label>
            <input type="number" value={rental.advancePercent ?? 30} onChange={e => setRental({ ...rental, advancePercent: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Late Fee / Hour (₹)</label>
            <input type="number" value={rental.lateFeePerHour ?? 150} onChange={e => setRental({ ...rental, lateFeePerHour: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Grace Period (mins)</label>
            <input type="number" value={rental.gracePeriodMinutes ?? 30} onChange={e => setRental({ ...rental, gracePeriodMinutes: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Multi-Day Discount (%)</label>
            <input type="number" value={rental.multiDayDiscountPercent ?? 10} onChange={e => setRental({ ...rental, multiDayDiscountPercent: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Timezone</label>
            <input type="text" value={system.timezone || 'Asia/Kolkata'} onChange={e => setSystem({ ...system, timezone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Currency</label>
            <input type="text" value={system.currency || 'INR'} onChange={e => setSystem({ ...system, currency: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F5B82E]">Camera Return Check — WhatsApp Alerts (Asia/Kolkata)</h2>
            <p className="text-xs text-[#A1A1AA]">Configure allow-listed admin numbers, shop schedule & per-message toggles</p>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await api.post('/admin/return-alerts/run', { forceSlot: 'all' })
                const r = res.data?.result
                toast(`Return alerts processed: ${r?.sent ?? 0} sent, ${r?.skipped ?? 0} skipped, ${r?.failed ?? 0} failed`, 'info')
              } catch (err) {
                toast(getErrorMessage(err), 'error')
              }
            }}
            className="px-3 py-1.5 rounded-xl bg-[#18181B] border border-white/10 hover:border-[#F5B82E]/50 text-xs font-medium cursor-pointer shrink-0"
          >
            Run Return Check Now
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="sm:col-span-3">
            <label className="block text-[#A1A1AA] mb-1">Allow-listed Admin WhatsApp Numbers (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. 919876543210, 919840000000"
              value={adminNumbersInput}
              onChange={e => setAdminNumbersInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Morning Alert Time (Shop Opening)</label>
            <input
              type="time"
              value={whatsappAlerts.openingTime || '08:00'}
              onChange={e => setWhatsappAlerts({ ...whatsappAlerts, openingTime: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Shop Closing Time (Alert 60m prior)</label>
            <input
              type="time"
              value={whatsappAlerts.closingTime || '21:00'}
              onChange={e => setWhatsappAlerts({ ...whatsappAlerts, closingTime: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-1 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappAlerts.enableCustomerMorning !== false}
              onChange={e => setWhatsappAlerts({ ...whatsappAlerts, enableCustomerMorning: e.target.checked })}
              className="accent-[#F5B82E]"
            />
            <span>Customer Morning Reminder</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappAlerts.enableAdminMorning !== false}
              onChange={e => setWhatsappAlerts({ ...whatsappAlerts, enableAdminMorning: e.target.checked })}
              className="accent-[#F5B82E]"
            />
            <span>Admin Morning Alert</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappAlerts.enableClosingAlert !== false}
              onChange={e => setWhatsappAlerts({ ...whatsappAlerts, enableClosingAlert: e.target.checked })}
              className="accent-[#F5B82E]"
            />
            <span>Closing Alert (60m before close)</span>
          </label>
        </div>
      </Card>
    </form>
  )
}
