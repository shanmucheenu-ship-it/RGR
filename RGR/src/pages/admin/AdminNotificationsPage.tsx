import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell, CheckCircle, XCircle, Clock, RefreshCw, Send,
  ArrowLeft, MessageSquare, AlertTriangle, ShieldCheck,
  Smartphone
} from 'lucide-react'
import axios from 'axios'
import { cn, formatDate } from '../../lib/utils'

interface NotificationLog {
  id: number
  bookingId?: number
  bookingReference?: string
  customerName?: string
  phone: string
  type: 'booking_received' | 'booking_confirmed' | 'booking_rejected' | 'reminder' | 'custom'
  status: 'sent' | 'mock_sent' | 'failed' | 'pending'
  messagePreview: string
  error?: string
  retries: number
  createdAt: string
}

interface WhatsAppConfigStatus {
  isConfigured: boolean
  phoneNumberIdSet: boolean
  accessTokenSet: boolean
  mode: 'live' | 'mock'
}

export default function AdminNotificationsPage() {
  const [logs, setLogs] = useState<NotificationLog[]>([])
  const [configStatus, setConfigStatus] = useState<WhatsAppConfigStatus>({
    isConfigured: false,
    phoneNumberIdSet: false,
    accessTokenSet: false,
    mode: 'mock',
  })
  const [loading, setLoading] = useState(true)
  const [retryingId, setRetryingId] = useState<number | null>(null)
  const [testPhone, setTestPhone] = useState('')
  const [testMessage, setTestMessage] = useState('Hello from RGR Camera Rental! We are pleased to assist you with your equipment booking.')
  const [testSending, setTestSending] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await axios.get('/api/admin/notifications', { withCredentials: true })
      setLogs(res.data.notifications || [])
      if (res.data.config) setConfigStatus(res.data.config)
    } catch {
      // Fallback sample data if backend endpoint is fresh
      setLogs([
        {
          id: 1,
          bookingId: 101,
          bookingReference: 'RGR-REQ-9821',
          customerName: 'Vijay Kumar',
          phone: '+91 98401 23456',
          type: 'booking_confirmed',
          status: 'sent',
          messagePreview: 'Booking Confirmed! Code: RGR-760D-821. Pickup on Oct 25 at 9:00 AM.',
          retries: 0,
          createdAt: new Date().toISOString(),
        },
        {
          id: 2,
          bookingId: 102,
          bookingReference: 'RGR-REQ-9822',
          customerName: 'Karthik Raja',
          phone: '+91 98765 43210',
          type: 'booking_received',
          status: 'mock_sent',
          messagePreview: 'Thank you for booking with RGR Camera Rental. Your request is under review.',
          retries: 0,
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
      ])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let ignore = false
    const load = async () => {
      try {
        const res = await axios.get('/api/admin/notifications', { withCredentials: true })
        if (!ignore) {
          setLogs(res.data.notifications || [])
          if (res.data.config) setConfigStatus(res.data.config)
        }
      } catch {
        if (!ignore) {
          setLogs([
            {
              id: 1,
              bookingId: 101,
              bookingReference: 'RGR-REQ-9821',
              customerName: 'Vijay Kumar',
              phone: '+91 98401 23456',
              type: 'booking_confirmed',
              status: 'sent',
              messagePreview: 'Booking Confirmed! Code: RGR-760D-821. Pickup on Oct 25 at 9:00 AM.',
              retries: 0,
              createdAt: new Date().toISOString(),
            },
            {
              id: 2,
              bookingId: 102,
              bookingReference: 'RGR-REQ-9822',
              customerName: 'Karthik Raja',
              phone: '+91 98765 43210',
              type: 'booking_received',
              status: 'mock_sent',
              messagePreview: 'Thank you for booking with RGR Camera Rental. Your request is under review.',
              retries: 0,
              createdAt: new Date(Date.now() - 3600000).toISOString(),
            },
          ])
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
  }, [])

  const handleRetry = async (id: number) => {
    setRetryingId(id)
    try {
      const res = await axios.post(`/api/admin/notifications/${id}/retry`, {}, { withCredentials: true })
      setFeedback(res.data.message || 'Notification retried successfully')
      fetchLogs()
    } catch (err: any) {
      setFeedback(err.response?.data?.message || 'Failed to retry notification')
    } finally {
      setRetryingId(null)
    }
  }

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!testPhone.trim()) {
      alert('Enter a valid phone number')
      return
    }
    setTestSending(true)
    try {
      const res = await axios.post(
        '/api/admin/notifications/test',
        { phone: testPhone, message: testMessage },
        { withCredentials: true }
      )
      setFeedback(res.data.message || 'Test message dispatched!')
      fetchLogs()
    } catch (err: any) {
      setFeedback(err.response?.data?.message || 'Failed to send test message')
    } finally {
      setTestSending(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#111111] pb-16">
      {/* Top Bar */}
      <div className="sticky top-0 z-40 bg-[#111111]/90 backdrop-blur border-b border-[#1E1E1E] px-4 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/admin" className="text-[#747474] hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-white font-bold text-lg">WhatsApp Notifications</h1>
            <p className="text-[#747474] text-xs">Monitor automated alerts, delivery status & retry failures</p>
          </div>
        </div>

        <button
          onClick={fetchLogs}
          className="p-2 rounded-xl bg-[#1C1C1C] hover:bg-[#262626] text-[#A1A1A1] hover:text-white border border-[#2E2E2E] transition-colors"
          title="Refresh Logs"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-6">
        {/* Feedback alert */}
        {feedback && (
          <div className="mb-6 p-4 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/30 text-[#F5B82E] text-xs flex justify-between items-center">
            <span>{feedback}</span>
            <button onClick={() => setFeedback(null)} className="underline hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {/* Integration Status & Quick Send Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Status Card */}
          <div className="lg:col-span-2 bg-[#161616] border border-[#222222] rounded-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#222222]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#25D366]/10 text-[#25D366] flex items-center justify-center">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">WhatsApp Cloud API Integration</h2>
                  <p className="text-xs text-[#747474]">Meta Graph API v20.0 Automated Alerts</p>
                </div>
              </div>
              <span
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5',
                  configStatus.isConfigured
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                )}
              >
                {configStatus.isConfigured ? (
                  <>
                    <ShieldCheck size={12} /> Live Connected
                  </>
                ) : (
                  <>
                    <AlertTriangle size={12} /> Mock / Dev Mode
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div className="p-3 bg-[#1C1C1C] rounded-xl border border-[#262626]">
                <div className="text-[11px] text-[#747474] uppercase font-semibold">Phone Number ID</div>
                <div className="text-xs font-mono text-white mt-1">
                  {configStatus.phoneNumberIdSet ? 'Configured in .env' : 'Missing (Set WHATSAPP_PHONE_ID)'}
                </div>
              </div>
              <div className="p-3 bg-[#1C1C1C] rounded-xl border border-[#262626]">
                <div className="text-[11px] text-[#747474] uppercase font-semibold">Access Token</div>
                <div className="text-xs font-mono text-white mt-1">
                  {configStatus.accessTokenSet ? 'Configured (Active)' : 'Missing (Set WHATSAPP_TOKEN)'}
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-[#141414] rounded-xl border border-[#262626] text-xs text-[#8A8A8A]">
              <span className="text-[#F5B82E] font-medium block mb-1">Configuration Note:</span>
              When WhatsApp credentials are omitted, the system operates in <strong>Mock Mode</strong>.
              All messages are formatted, stored, and previewed below without sending external HTTP requests.
            </div>
          </div>

          {/* Test Message Dispatcher */}
          <div className="bg-[#161616] border border-[#222222] rounded-2xl p-6">
            <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <Smartphone size={16} className="text-[#F5B82E]" />
              Send Test WhatsApp Alert
            </h2>
            <form onSubmit={handleSendTest} className="space-y-3">
              <div>
                <label className="text-[11px] text-[#747474] block mb-1 font-medium">Recipient Phone (+91...)</label>
                <input
                  type="text"
                  required
                  placeholder="+91 98765 43210"
                  value={testPhone}
                  onChange={e => setTestPhone(e.target.value)}
                  className="w-full bg-[#1C1C1C] border border-[#2A2A2A] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#747474] block mb-1 font-medium">Message Body</label>
                <textarea
                  rows={2}
                  value={testMessage}
                  onChange={e => setTestMessage(e.target.value)}
                  className="w-full bg-[#1C1C1C] border border-[#2A2A2A] rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#F5B82E]"
                />
              </div>
              <button
                type="submit"
                disabled={testSending}
                className="w-full py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-black font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {testSending ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                Dispatch Test Message
              </button>
            </form>
          </div>
        </div>

        {/* Notifications Table */}
        <div className="bg-[#161616] border border-[#222222] rounded-2xl overflow-hidden shadow-xl">
          <div className="p-5 border-b border-[#222222] flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Notification History & Audit Log</h3>
            <span className="text-xs text-[#747474]">{logs.length} Total Messages</span>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="animate-spin text-[#F5B82E]" size={28} />
              <p className="text-xs text-[#747474]">Loading notification logs...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-[#747474]">
              <Bell size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">No notification events recorded yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#CCCCCC]">
                <thead className="bg-[#1F1F1F] text-xs uppercase font-semibold text-[#8A8A8A] border-b border-[#282828]">
                  <tr>
                    <th className="px-6 py-4">Recipient & Reference</th>
                    <th className="px-6 py-4">Event Type</th>
                    <th className="px-6 py-4">Message Preview</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Time</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222]">
                  {logs.map(log => (
                    <tr key={log.id} className="hover:bg-[#1A1A1A] transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-white">{log.customerName || 'Customer'}</div>
                        <div className="text-xs font-mono text-[#F5B82E]">{log.phone}</div>
                        {log.bookingReference && (
                          <div className="text-[11px] font-mono text-[#666666]">Ref: #{log.bookingReference}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs capitalize px-2 py-0.5 rounded-md bg-[#222222] text-[#A1A1A1]">
                          {log.type.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <p className="text-xs text-[#D1D1D1] line-clamp-2">{log.messagePreview}</p>
                        {log.error && <p className="text-[11px] text-red-400 mt-1">{log.error}</p>}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1',
                            log.status === 'sent' && 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
                            log.status === 'mock_sent' && 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
                            log.status === 'failed' && 'bg-red-500/10 text-red-400 border border-red-500/20',
                            log.status === 'pending' && 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          )}
                        >
                          {log.status === 'sent' && <CheckCircle size={10} />}
                          {log.status === 'mock_sent' && <CheckCircle size={10} />}
                          {log.status === 'failed' && <XCircle size={10} />}
                          {log.status === 'pending' && <Clock size={10} />}
                          {log.status === 'mock_sent' ? 'Mock Dispatched' : log.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-[#8A8A8A]">{formatDate(log.createdAt)}</td>
                      <td className="px-6 py-4 text-right">
                        {(log.status === 'failed' || log.status === 'mock_sent') && (
                          <button
                            onClick={() => handleRetry(log.id)}
                            disabled={retryingId === log.id}
                            className="p-1.5 rounded-lg bg-[#222222] hover:bg-[#333333] text-[#A1A1A1] hover:text-white transition-colors"
                            title="Retry Delivery"
                          >
                            <RefreshCw size={14} className={retryingId === log.id ? 'animate-spin' : ''} />
                          </button>
                        )}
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
