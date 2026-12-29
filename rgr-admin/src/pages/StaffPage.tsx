import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus, ShieldCheck, UserCheck } from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { formatDateTime } from '../lib/format'
import { useToast } from '../context/ToastContext'
import { Card, ConfirmDialog, Skeleton, StatusBadge } from '../components/ui'

export default function StaffPage() {
  const { toast } = useToast()
  const qc = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'staff' | 'owner'>('staff')
  const [busy, setBusy] = useState(false)

  const query = useQuery({
    queryKey: ['admin-staff'],
    queryFn: async () => (await api.get('/admin/staff')).data,
  })

  const staff = query.data?.staff || []

  const createStaff = async () => {
    setBusy(true)
    try {
      await api.post('/admin/staff', { name, email, password, role })
      toast('Staff account created', 'success')
      setAddOpen(false)
      setName('')
      setEmail('')
      setPassword('')
      qc.invalidateQueries({ queryKey: ['admin-staff'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const toggleActive = async (id: number, currentActive: boolean) => {
    try {
      await api.patch(`/admin/staff/${id}`, { isActive: !currentActive })
      toast(currentActive ? 'Account deactivated' : 'Account activated', 'success')
      qc.invalidateQueries({ queryKey: ['admin-staff'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Staff & Role Permissions</h1>
          <p className="text-sm text-[#A1A1AA]">
            Manage Owner & Staff accounts. Final active Owner is protected against removal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="px-3.5 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" /> Add Staff Account
        </button>
      </div>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="p-6"><Skeleton className="h-32 w-full" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs uppercase text-[#A1A1AA] border-b border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Last Login</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {staff.map((s: any) => (
                  <tr key={s.id} className="hover:bg-[#18181B]/60 text-xs">
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{s.email}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[#F5B82E] font-semibold">
                        {s.isOwner ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5 text-[#3B82F6]" />}
                        {s.isOwner ? 'Owner' : 'Staff'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#A1A1AA]">{formatDateTime(s.lastLoginAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.isActive ? 'verified' : 'rejected'} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleActive(s.id, s.isActive)}
                        className="px-3 py-1 rounded-lg bg-[#18181B] border border-white/10 hover:border-white/30 cursor-pointer"
                      >
                        {s.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={addOpen}
        title="Create Staff / Owner Account"
        description="Staff can manage bookings, handovers, returns & KYC, but cannot edit pricing or financial settings."
        confirmLabel="Create Account"
        loading={busy}
        onCancel={() => setAddOpen(false)}
        onConfirm={createStaff}
      >
        <div className="space-y-3 text-xs">
          <input type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          <input type="password" placeholder="Password (min 8 chars)" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          <select value={role} onChange={e => setRole(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm">
            <option value="staff">Staff (Operations Only)</option>
            <option value="owner">Owner (Full Access)</option>
          </select>
        </div>
      </ConfirmDialog>
    </div>
  )
}
