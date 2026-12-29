import { useState } from 'react'
import { KeyRound, ShieldCheck, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, getErrorMessage, setStoredToken } from '../lib/api'
import { Card } from '../components/ui'
import { formatDateTime } from '../lib/format'

export default function ProfilePage() {
  const { admin, logout } = useAuth()
  const { toast } = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saving, setSaving] = useState(false)

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.post('/admin/auth/change-password', { currentPassword, newPassword })
      if (res.data?.token) setStoredToken(res.data.token)
      setCurrentPassword('')
      setNewPassword('')
      toast('Password updated and previous sessions revoked.', 'success')
    } catch (err) {
      toast(getErrorMessage(err, 'Failed to change password'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleRevokeAll = async () => {
    try {
      await api.post('/admin/auth/revoke-sessions')
      toast('All active sessions revoked.', 'info')
      await logout()
    } catch (err) {
      toast(getErrorMessage(err, 'Failed to revoke sessions'), 'error')
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Account & Security</h1>
        <p className="text-sm text-[#A1A1AA]">Manage your credentials and active sessions</p>
      </div>

      <Card className="p-6 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F5B82E]/15 border border-[#F5B82E]/30 text-[#F5B82E] flex items-center justify-center font-bold text-lg">
            {admin?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-base font-semibold">{admin?.name}</h2>
            <p className="text-xs text-[#A1A1AA]">{admin?.email}</p>
          </div>
        </div>
        <div className="pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-[#A1A1AA]">Role:</span>{' '}
            <span className="font-semibold text-[#F5B82E] inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> {admin?.isOwner ? 'Owner' : 'Staff'}
            </span>
          </div>
          <div>
            <span className="text-[#A1A1AA]">Last Login:</span>{' '}
            <span>{formatDateTime(admin?.last_login_at)}</span>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold flex items-center gap-2 mb-4">
          <KeyRound className="w-4 h-4 text-[#F5B82E]" /> Change Password
        </h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">New Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </Card>

      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold">Revoke All Active Sessions</h3>
          <p className="text-xs text-[#A1A1AA]">Immediately signs out all devices using your account.</p>
        </div>
        <button
          type="button"
          onClick={handleRevokeAll}
          className="px-4 py-2 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/30 text-xs font-semibold flex items-center gap-2 cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" /> Revoke Sessions
        </button>
      </Card>
    </div>
  )
}
