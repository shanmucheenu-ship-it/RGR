import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CalendarDays, Plus, Trash2 } from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Card, ConfirmDialog, Skeleton, StatusBadge } from '../components/ui'

export default function CalendarPage() {
  const { admin } = useAuth()
  const { toast } = useToast()
  const qc = useQueryClient()

  const [category, setCategory] = useState('all')
  const [blockOpen, setBlockOpen] = useState(false)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')
  const [type, setType] = useState('holiday')
  const [equipmentId, setEquipmentId] = useState('')
  const [busy, setBusy] = useState(false)

  const query = useQuery({
    queryKey: ['admin-calendar', category],
    queryFn: async () => (await api.get(`/admin/calendar?category=${category}`)).data,
  })

  const bookings = query.data?.bookings || []
  const blockedDates = query.data?.blockedDates || []
  const equipment = query.data?.equipment || []

  const handleAddBlock = async () => {
    setBusy(true)
    try {
      await api.post('/admin/calendar/blocks', {
        equipmentId: equipmentId ? Number(equipmentId) : null,
        startDate,
        endDate,
        reason,
        type,
      })
      toast('Blocked date added', 'success')
      setBlockOpen(false)
      setReason('')
      qc.invalidateQueries({ queryKey: ['admin-calendar'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteBlock = async (id: number) => {
    try {
      await api.delete(`/admin/calendar/blocks/${id}`)
      toast('Blocked date removed', 'success')
      qc.invalidateQueries({ queryKey: ['admin-calendar'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rental Calendar & Availability</h1>
          <p className="text-sm text-[#A1A1AA]">
            Equipment timeline, active reservations, maintenance & holiday blocks
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#111113] border border-white/10 text-xs"
          >
            <option value="all">All Categories</option>
            <option value="camera">Cameras</option>
            <option value="lens">Lenses</option>
            <option value="accessory">Accessories</option>
          </select>
          {admin?.isOwner && (
            <button
              type="button"
              onClick={() => setBlockOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Block Dates
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-5">
          <h2 className="text-sm font-semibold flex items-center gap-2 mb-4">
            <CalendarDays className="w-4 h-4 text-[#F5B82E]" /> Upcoming & Active Rental Schedule
          </h2>
          {query.isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">No scheduled bookings found.</p>
          ) : (
            <div className="space-y-2.5">
              {bookings.map((b: any) => (
                <Link
                  key={b.id}
                  to={`/bookings/${b.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-[#18181B] hover:border-[#F5B82E]/40 border border-white/[0.06] transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#F5B82E] font-semibold">{b.reference}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="text-sm font-medium mt-1">
                      {b.camera_model} (x{b.quantity || 1}) · {b.customer_name}
                    </div>
                  </div>
                  <div className="text-xs text-[#A1A1AA] font-mono">
                    {b.booking_date} → {b.return_date}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold mb-4">Blocked Dates & Holidays</h2>
          {blockedDates.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">No blocked dates or holidays configured.</p>
          ) : (
            <ul className="space-y-2.5 text-xs">
              {blockedDates.map((bd: any) => (
                <li key={bd.id} className="p-3 rounded-xl bg-[#18181B] border border-white/[0.06] flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#F59E0B] capitalize">{bd.type}</div>
                    <div className="font-medium text-[#FAFAFA] mt-0.5">{bd.reason}</div>
                    <div className="text-[#A1A1AA] font-mono mt-1">{bd.start_date} → {bd.end_date}</div>
                  </div>
                  {admin?.isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDeleteBlock(bd.id)}
                      className="p-1.5 text-[#A1A1AA] hover:text-[#EF4444] cursor-pointer"
                      aria-label="Remove block"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={blockOpen}
        title="Block Dates / Maintenance"
        description="Prevent bookings on these dates globally or for a specific item."
        confirmLabel="Add Block"
        loading={busy}
        onCancel={() => setBlockOpen(false)}
        onConfirm={handleAddBlock}
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Scope</label>
            <select
              value={equipmentId}
              onChange={e => setEquipmentId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            >
              <option value="">All Store Equipment (Holiday / Closed)</option>
              {equipment.map((eq: any) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name} ({eq.model})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Start Date</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">End Date</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Type</label>
            <select value={type} onChange={e => setType(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm">
              <option value="holiday">Store Holiday</option>
              <option value="maintenance">Equipment Maintenance</option>
              <option value="blocked">Custom Block</option>
            </select>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Reason</label>
            <input type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g., Sensor cleaning / Pongal Holiday" className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}
