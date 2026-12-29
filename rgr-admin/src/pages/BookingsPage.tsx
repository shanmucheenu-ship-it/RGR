import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, ClipboardList, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'
import { api } from '../lib/api'
import { formatINR } from '../lib/format'
import { Card, EmptyState, Skeleton, StatusBadge } from '../components/ui'

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'picked_up', label: 'Active / Picked Up' },
  { key: 'returned', label: 'Returned' },
  { key: 'refund_pending', label: 'Refund Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
]

export default function BookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [status, setStatus] = useState(searchParams.get('status') || 'all')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get('overdueOnly') === 'true')
  const [page, setPage] = useState(1)

  const query = useQuery({
    queryKey: ['admin-bookings', status, paymentStatus, search, overdueOnly, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        status,
        paymentStatus,
        search,
        overdueOnly: String(overdueOnly),
        page: String(page),
        limit: '20',
      })
      return (await api.get(`/admin/bookings?${params.toString()}`)).data
    },
  })

  const bookings = query.data?.bookings || []
  const pagination = query.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bookings & Rentals</h1>
          <p className="text-sm text-[#A1A1AA]">
            Manage approvals, pickup verification codes, handovers, returns & refunds
          </p>
        </div>
        <div className="text-xs text-[#A1A1AA] bg-[#111113] border border-white/10 px-3 py-1.5 rounded-xl">
          Total matching: <span className="text-[#FAFAFA] font-semibold">{pagination.total}</span>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatus(tab.key)
                setPage(1)
                setSearchParams(tab.key === 'all' ? {} : { status: tab.key })
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                status === tab.key
                  ? 'bg-[#F5B82E] text-[#09090B]'
                  : 'bg-[#18181B] text-[#A1A1AA] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search reference, pickup code, customer name, phone, camera..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm focus:outline-none focus:border-[#F5B82E]"
            />
          </div>
          <select
            value={paymentStatus}
            onChange={e => {
              setPaymentStatus(e.target.value)
              setPage(1)
            }}
            className="px-3.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
          >
            <option value="all">All Payments</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </select>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={e => {
                setOverdueOnly(e.target.checked)
                setPage(1)
              }}
              className="accent-[#F5B82E]"
            />
            <span>Overdue Only</span>
          </label>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="w-6 h-6" />}
            title="No bookings found"
            description="Try clearing your search or status filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs uppercase text-[#A1A1AA] border-b border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Equipment</th>
                  <th className="px-4 py-3 font-medium">Rental Window</th>
                  <th className="px-4 py-3 font-medium">Amount / Paid</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {bookings.map((b: any) => (
                  <tr key={b.id} className="hover:bg-[#18181B]/60 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-[#F5B82E]">{b.reference}</div>
                      {b.bookingCode && (
                        <div className="font-mono text-[11px] text-[#A1A1AA]">{b.bookingCode}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium">{b.customerName}</span>
                        {b.isBadCustomer && (
                          <span
                            title={b.customerFlagNotes || 'Marked as Bad Customer'}
                            className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30"
                          >
                            {b.isBlockedCustomer ? 'Blocked' : 'Bad Customer'}
                          </span>
                        )}
                        {b.isRepeatCustomer ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5B82E]/15 text-[#F5B82E] border border-[#F5B82E]/30">
                            Repeat ({b.customerTotalOrders})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-500/15 text-zinc-400 border border-zinc-500/25">
                            New
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#A1A1AA]">{b.customerPhone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{b.cameraModel}</div>
                      <div className="text-xs text-[#A1A1AA]">Qty: {b.quantity}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>{b.bookingDate} {b.bookingTime}</div>
                      <div className="text-[#A1A1AA]">to {b.returnDate} {b.returnTime}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">{formatINR(b.rentalAmount)}</div>
                      <div className="text-[#22C55E]">Paid: {formatINR(b.paidAmount)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/bookings/${b.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18181B] hover:bg-[#F5B82E] hover:text-[#09090B] text-xs font-medium border border-white/10 transition-colors"
                      >
                        Manage <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-[#18181B] border border-white/10 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage(p => p + 1)}
                className="p-1.5 rounded-lg bg-[#18181B] border border-white/10 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
