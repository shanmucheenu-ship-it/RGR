import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ShieldCheck, ShieldX, Flag, Ban } from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { formatDateTime, formatINR } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Card, Skeleton, StatusBadge } from '../components/ui'

export default function CustomerDetailPage() {
  const { id } = useParams()
  const { admin } = useAuth()
  const { toast } = useToast()
  const qc = useQueryClient()
  const [notes, setNotes] = useState('')

  const query = useQuery({
    queryKey: ['admin-customer', id],
    queryFn: async () => {
      const data = (await api.get(`/admin/customers/${id}`)).data
      setNotes(data.customer?.notes || '')
      return data
    },
  })

  const c = query.data?.customer
  const bookings = query.data?.bookings || []
  const payments = query.data?.payments || []

  const updateKyc = async (kycStatus: 'verified' | 'rejected') => {
    try {
      await api.patch(`/admin/customers/${id}/kyc`, { kycStatus })
      toast(`KYC marked ${kycStatus}`, 'success')
      qc.invalidateQueries({ queryKey: ['admin-customer', id] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  const updateStatus = async (payload: Record<string, any>, msg: string) => {
    try {
      await api.patch(`/admin/customers/${id}/status`, payload)
      toast(msg, 'success')
      qc.invalidateQueries({ queryKey: ['admin-customer', id] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  if (query.isLoading) return <Skeleton className="h-64 w-full" />
  if (!c) return <Card className="p-6 text-sm text-[#A1A1AA]">Customer not found.</Card>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/customers" className="p-2 rounded-xl bg-[#111113] border border-white/10 text-[#A1A1AA] hover:text-white">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold">{c.name}</h1>
              <StatusBadge status={c.kycStatus} />
              {c.isBlocked && <StatusBadge status="rejected" />}
            </div>
            <p className="text-xs text-[#A1A1AA]">{c.phone} {c.email ? `· ${c.email}` : ''}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateKyc('verified')}
            className="px-3 py-2 rounded-xl bg-[#22C55E] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" /> Approve KYC
          </button>
          <button
            type="button"
            onClick={() => updateKyc('rejected')}
            className="px-3 py-2 rounded-xl bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldX className="w-4 h-4" /> Reject KYC
          </button>
          <button
            type="button"
            onClick={() =>
              updateStatus(
                { isFlagged: !c.isFlagged },
                c.isFlagged ? 'Bad Customer flag removed' : 'Marked as Bad Customer'
              )
            }
            className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer border ${
              c.isFlagged
                ? 'bg-[#EF4444]/20 border-[#EF4444]/40 text-[#EF4444]'
                : 'bg-[#18181B] border-white/10 text-[#FAFAFA] hover:border-[#EF4444]/40'
            }`}
          >
            <Flag className="w-3.5 h-3.5 text-[#EF4444]" /> {c.isFlagged ? 'Clear Bad Customer' : 'Mark Bad Customer'}
          </button>
          {admin?.isOwner && (
            <button
              type="button"
              onClick={() => updateStatus({ isBlocked: !c.isBlocked }, c.isBlocked ? 'Customer unblocked' : 'Customer blocked')}
              className="px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer text-[#EF4444]"
            >
              <Ban className="w-3.5 h-3.5" /> {c.isBlocked ? 'Unblock' : 'Block'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-4 text-xs">
          <h2 className="text-sm font-semibold">Identity & Notes</h2>
          <div className="space-y-1.5">
            <div><span className="text-[#A1A1AA]">Document:</span> {c.kycDocType || 'Not specified'}</div>
            <div><span className="text-[#A1A1AA]">Masked ID:</span> <span className="font-mono">{c.kycDocMasked}</span></div>
            <div><span className="text-[#A1A1AA]">Address:</span> {c.address || '—'}</div>
            <div><span className="text-[#A1A1AA]">Joined:</span> {formatDateTime(c.createdAt)}</div>
          </div>
          <div className="pt-2 border-t border-white/[0.06] space-y-2">
            <label className="block text-[#A1A1AA]">Internal Staff Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs"
            />
            <button
              type="button"
              onClick={() => updateStatus({ notes }, 'Customer notes saved')}
              className="px-3 py-1.5 rounded-lg bg-[#F5B82E] text-[#09090B] font-semibold cursor-pointer"
            >
              Save Notes
            </button>
          </div>
        </Card>

        <Card className="lg:col-span-2 p-5 space-y-4">
          <h2 className="text-sm font-semibold">Rental History ({bookings.length})</h2>
          {bookings.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">No bookings yet.</p>
          ) : (
            <div className="space-y-2">
              {bookings.map((b: any) => (
                <Link
                  key={b.id}
                  to={`/bookings/${b.id}`}
                  className="p-3 rounded-xl bg-[#18181B] flex items-center justify-between text-xs hover:border-[#F5B82E]/40 border border-white/[0.06]"
                >
                  <div>
                    <span className="font-mono text-[#F5B82E] font-semibold">{b.reference}</span> · {b.camera_model}
                    <div className="text-[#A1A1AA] mt-0.5">{b.booking_date} → {b.return_date}</div>
                  </div>
                  <StatusBadge status={b.status} />
                </Link>
              ))}
            </div>
          )}

          <h2 className="text-sm font-semibold pt-2">Payment History ({payments.length})</h2>
          {payments.length === 0 ? (
            <p className="text-xs text-[#A1A1AA]">No payments recorded.</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p: any) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#18181B] flex items-center justify-between text-xs">
                  <div>
                    <span className="capitalize font-medium">{p.type.replace('_', ' ')}</span> · {p.method.toUpperCase()}
                    <div className="text-[#A1A1AA]">{formatDateTime(p.created_at)}</div>
                  </div>
                  <span className="font-mono font-semibold text-[#F5B82E]">{formatINR(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
