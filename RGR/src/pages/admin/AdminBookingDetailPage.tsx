import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle, XCircle, Clock, Calendar, Phone, Mail,
  Camera, AlertTriangle, Send, Shield, User, FileText,
  Copy, Check, MessageSquare, RefreshCw
} from 'lucide-react'
import axios from 'axios'
import { cn, formatDate, formatTime } from '../../lib/utils'

interface BookingDetail {
  id: number
  reference: string
  bookingCode: string | null
  customerName: string
  customerPhone: string
  customerEmail?: string
  alternatePhone?: string
  address?: string
  cameraModel: string
  lens?: string
  accessories?: string[] | string
  batteryCount?: string | number
  bookingDate: string
  bookingTime: string
  returnDate: string
  returnTime: string
  shootType?: string
  shootLocation?: string
  idProofType?: string
  idProofNumber?: string
  idProofFile?: string
  status: 'pending' | 'confirmed' | 'rejected'
  adminNotes?: string
  rejectionReason?: string
  createdAt: string
  conflicts?: Array<{
    id: number
    reference: string
    customerName: string
    bookingDate: string
    returnDate: string
    status: string
  }>
}

export default function AdminBookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  // Action modals
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [adminNotes, setAdminNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let ignore = false
    const load = async () => {
      try {
        const res = await axios.get(`/api/admin/bookings/${id}`, { withCredentials: true })
        if (!ignore) {
          setBooking(res.data.booking)
        }
      } catch {
        if (!ignore) {
          setError('Failed to load booking details')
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
  }, [id])

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleApprove = async () => {
    if (!booking) return
    setActionLoading(true)
    try {
      const res = await axios.post(
        `/api/admin/bookings/${booking.id}/approve`,
        { adminNotes },
        { withCredentials: true }
      )
      setBooking(res.data.booking)
      setShowApproveModal(false)
      setNotifyStatus(res.data.whatsappStatus || 'Approval confirmed. WhatsApp notification sent.')
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error approving booking')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!booking) return
    if (!rejectionReason.trim()) {
      alert('Please provide a reason for rejection')
      return
    }
    setActionLoading(true)
    try {
      const res = await axios.post(
        `/api/admin/bookings/${booking.id}/reject`,
        { rejectionReason },
        { withCredentials: true }
      )
      setBooking(res.data.booking)
      setShowRejectModal(false)
      setNotifyStatus(res.data.whatsappStatus || 'Booking rejected. WhatsApp notification sent.')
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error rejecting booking')
    } finally {
      setActionLoading(false)
    }
  }

  const handleResendNotification = async () => {
    if (!booking) return
    setActionLoading(true)
    try {
      const res = await axios.post(
        `/api/admin/bookings/${booking.id}/resend-notification`,
        {},
        { withCredentials: true }
      )
      setNotifyStatus(res.data.message || 'Notification resent successfully!')
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to resend notification')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="animate-spin text-[#F5B82E]" size={32} />
          <p className="text-[#A1A1A1] text-sm font-medium">Loading booking...</p>
        </div>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-[#111111] p-8 flex flex-col items-center justify-center text-center">
        <AlertTriangle className="text-red-500 mb-4" size={48} />
        <h2 className="text-white text-xl font-bold mb-2">Booking Not Found</h2>
        <p className="text-[#747474] mb-6">{error || 'Could not find booking with ID: ' + id}</p>
        <Link to="/admin/bookings" className="btn-secondary">
          <ArrowLeft size={16} /> Back to Bookings
        </Link>
      </div>
    )
  }

  const parsedAccessories = Array.isArray(booking.accessories)
    ? booking.accessories
    : typeof booking.accessories === 'string'
      ? booking.accessories.split(',').map(s => s.trim()).filter(Boolean)
      : []

  return (
    <div className="min-h-screen bg-[#111111] pb-16">
      {/* Top Header */}
      <div className="sticky top-0 z-40 bg-[#111111]/90 backdrop-blur border-b border-[#1E1E1E] px-4 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/admin/bookings" className="text-[#747474] hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-white font-bold text-lg">Booking Detail</h1>
              <span className="text-xs text-[#747474] font-mono">#{booking.reference}</span>
            </div>
            <p className="text-[#747474] text-xs">Booking details & management</p>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5',
              booking.status === 'confirmed' && 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
              booking.status === 'pending' && 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
              booking.status === 'rejected' && 'bg-red-500/10 text-red-400 border border-red-500/20'
            )}
          >
            {booking.status === 'confirmed' && <CheckCircle size={14} />}
            {booking.status === 'pending' && <Clock size={14} />}
            {booking.status === 'rejected' && <XCircle size={14} />}
            {booking.status.toUpperCase()}
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 lg:px-8 pt-6">
        {/* Alerts / Notices */}
        {notifyStatus && (
          <div className="mb-6 p-4 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/30 text-[#F5B82E] text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare size={16} />
              <span>{notifyStatus}</span>
            </div>
            <button onClick={() => setNotifyStatus(null)} className="text-xs underline hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {/* Conflict Warning if any */}
        {booking.conflicts && booking.conflicts.length > 0 && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300">
            <div className="flex items-center gap-2 font-semibold text-red-400 mb-2">
              <AlertTriangle size={18} />
              <span>Potential Booking Conflicts Detected</span>
            </div>
            <p className="text-xs mb-3 text-red-300/80">
              The following confirmed bookings also reserve the same camera model during overlapping dates:
            </p>
            <div className="space-y-1">
              {booking.conflicts.map(c => (
                <div key={c.id} className="text-xs bg-red-900/30 p-2 rounded flex justify-between">
                  <span>Ref: {c.reference} — {c.customerName}</span>
                  <span>{formatDate(c.bookingDate)} to {formatDate(c.returnDate)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Approved Booking Code banner */}
            {booking.bookingCode && (
              <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/50 to-[#161616] border border-emerald-500/30 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
                    Official Booking Code
                  </div>
                  <div className="text-2xl font-mono font-bold text-white tracking-widest">
                    {booking.bookingCode}
                  </div>
                  <p className="text-xs text-[#8A8A8A] mt-1">Customer presents this code during equipment pickup</p>
                </div>
                <button
                  onClick={() => copyText(booking.bookingCode!)}
                  className="p-2.5 rounded-xl bg-[#202020] hover:bg-[#2A2A2A] text-white transition-colors"
                  title="Copy Code"
                >
                  {copied ? <Check size={18} className="text-emerald-400" /> : <Copy size={18} />}
                </button>
              </div>
            )}

            {/* Equipment Requested */}
            <div className="bg-[#161616] border border-[#222222] rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-[#8A8A8A] uppercase tracking-wider mb-4 flex items-center gap-2">
                <Camera size={16} className="text-[#F5B82E]" />
                Equipment Details
              </h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-[#222222]">
                  <span className="text-[#8A8A8A] text-sm">Camera Model</span>
                  <span className="text-white font-bold text-base">{booking.cameraModel}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-[#222222]">
                  <span className="text-[#8A8A8A] text-sm">Lens Option</span>
                  <span className="text-white text-sm font-medium">{booking.lens || 'Default Kit Lens'}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-[#222222]">
                  <span className="text-[#8A8A8A] text-sm">Battery Count</span>
                  <span className="text-white text-sm font-medium">{booking.batteryCount || '1 (Standard)'}</span>
                </div>
                <div>
                  <span className="text-[#8A8A8A] text-sm block mb-2">Additional Accessories</span>
                  {parsedAccessories.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {parsedAccessories.map((acc, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg bg-[#222222] text-[#E0E0E0] text-xs font-medium">
                          {acc}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-[#555555]">No additional accessories selected</span>
                  )}
                </div>
              </div>
            </div>

            {/* Rental Schedule */}
            <div className="bg-[#161616] border border-[#222222] rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-[#8A8A8A] uppercase tracking-wider mb-4 flex items-center gap-2">
                <Calendar size={16} className="text-[#F5B82E]" />
                Rental Schedule
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#1C1C1C] border border-[#262626]">
                  <div className="text-xs text-[#8A8A8A] uppercase font-semibold mb-1">Pickup</div>
                  <div className="text-white font-bold text-lg">{formatDate(booking.bookingDate)}</div>
                  <div className="text-[#F5B82E] text-xs font-medium mt-1">Time: {formatTime(booking.bookingTime)}</div>
                </div>
                <div className="p-4 rounded-xl bg-[#1C1C1C] border border-[#262626]">
                  <div className="text-xs text-[#8A8A8A] uppercase font-semibold mb-1">Return</div>
                  <div className="text-white font-bold text-lg">{formatDate(booking.returnDate)}</div>
                  <div className="text-[#F5B82E] text-xs font-medium mt-1">Time: {formatTime(booking.returnTime)}</div>
                </div>
              </div>
              {booking.shootType && (
                <div className="mt-4 pt-4 border-t border-[#222222] flex justify-between text-sm">
                  <span className="text-[#8A8A8A]">Shoot Type:</span>
                  <span className="text-white font-medium">{booking.shootType}</span>
                </div>
              )}
              {booking.shootLocation && (
                <div className="mt-2 flex justify-between text-sm">
                  <span className="text-[#8A8A8A]">Location:</span>
                  <span className="text-white font-medium">{booking.shootLocation}</span>
                </div>
              )}
            </div>

            {/* Customer Details */}
            <div className="bg-[#161616] border border-[#222222] rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-[#8A8A8A] uppercase tracking-wider mb-4 flex items-center gap-2">
                <User size={16} className="text-[#F5B82E]" />
                Customer Information
              </h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#222222]">
                  <span className="text-xs text-[#8A8A8A]">Customer Name</span>
                  <span className="text-sm text-white font-semibold">{booking.customerName}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-[#222222]">
                  <span className="text-xs text-[#8A8A8A]">Primary Phone</span>
                  <a
                    href={`tel:${booking.customerPhone}`}
                    className="text-sm text-[#F5B82E] hover:underline flex items-center gap-1 font-mono"
                  >
                    <Phone size={13} /> {booking.customerPhone}
                  </a>
                </div>
                {booking.alternatePhone && (
                  <div className="flex items-center justify-between pb-2 border-b border-[#222222]">
                    <span className="text-xs text-[#8A8A8A]">Alternate Phone</span>
                    <a
                      href={`tel:${booking.alternatePhone}`}
                      className="text-sm text-[#A1A1A1] hover:underline flex items-center gap-1 font-mono"
                    >
                      <Phone size={13} /> {booking.alternatePhone}
                    </a>
                  </div>
                )}
                {booking.customerEmail && (
                  <div className="flex items-center justify-between pb-2 border-b border-[#222222]">
                    <span className="text-xs text-[#8A8A8A]">Email</span>
                    <a
                      href={`mailto:${booking.customerEmail}`}
                      className="text-sm text-[#A1A1A1] hover:underline flex items-center gap-1"
                    >
                      <Mail size={13} /> {booking.customerEmail}
                    </a>
                  </div>
                )}
                {booking.address && (
                  <div className="pt-1">
                    <span className="text-xs text-[#8A8A8A] block mb-1">Address</span>
                    <p className="text-sm text-[#D1D1D1] bg-[#1C1C1C] p-3 rounded-xl border border-[#262626]">
                      {booking.address}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Verification Documents */}
            <div className="bg-[#161616] border border-[#222222] rounded-2xl p-6">
              <h2 className="text-sm font-semibold text-[#8A8A8A] uppercase tracking-wider mb-4 flex items-center gap-2">
                <Shield size={16} className="text-[#F5B82E]" />
                Identity Verification
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-[#1C1C1C] rounded-xl border border-[#262626]">
                  <div className="text-xs text-[#8A8A8A]">ID Proof Type</div>
                  <div className="text-white text-sm font-medium mt-1">{booking.idProofType || 'Aadhaar / Voter ID'}</div>
                </div>
                <div className="p-3 bg-[#1C1C1C] rounded-xl border border-[#262626]">
                  <div className="text-xs text-[#8A8A8A]">ID Proof Number</div>
                  <div className="text-white text-sm font-mono mt-1">{booking.idProofNumber || 'Submitted in original form'}</div>
                </div>
              </div>
              {booking.idProofFile && (
                <div className="mt-4">
                  <a
                    href={booking.idProofFile}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs text-[#F5B82E] hover:underline"
                  >
                    <FileText size={14} /> View Attached ID Document
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Right Col: Actions & Admin Panel */}
          <div className="space-y-6">
            {/* Quick Actions Card */}
            <div className="bg-[#161616] border border-[#222222] rounded-2xl p-6 sticky top-24">
              <h2 className="text-base font-bold text-white mb-4">Actions</h2>

              {booking.status === 'pending' && (
                <div className="space-y-3">
                  <button
                    onClick={() => setShowApproveModal(true)}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 transition-colors"
                  >
                    <CheckCircle size={18} />
                    Approve & Issue Code
                  </button>
                  <button
                    onClick={() => setShowRejectModal(true)}
                    className="w-full py-3 px-4 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <XCircle size={18} />
                    Reject Request
                  </button>
                </div>
              )}

              {booking.status === 'confirmed' && (
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-950/30 border border-emerald-500/20 rounded-xl text-xs text-emerald-300">
                    This booking has been approved. Unique code has been generated.
                  </div>
                  <button
                    onClick={handleResendNotification}
                    disabled={actionLoading}
                    className="w-full py-3 px-4 rounded-xl bg-[#242424] hover:bg-[#2C2C2C] text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Send size={16} className="text-[#25D366]" />
                    Resend WhatsApp Alert
                  </button>
                  <a
                    href={`https://wa.me/91${booking.customerPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      `Hello ${booking.customerName}, your RGR Camera Rental booking #${booking.reference} is CONFIRMED! Your Booking Code is: ${booking.bookingCode}. Pickup: ${formatDate(booking.bookingDate)} at ${formatTime(booking.bookingTime)}. Please bring original ID proof.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-[#25D366]/20 hover:bg-[#25D366]/30 text-[#25D366] border border-[#25D366]/30 font-medium text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageSquare size={14} />
                    Direct WhatsApp Chat
                  </a>
                </div>
              )}

              {booking.status === 'rejected' && (
                <div className="space-y-3">
                  <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl text-xs text-red-300">
                    <span className="font-semibold block mb-1">Reason for Rejection:</span>
                    {booking.rejectionReason || 'No reason specified'}
                  </div>
                  <button
                    onClick={() => setShowApproveModal(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#242424] hover:bg-[#2C2C2C] text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    Re-open & Approve
                  </button>
                </div>
              )}

              {/* Booking Metadata */}
              <div className="mt-6 pt-6 border-t border-[#222222] space-y-2 text-xs text-[#747474]">
                <div className="flex justify-between">
                  <span>Created At:</span>
                  <span className="text-[#A1A1A1]">{formatDate(booking.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tracking Ref:</span>
                  <span className="text-[#A1A1A1] font-mono">{booking.reference}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Approve Modal */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <CheckCircle size={24} />
              <h3 className="text-lg font-bold text-white">Approve Booking</h3>
            </div>
            <p className="text-xs text-[#A1A1A1]">
              This will approve booking for <strong>{booking.customerName}</strong> ({booking.cameraModel}),
              generate a unique verification pickup code, and send a WhatsApp confirmation message.
            </p>

            <div>
              <label className="text-xs text-[#8A8A8A] block mb-1.5 font-medium">
                Admin Notes (Optional)
              </label>
              <textarea
                value={adminNotes}
                onChange={e => setAdminNotes(e.target.value)}
                rows={3}
                placeholder="e.g., Customer verified via call. Deposit agreed."
                className="w-full bg-[#141414] border border-[#2A2A2A] rounded-xl p-3 text-white text-xs placeholder-[#555555] focus:outline-none focus:border-[#F5B82E]"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowApproveModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#262626] hover:bg-[#333333] text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {actionLoading ? <RefreshCw size={14} className="animate-spin" /> : 'Confirm & Send Code'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1A1A] border border-[#2E2E2E] rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <XCircle size={24} />
              <h3 className="text-lg font-bold text-white">Reject Booking</h3>
            </div>
            <p className="text-xs text-[#A1A1A1]">
              Please state why this booking request is being rejected. This reason will be communicated to the customer.
            </p>

            <div>
              <label className="text-xs text-[#8A8A8A] block mb-1.5 font-medium">Quick Reasons</label>
              <div className="grid grid-cols-1 gap-1.5 mb-3">
                {[
                  'Camera unavailable on requested dates',
                  'Incomplete or invalid ID verification',
                  'Duplicate booking request',
                  'Customer unreachable on phone',
                ].map(reason => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectionReason(reason)}
                    className={cn(
                      'text-left text-xs p-2 rounded-lg border transition-colors',
                      rejectionReason === reason
                        ? 'bg-red-950/40 border-red-500/50 text-red-200'
                        : 'bg-[#141414] border-[#262626] text-[#A1A1A1] hover:border-[#3A3A3A]'
                    )}
                  >
                    {reason}
                  </button>
                ))}
              </div>

              <label className="text-xs text-[#8A8A8A] block mb-1.5 font-medium">
                Custom Rejection Message *
              </label>
              <textarea
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                rows={3}
                placeholder="Enter detailed reason here..."
                className="w-full bg-[#141414] border border-[#2A2A2A] rounded-xl p-3 text-white text-xs placeholder-[#555555] focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowRejectModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#262626] hover:bg-[#333333] text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {actionLoading ? <RefreshCw size={14} className="animate-spin" /> : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
