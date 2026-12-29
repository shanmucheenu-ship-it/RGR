import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search, ChevronRight, Clock, CheckCircle, XCircle,
  Camera, Phone, ArrowLeft
} from 'lucide-react'
import axios from 'axios'
import { cn, formatDate, formatTime } from '../../lib/utils'

interface Booking {
  id: number
  reference: string
  bookingCode: string | null
  customerName: string
  customerPhone: string
  cameraModel: string
  bookingDate: string
  bookingTime: string
  returnDate: string
  returnTime: string
  status: 'pending' | 'confirmed' | 'rejected'
  createdAt: string
}

const STATUS_OPTIONS = ['all', 'pending', 'confirmed', 'rejected'] as const

const StatusBadge = ({ status }: { status: Booking['status'] }) => {
  const config = {
    pending: { icon: Clock, label: 'Pending', cls: 'badge-pending' },
    confirmed: { icon: CheckCircle, label: 'Confirmed', cls: 'badge-confirmed' },
    rejected: { icon: XCircle, label: 'Rejected', cls: 'badge-rejected' },
  }
  const { icon: Icon, label, cls } = config[status]
  return (
    <span className={cls}>
      <Icon size={11} />
      {label}
    </span>
  )
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const activeStatus = (searchParams.get('status') || 'all') as typeof STATUS_OPTIONS[number]

  useEffect(() => {
    let ignore = false
    const load = async () => {
      try {
        const params: Record<string, string> = {}
        if (activeStatus !== 'all') params.status = activeStatus
        if (search) params.search = search
        const res = await axios.get('/api/admin/bookings', { params, withCredentials: true })
        if (!ignore) {
          setBookings(res.data.bookings || [])
        }
      } catch {
        if (!ignore) {
          navigate('/admin/login')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [activeStatus, search, navigate])

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-[#111111]/90 backdrop-blur border-b border-[#1E1E1E] px-4 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/admin" className="text-[#747474] hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-white font-bold text-lg">Bookings Management</h1>
            <p className="text-[#747474] text-xs">Review, verify, and approve customer camera reservations</p>
          </div>
        </div>
        <span className="text-xs text-[#888888] font-mono">{bookings.length} Total</span>
      </div>

      <div className="p-4 lg:p-8">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
            <input
              type="text"
              placeholder="Search by customer name, reference number, or phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#161616] border border-[#262626] rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-[#555555] text-sm focus:outline-none focus:border-[#F5B82E]"
            />
          </div>
          {/* Status filter */}
          <div className="flex gap-2 flex-wrap">
            {STATUS_OPTIONS.map(s => (
              <button
                key={s}
                onClick={() => setSearchParams(s !== 'all' ? { status: s } : {})}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-bold transition-all capitalize',
                  activeStatus === s
                    ? 'bg-[#F5B82E] text-[#111111]'
                    : 'bg-[#161616] border border-[#262626] text-[#888888] hover:text-white'
                )}
              >
                {s === 'all' ? 'All Bookings' : s}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-[#161616] border border-[#262626] rounded-2xl overflow-hidden shadow-xl">
          {loading ? (
            <div className="p-12 text-center text-[#747474]">
              <div className="w-8 h-8 border-2 border-[#2A2A2A] border-t-[#F5B82E] rounded-full animate-spin mx-auto mb-3" />
              Loading bookings...
            </div>
          ) : bookings.length === 0 ? (
            <div className="p-16 text-center">
              <Camera size={44} className="text-[#333333] mx-auto mb-3" />
              <p className="text-[#888888] font-medium text-sm">No reservations found matching your criteria</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#242424] bg-[#1A1A1A]">
                    {['Reference', 'Customer Details', 'Equipment', 'Pickup', 'Return', 'Status', ''].map(h => (
                      <th key={h} className="px-5 py-3.5 text-[#888888] text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222]">
                  {bookings.map(b => (
                    <tr key={b.id} className="hover:bg-[#1C1C1C] transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-mono text-[#F5B82E] text-xs font-bold">{b.reference}</div>
                        {b.bookingCode && (
                          <div className="font-mono text-emerald-400 text-[11px] font-semibold mt-0.5">Code: {b.bookingCode}</div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-white text-sm font-semibold">{b.customerName}</div>
                        <div className="text-[#888888] text-xs flex items-center gap-1 mt-0.5 font-mono">
                          <Phone size={11} />
                          {b.customerPhone}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 text-white font-medium text-xs">
                          <Camera size={14} className="text-[#F5B82E]" />
                          {b.cameraModel}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-white text-xs font-medium">{formatDate(b.bookingDate)}</div>
                        <div className="text-[#888888] text-[11px]">{formatTime(b.bookingTime)}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-white text-xs font-medium">{formatDate(b.returnDate)}</div>
                        <div className="text-[#888888] text-[11px]">{formatTime(b.returnTime)}</div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={`/admin/bookings/${b.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#222222] hover:bg-[#2E2E2E] text-white text-xs font-medium transition-colors"
                        >
                          Details <ChevronRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
