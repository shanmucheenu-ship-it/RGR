import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CreditCard, Shield, IndianRupee } from 'lucide-react'
import { api } from '../lib/api'
import { formatDateTime, formatINR } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { Card, EmptyState, Skeleton, StatusBadge } from '../components/ui'

export default function PaymentsPage() {
  const { admin } = useAuth()
  const [type, setType] = useState('all')
  const [method, setMethod] = useState('all')

  const query = useQuery({
    queryKey: ['admin-payments', type, method],
    queryFn: async () => {
      const params = new URLSearchParams({ type, method })
      return (await api.get(`/admin/payments?${params.toString()}`)).data
    },
  })

  const payments = query.data?.payments || []
  const sum = query.data?.summary

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Payments, Deposits & Ledger</h1>
        <p className="text-sm text-[#A1A1AA]">
          Refundable security deposits are tracked separately from rental revenue
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {admin?.isOwner && (
          <Card className="p-4">
            <div className="text-xs text-[#A1A1AA] flex items-center justify-between">
              <span>Total Rental Revenue</span>
              <IndianRupee className="w-4 h-4 text-[#22C55E]" />
            </div>
            <div className="text-xl font-bold text-[#22C55E] mt-1">
              {query.isLoading ? <Skeleton className="h-6 w-24" /> : formatINR(sum?.totalRevenue)}
            </div>
          </Card>
        )}
        <Card className="p-4">
          <div className="text-xs text-[#A1A1AA] flex items-center justify-between">
            <span>Deposits Currently Held</span>
            <Shield className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="text-xl font-bold text-[#3B82F6] mt-1">
            {query.isLoading ? <Skeleton className="h-6 w-24" /> : formatINR(sum?.depositsCurrentlyHeld)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#A1A1AA]">Deposits Refunded</div>
          <div className="text-xl font-bold mt-1">
            {query.isLoading ? <Skeleton className="h-6 w-24" /> : formatINR(sum?.depositsRefunded)}
          </div>
        </Card>
        {admin?.isOwner && (
          <Card className="p-4">
            <div className="text-xs text-[#A1A1AA]">Rental Refunds Issued</div>
            <div className="text-xl font-bold text-[#F59E0B] mt-1">
              {query.isLoading ? <Skeleton className="h-6 w-24" /> : formatINR(sum?.totalRefunds)}
            </div>
          </Card>
        )}
      </div>

      <Card className="p-4 flex flex-wrap gap-3">
        <select value={type} onChange={e => setType(e.target.value)} className="px-3.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs">
          <option value="all">All Transaction Types</option>
          <option value="advance">Advance</option>
          <option value="rental">Full Rental</option>
          <option value="balance">Balance</option>
          <option value="deposit_hold">Deposit Hold</option>
          <option value="deposit_refund">Deposit Refund</option>
          <option value="late_fee">Late Fee</option>
          <option value="damage_fee">Damage Fee</option>
          <option value="refund">Rental Refund</option>
        </select>

        <select value={method} onChange={e => setMethod(e.target.value)} className="px-3.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs">
          <option value="all">All Methods</option>
          <option value="upi">UPI</option>
          <option value="cash">Cash</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="card">Card</option>
        </select>
      </Card>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="w-6 h-6" />}
            title="No payment transactions yet"
            description="Record advance, balance, deposit, or refund entries from any booking detail page."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs uppercase text-[#A1A1AA] border-b border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Booking</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {payments.map((p: any) => (
                  <tr key={p.id} className="hover:bg-[#18181B]/60">
                    <td className="px-4 py-3 text-xs text-[#A1A1AA]">{formatDateTime(p.created_at)}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      <Link to={`/bookings/${p.booking_id}`} className="text-[#F5B82E] hover:underline">
                        {p.booking_reference || `#${p.booking_id}`}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs">{p.customer_name || p.customer_phone}</td>
                    <td className="px-4 py-3 text-xs capitalize">{p.type.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-xs uppercase">{p.method}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#F5B82E]">{formatINR(p.amount)}</td>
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
