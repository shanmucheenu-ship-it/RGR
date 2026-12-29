import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Send, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { formatDateTime } from '../lib/format'
import { useToast } from '../context/ToastContext'
import { Card, ConfirmDialog, EmptyState, Skeleton, StatusBadge } from '../components/ui'

export default function NotificationsPage() {
  const { toast } = useToast()
  const qc = useQueryClient()
  const [selectedRecipient, setSelectedRecipient] = useState<any | null>(null)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  const query = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: async () => (await api.get('/admin/notifications')).data,
  })

  const logs = query.data?.notifications || []
  const config = query.data?.config

  const sendToCustomer = async () => {
    if (!selectedRecipient || !message.trim()) return
    setSending(true)
    try {
      await api.post('/admin/notifications/test', {
        phone: selectedRecipient.phone,
        customerName: selectedRecipient.customerName,
        bookingId: selectedRecipient.bookingId,
        bookingReference: selectedRecipient.bookingReference,
        message: message.trim(),
      })
      toast(`Message sent to ${selectedRecipient.customerName || selectedRecipient.phone}`, 'success')
      setSelectedRecipient(null)
      setMessage('')
      qc.invalidateQueries({ queryKey: ['admin-notifications'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setSending(false)
    }
  }

  const retry = async (id: number) => {
    try {
      await api.post(`/admin/notifications/${id}/retry`)
      toast('Retry triggered', 'success')
      qc.invalidateQueries({ queryKey: ['admin-notifications'] })
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications & WhatsApp Logs</h1>
          <p className="text-sm text-[#A1A1AA]">
            Track delivery status, retry failed messages & send custom messages to customers
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111113] border border-white/10 text-xs">
          {config?.isConfigured ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
              <span>WhatsApp Business API Connected</span>
            </>
          ) : (
            <>
              <AlertCircle className="w-4 h-4 text-[#F59E0B]" />
              <span>Mock / Log Mode (Configure WHATSAPP_TOKEN for live delivery)</span>
            </>
          )}
        </div>
      </div>

      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-6 h-6" />}
            title="No notification logs"
            description="Automated booking confirmations and customer messages will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#18181B] text-xs uppercase text-[#A1A1AA] border-b border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Preview</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {logs.map((n: any) => (
                  <tr key={n.id} className="hover:bg-[#18181B]/60 text-xs">
                    <td className="px-4 py-3 text-[#A1A1AA] whitespace-nowrap">{formatDateTime(n.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{n.customerName || 'Customer'}</div>
                      <div className="text-[#A1A1AA]">{n.phone}</div>
                    </td>
                    <td className="px-4 py-3 capitalize">{String(n.type).replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 max-w-xs truncate text-[#A1A1AA]">{n.messagePreview}</td>
                    <td className="px-4 py-3"><StatusBadge status={n.status === 'failed' ? 'rejected' : 'verified'} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {n.status === 'failed' && (
                          <button
                            type="button"
                            onClick={() => retry(n.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#18181B] border border-white/10 hover:text-[#F5B82E] cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" /> Retry
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRecipient(n)
                            setMessage('')
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] font-semibold cursor-pointer"
                        >
                          <Send className="w-3 h-3" /> Send
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(selectedRecipient)}
        title={`Send Message to ${selectedRecipient?.customerName || 'Customer'}`}
        description={`WhatsApp / Alert to ${selectedRecipient?.phone || ''}${selectedRecipient?.bookingReference ? ` (${selectedRecipient.bookingReference})` : ''}`}
        confirmLabel="Send Message"
        loading={sending}
        onCancel={() => {
          setSelectedRecipient(null)
          setMessage('')
        }}
        onConfirm={sendToCustomer}
      >
        <textarea
          rows={4}
          autoFocus
          placeholder="Type your message to this customer..."
          value={message}
          onChange={e => setMessage(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181B] border border-white/10 text-sm focus:outline-none focus:border-[#F5B82E]"
        />
      </ConfirmDialog>
    </div>
  )
}
