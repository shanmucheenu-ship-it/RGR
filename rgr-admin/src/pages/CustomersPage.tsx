import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Search, Users, ArrowUpRight, Flag, Ban } from 'lucide-react'
import { api } from '../lib/api'
import { formatINR } from '../lib/format'
import { Card, EmptyState, Skeleton, StatusBadge } from '../components/ui'

export default function CustomersPage() {
  const [search, setSearch] = useState('')
  const [kycStatus, setKycStatus] = useState('all')

  const query = useQuery({
    queryKey: ['admin-customers', search, kycStatus],
    queryFn: async () => {
      const params = new URLSearchParams({ search, kycStatus })
      return (await api.get(`/admin/customers?${params.toString()}`)).data
    },
  })

  const customers = query.data?.customers || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customer Directory & KYC</h1>
        <p className="text-sm text-[#A1A1AA]">
          Verify customer identity documents, track rental history & manage risk flags
        </p>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search customer name, phone, email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm focus:outline-none focus:border-[#F5B82E]"
          />
        </div>
        <select
          value={kycStatus}
          onChange={e => setKycStatus(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
        >
          <option value="all">All KYC Statuses</option>
          <option value="pending">KYC Pending</option>
          <option value="verified">KYC Verified</option>
          <option value="rejected">KYC Rejected</option>
        </select>
      </Card>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="No customers found"
            description="Customers appear automatically when bookings are submitted."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs uppercase text-[#A1A1AA] border-b border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Masked ID</th>
                  <th className="px-4 py-3 font-medium">KYC Status</th>
                  <th className="px-4 py-3 font-medium">Bookings</th>
                  <th className="px-4 py-3 font-medium">Total Spend</th>
                  <th className="px-4 py-3 font-medium">Flags</th>
                  <th className="px-4 py-3 font-medium text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {customers.map((c: any) => (
                  <tr key={c.id} className="hover:bg-[#18181B]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium">{c.name}</span>
                        {c.totalBookings > 1 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5B82E]/15 text-[#F5B82E] border border-[#F5B82E]/30">
                            Repeat
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#A1A1AA]">{c.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-[#A1A1AA]">
                      {c.kycDocType ? `${c.kycDocType} · ` : ''}{c.kycDocMasked}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.kycStatus} />
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {c.totalBookings} ({c.completedRentals} done)
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#F5B82E]">
                      {formatINR(c.totalSpending)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {c.isBlocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30">
                            <Ban className="w-3 h-3" /> Blocked
                          </span>
                        ) : c.isFlagged ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30">
                            <Flag className="w-3 h-3" /> Bad Customer
                          </span>
                        ) : (
                          <span className="text-xs text-[#22C55E]">Good</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/customers/${c.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18181B] hover:bg-[#F5B82E] hover:text-[#09090B] text-xs font-medium border border-white/10"
                      >
                        View <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
