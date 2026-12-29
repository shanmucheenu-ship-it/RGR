import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  KeyRound,
  RotateCcw,
  FileDown,
  AlertTriangle,
  Send,
  CalendarClock,
  IndianRupee,
} from 'lucide-react'
import { api, getErrorMessage } from '../lib/api'
import { formatDateTime, formatINR } from '../lib/format'
import { generateBookingPdf, DocumentKind } from '../lib/pdf'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { Card, ConfirmDialog, Skeleton, StatusBadge } from '../components/ui'

export default function BookingDetailPage() {
  const { id } = useParams()
  const { toast } = useToast()
  const { admin } = useAuth()
  const qc = useQueryClient()

  const [busy, setBusy] = useState(false)
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [pickupOpen, setPickupOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [rescheduleOpen, setRescheduleOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)

  // Modal states
  const [adminNotes, setAdminNotes] = useState('')
  const [confirmedAmount, setConfirmedAmount] = useState('')
  const [securityDeposit, setSecurityDeposit] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')

  const [pickupCodeInput, setPickupCodeInput] = useState('')
  const [assignedUnitId, setAssignedUnitId] = useState('')
  const [conditionNotes, setConditionNotes] = useState('')
  const [handoverChecks, setHandoverChecks] = useState({
    cameraBody: true,
    lensClean: true,
    batteryCharged: true,
    idVerified: true,
  })

  const [lateFee, setLateFee] = useState('0')
  const [damageFee, setDamageFee] = useState('0')
  const [missingItemsFee, setMissingItemsFee] = useState('0')
  const [markUnitDamaged, setMarkUnitDamaged] = useState(false)

  const [newBookingDate, setNewBookingDate] = useState('')
  const [newReturnDate, setNewReturnDate] = useState('')

  const [payType, setPayType] = useState('balance')
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('upi')
  const [payRef, setPayRef] = useState('')

  const query = useQuery({
    queryKey: ['admin-booking', id],
    queryFn: async () => (await api.get(`/admin/bookings/${id}`)).data,
  })

  const b = query.data?.booking

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-booking', id] })
    qc.invalidateQueries({ queryKey: ['admin-bookings'] })
    qc.invalidateQueries({ queryKey: ['admin-stats'] })
  }

  const runAction = async (fn: () => Promise<any>, successMsg: string, closeModal?: () => void) => {
    setBusy(true)
    try {
      await fn()
      toast(successMsg, 'success')
      closeModal?.()
      refresh()
    } catch (err) {
      toast(getErrorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (query.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!b) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-[#A1A1AA]">Booking not found.</p>
        <Link to="/bookings" className="text-sm text-[#F5B82E] hover:underline mt-2 inline-block">
          Back to Bookings
        </Link>
      </Card>
    )
  }

  const handleDownloadPdf = (kind: DocumentKind) => {
    generateBookingPdf(kind, {
      reference: b.reference,
      bookingCode: b.bookingCode,
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      customerEmail: b.customerEmail,
      address: b.address,
      cameraModel: b.cameraModel,
      lens: b.lens,
      accessories: b.accessories,
      quantity: b.quantity,
      bookingDate: b.bookingDate,
      bookingTime: b.bookingTime,
      returnDate: b.returnDate,
      returnTime: b.returnTime,
      rentalAmount: b.rentalAmount,
      paidAmount: b.paidAmount,
      securityDeposit: b.securityDeposit,
      refundedDepositAmount: b.refundedDepositAmount,
      lateFee: b.lateFee,
      damageFee: b.damageFee,
      missingItemsFee: b.missingItemsFee,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/bookings"
            className="p-2 rounded-xl bg-[#111113] border border-white/10 text-[#A1A1AA] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-bold font-mono text-[#F5B82E]">{b.reference}</h1>
              <StatusBadge status={b.status} />
              <StatusBadge status={b.paymentStatus} />
            </div>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Created {formatDateTime(b.createdAt)} {b.bookingCode ? `· Pickup Code: ${b.bookingCode}` : ''}
            </p>
          </div>
        </div>

        {/* Lifecycle Action Buttons */}
        <div className="flex flex-wrap gap-2">
          {b.status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setConfirmedAmount(String(b.rentalAmount || 0))
                  setSecurityDeposit(String(b.securityDeposit || 0))
                  setApproveOpen(true)
                }}
                className="px-3.5 py-2 rounded-xl bg-[#22C55E] hover:bg-green-600 text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve & Issue Code
              </button>
              <button
                type="button"
                onClick={() => setRejectOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 text-[#EF4444] border border-[#EF4444]/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </>
          )}

          {b.status === 'confirmed' && (
            <button
              type="button"
              onClick={() => {
                setPickupCodeInput(b.bookingCode || '')
                setPickupOpen(true)
              }}
              className="px-3.5 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" /> Confirm Pickup / Handover
            </button>
          )}

          {['picked_up', 'active', 'overdue'].includes(b.status) && (
            <button
              type="button"
              onClick={() => setReturnOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#22C55E] hover:bg-green-600 text-[#09090B] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Process Return
            </button>
          )}

          {['returned', 'refund_pending'].includes(b.status) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => api.post(`/admin/bookings/${id}/complete`), 'Booking marked completed')}
              className="px-3.5 py-2 rounded-xl bg-[#22C55E] text-[#09090B] text-xs font-semibold cursor-pointer"
            >
              Mark Completed
            </button>
          )}

          {['pending', 'confirmed'].includes(b.status) && (
            <button
              type="button"
              onClick={() => {
                setNewBookingDate(b.bookingDate)
                setNewReturnDate(b.returnDate)
                setRescheduleOpen(true)
              }}
              className="px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:border-white/25"
            >
              <CalendarClock className="w-3.5 h-3.5" /> Reschedule
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setPayAmount(String(Math.max(0, b.remainingBalance)))
              setPaymentOpen(true)
            }}
            className="px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:border-[#F5B82E]/50"
          >
            <IndianRupee className="w-3.5 h-3.5 text-[#F5B82E]" /> Record Payment
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction(
                () => api.post(`/admin/bookings/${id}/resend-notification`),
                'WhatsApp notification triggered'
              )
            }
            className="px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer hover:border-white/25"
          >
            <Send className="w-3.5 h-3.5" /> Resend Alert
          </button>
        </div>
      </div>

      {/* Bad Customer Warning Banner */}
      {b.customerProfile?.isBadCustomer && (
        <div className="rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/35 p-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-bold text-[#EF4444] text-sm">
                {b.customerProfile.isBlocked ? 'BLOCKED CUSTOMER ALERT' : 'BAD CUSTOMER WARNING'}
              </div>
              <p className="text-[#FAFAFA]/85 mt-0.5">
                This customer was previously marked as a bad/high-risk customer ({b.customerProfile.totalOrders} total order(s) in RGR).
                {b.customerProfile.notes ? ` Note: "${b.customerProfile.notes}"` : ''}
              </p>
            </div>
          </div>
          {b.customerProfile.id && (
            <Link
              to={`/customers/${b.customerProfile.id}`}
              className="px-3 py-1.5 rounded-lg bg-[#EF4444]/20 hover:bg-[#EF4444]/30 text-[#EF4444] text-xs font-semibold shrink-0"
            >
              View Profile
            </Link>
          )}
        </div>
      )}

      {/* Conflict Warning */}
      {b.conflicts?.length > 0 && (
        <div className="rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-semibold text-[#F59E0B]">Overlapping Confirmed Bookings Detected</div>
            <ul className="mt-1 space-y-1 text-[#FAFAFA]/80">
              {b.conflicts.map((c: any) => (
                <li key={c.id}>
                  {c.reference} · {c.customerName} ({c.bookingDate} to {c.returnDate})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Customer & Equipment */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-xs uppercase tracking-wider text-[#A1A1AA]">Customer Information</h2>
                <div className="flex items-center gap-1.5">
                  {b.customerProfile?.isRepeatCustomer ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5B82E]/15 text-[#F5B82E] border border-[#F5B82E]/30">
                      Repeat Customer ({b.customerProfile.totalOrders})
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-500/15 text-zinc-400 border border-zinc-500/25">
                      New Customer
                    </span>
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-base flex items-center gap-2">
                  <span>{b.customerName}</span>
                  {b.customerProfile?.id && (
                    <Link
                      to={`/customers/${b.customerProfile.id}`}
                      className="text-xs text-[#F5B82E] hover:underline font-normal"
                    >
                      Full History →
                    </Link>
                  )}
                </div>
                <div className="text-xs text-[#A1A1AA]">Phone: {b.customerPhone}</div>
                {b.alternatePhone && <div className="text-xs text-[#A1A1AA]">Alt Phone: {b.alternatePhone}</div>}
                {b.customerEmail && <div className="text-xs text-[#A1A1AA]">Email: {b.customerEmail}</div>}
                {b.address && <div className="text-xs text-[#A1A1AA]">Address: {b.address}</div>}
                {b.idProofType && (
                  <div className="text-xs text-[#F5B82E] pt-1">
                    ID Proof: {b.idProofType} ({b.idProofNumber || 'On arrival'})
                  </div>
                )}
                {b.customerProfile?.id && (
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () =>
                            api.patch(`/admin/customers/${b.customerProfile.id}/status`, {
                              isFlagged: !b.customerProfile.isFlagged,
                            }),
                          b.customerProfile.isFlagged
                            ? 'Cleared Bad Customer flag'
                            : 'Marked as Bad Customer'
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        b.customerProfile.isFlagged
                          ? 'bg-zinc-800 border-white/10 text-[#A1A1AA] hover:text-white'
                          : 'bg-[#EF4444]/15 border-[#EF4444]/30 text-[#EF4444] hover:bg-[#EF4444]/25'
                      }`}
                    >
                      {b.customerProfile.isFlagged ? 'Clear Bad Customer Flag' : 'Mark as Bad Customer'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-xs uppercase tracking-wider text-[#A1A1AA] mb-3">Equipment & Schedule</h2>
              <div className="space-y-1.5">
                <div className="font-semibold text-base">{b.cameraModel} (x{b.quantity})</div>
                <div className="text-xs text-[#A1A1AA]">Lens: {b.lens}</div>
                <div className="text-xs text-[#A1A1AA]">Batteries: {b.batteryCount}</div>
                {b.accessories?.length > 0 && (
                  <div className="text-xs text-[#A1A1AA]">Extras: {b.accessories.join(', ')}</div>
                )}
                <div className="pt-2 text-xs">
                  <div>Pickup: <span className="text-[#FAFAFA] font-medium">{b.bookingDate} {b.bookingTime}</span></div>
                  <div>Return: <span className="text-[#FAFAFA] font-medium">{b.returnDate} {b.returnTime}</span></div>
                </div>
              </div>
            </div>
          </Card>

          {/* Financial Breakdown & PDF Documents */}
          <Card className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Financials & Printable A4 PDFs</h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['INVOICE', 'Invoice'],
                    ['HANDOVER_SLIP', 'Handover Slip'],
                    ['RETURN_RECEIPT', 'Return Receipt'],
                    ['DEPOSIT_REFUND', 'Deposit Refund'],
                  ] as [DocumentKind, string][]
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => handleDownloadPdf(kind)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#18181B] hover:bg-zinc-800 border border-white/10 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#F5B82E]" /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#18181B]">
                <div className="text-[#A1A1AA]">Rental Amount</div>
                <div className="text-base font-bold mt-1">{formatINR(b.rentalAmount)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#18181B]">
                <div className="text-[#A1A1AA]">Paid Amount</div>
                <div className="text-base font-bold text-[#22C55E] mt-1">{formatINR(b.paidAmount)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#18181B]">
                <div className="text-[#A1A1AA]">Balance Due</div>
                <div className="text-base font-bold text-[#F59E0B] mt-1">{formatINR(b.remainingBalance)}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#18181B]">
                <div className="text-[#A1A1AA]">Security Deposit</div>
                <div className="text-base font-bold text-[#3B82F6] mt-1">{formatINR(b.securityDeposit)}</div>
              </div>
            </div>

            {(b.lateFee > 0 || b.damageFee > 0 || b.missingItemsFee > 0) && (
              <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-xl p-3">
                Deductions — Late Fee: {formatINR(b.lateFee)} · Damage Fee: {formatINR(b.damageFee)} · Missing Items: {formatINR(b.missingItemsFee)}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Activity & Payments */}
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">
                Customer Order History ({b.customerProfile?.totalOrders ?? 1})
              </h2>
              {b.customerProfile?.id && (
                <Link to={`/customers/${b.customerProfile.id}`} className="text-xs text-[#F5B82E] hover:underline">
                  View All
                </Link>
              )}
            </div>
            {b.customerProfile?.orderHistory?.length > 0 ? (
              <ul className="space-y-2 text-xs max-h-56 overflow-y-auto">
                {b.customerProfile.orderHistory.map((ord: any) => (
                  <li key={ord.id}>
                    <Link
                      to={`/bookings/${ord.id}`}
                      className={`p-2.5 rounded-xl bg-[#18181B] flex items-center justify-between border ${
                        ord.id === b.id ? 'border-[#F5B82E]/40' : 'border-transparent hover:border-white/15'
                      }`}
                    >
                      <div>
                        <div className="font-mono font-semibold text-[#F5B82E]">{ord.reference}</div>
                        <div className="text-[#A1A1AA]">{ord.cameraModel} · {ord.bookingDate}</div>
                      </div>
                      <StatusBadge status={ord.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#A1A1AA]">First order in the system.</p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold mb-3">Payment Transactions</h2>
            {b.payments?.length > 0 ? (
              <ul className="space-y-2.5 text-xs">
                {b.payments.map((p: any) => (
                  <li key={p.id} className="p-2.5 rounded-xl bg-[#18181B] flex items-center justify-between">
                    <div>
                      <div className="font-medium capitalize">{p.type.replace('_', ' ')} · {p.method.toUpperCase()}</div>
                      <div className="text-[#A1A1AA]">{formatDateTime(p.created_at)}</div>
                    </div>
                    <div className="font-mono font-semibold text-[#F5B82E]">{formatINR(p.amount)}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#A1A1AA]">No transactions recorded yet.</p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold mb-3">Activity Audit Trail</h2>
            {b.activityLogs?.length > 0 ? (
              <ul className="space-y-2.5 text-xs">
                {b.activityLogs.map((log: any) => (
                  <li key={log.id} className="border-l-2 border-[#F5B82E]/50 pl-3 py-0.5">
                    <div className="font-medium">{log.action.replace(/_/g, ' ')}</div>
                    <div className="text-[#A1A1AA]">{log.admin_email} · {formatDateTime(log.created_at)}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#A1A1AA]">No activity logged yet.</p>
            )}
          </Card>
        </div>
      </div>

      {/* Approve Modal */}
      <ConfirmDialog
        open={approveOpen}
        title="Approve Booking & Issue Pickup Code"
        description="Revalidates equipment availability and dispatches confirmation."
        confirmLabel="Approve Booking"
        loading={busy}
        onCancel={() => setApproveOpen(false)}
        onConfirm={() =>
          runAction(
            () =>
              api.post(`/admin/bookings/${id}/approve`, {
                adminNotes,
                confirmedAmount: Number(confirmedAmount),
                securityDeposit: Number(securityDeposit),
              }),
            'Booking approved!',
            () => setApproveOpen(false)
          )
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Confirmed Rental Amount (INR)</label>
            <input
              type="number"
              value={confirmedAmount}
              onChange={e => setConfirmedAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Required Security Deposit (INR)</label>
            <input
              type="number"
              value={securityDeposit}
              onChange={e => setSecurityDeposit(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Admin Notes</label>
            <textarea
              rows={2}
              value={adminNotes}
              onChange={e => setAdminNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
            />
          </div>
        </div>
      </ConfirmDialog>

      {/* Reject Modal */}
      <ConfirmDialog
        open={rejectOpen}
        title="Reject Booking"
        description="Provide a clear reason to send to the customer."
        confirmLabel="Reject Booking"
        danger
        loading={busy}
        onCancel={() => setRejectOpen(false)}
        onConfirm={() =>
          runAction(
            () => api.post(`/admin/bookings/${id}/reject`, { rejectionReason }),
            'Booking rejected',
            () => setRejectOpen(false)
          )
        }
      >
        <textarea
          rows={3}
          required
          placeholder="e.g., Camera already booked for selected dates"
          value={rejectionReason}
          onChange={e => setRejectionReason(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
        />
      </ConfirmDialog>

      {/* Pickup / Handover Modal */}
      <ConfirmDialog
        open={pickupOpen}
        title="Confirm Equipment Pickup"
        description="Verify pickup code and record handover condition."
        confirmLabel="Confirm Handover"
        loading={busy}
        onCancel={() => setPickupOpen(false)}
        onConfirm={() =>
          runAction(
            () =>
              api.post(`/admin/bookings/${id}/pickup`, {
                pickupCode: pickupCodeInput,
                assignedUnitId: assignedUnitId ? Number(assignedUnitId) : undefined,
                handoverChecklist: handoverChecks,
                conditionNotes,
              }),
            'Equipment handover confirmed!',
            () => setPickupOpen(false)
          )
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Pickup Verification Code</label>
            <input
              type="text"
              value={pickupCodeInput}
              onChange={e => setPickupCodeInput(e.target.value)}
              placeholder="RGR-BK-2026-XXXX"
              className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm font-mono"
            />
          </div>
          {b.availableUnits?.length > 0 && (
            <div>
              <label className="block text-[#A1A1AA] mb-1">Assign Physical Unit (Asset ID)</label>
              <select
                value={assignedUnitId}
                onChange={e => setAssignedUnitId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
              >
                <option value="">Auto / Unassigned</option>
                {b.availableUnits
                  .filter((u: any) => u.status === 'available')
                  .map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.asset_code} ({u.condition})
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 pt-1">
            {Object.entries(handoverChecks).map(([k, val]) => (
              <label key={k} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={val}
                  onChange={e => setHandoverChecks(prev => ({ ...prev, [k]: e.target.checked }))}
                  className="accent-[#F5B82E]"
                />
                <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
              </label>
            ))}
          </div>
          <textarea
            rows={2}
            placeholder="Handover condition notes..."
            value={conditionNotes}
            onChange={e => setConditionNotes(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
          />
        </div>
      </ConfirmDialog>

      {/* Return Modal */}
      <ConfirmDialog
        open={returnOpen}
        title="Process Equipment Return"
        description="Record any late, damage, or missing item charges."
        confirmLabel="Confirm Return"
        loading={busy}
        onCancel={() => setReturnOpen(false)}
        onConfirm={() =>
          runAction(
            () =>
              api.post(`/admin/bookings/${id}/return`, {
                lateFee: Number(lateFee),
                damageFee: Number(damageFee),
                missingItemsFee: Number(missingItemsFee),
                markUnitDamaged,
                conditionNotes,
              }),
            'Equipment return processed!',
            () => setReturnOpen(false)
          )
        }
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Late Fee (₹)</label>
              <input type="number" value={lateFee} onChange={e => setLateFee(e.target.value)} className="w-full px-2.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Damage (₹)</label>
              <input type="number" value={damageFee} onChange={e => setDamageFee(e.target.value)} className="w-full px-2.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Missing (₹)</label>
              <input type="number" value={missingItemsFee} onChange={e => setMissingItemsFee(e.target.value)} className="w-full px-2.5 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-[#EF4444]">
            <input type="checkbox" checked={markUnitDamaged} onChange={e => setMarkUnitDamaged(e.target.checked)} className="accent-[#EF4444]" />
            <span>Mark returned unit as Damaged (exclude from stock)</span>
          </label>
          <textarea
            rows={2}
            placeholder="Return inspection notes..."
            value={conditionNotes}
            onChange={e => setConditionNotes(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm"
          />
        </div>
      </ConfirmDialog>

      {/* Reschedule Modal */}
      <ConfirmDialog
        open={rescheduleOpen}
        title="Reschedule Booking"
        description="Availability is automatically revalidated before saving."
        confirmLabel="Save New Dates"
        loading={busy}
        onCancel={() => setRescheduleOpen(false)}
        onConfirm={() =>
          runAction(
            () => api.post(`/admin/bookings/${id}/reschedule`, { bookingDate: newBookingDate, returnDate: newReturnDate }),
            'Booking rescheduled!',
            () => setRescheduleOpen(false)
          )
        }
      >
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[#A1A1AA] mb-1">Pickup Date</label>
            <input type="date" value={newBookingDate} onChange={e => setNewBookingDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Return Date</label>
            <input type="date" value={newReturnDate} onChange={e => setNewReturnDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
        </div>
      </ConfirmDialog>

      {/* Record Payment Modal */}
      <ConfirmDialog
        open={paymentOpen}
        title="Record Financial Transaction"
        description="Idempotent ledger entry. Refunds require Owner role."
        confirmLabel="Record Transaction"
        loading={busy}
        onCancel={() => setPaymentOpen(false)}
        onConfirm={() =>
          runAction(
            () =>
              api.post('/admin/payments', {
                bookingId: Number(id),
                type: payType,
                amount: Number(payAmount),
                method: payMethod,
                referenceId: payRef || undefined,
              }),
            'Transaction recorded!',
            () => setPaymentOpen(false)
          )
        }
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[#A1A1AA] mb-1">Type</label>
              <select value={payType} onChange={e => setPayType(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm">
                <option value="advance">Advance Payment</option>
                <option value="balance">Balance Payment</option>
                <option value="rental">Full Rental</option>
                <option value="deposit_hold">Security Deposit Hold</option>
                {admin?.isOwner && <option value="deposit_refund">Deposit Refund</option>}
                {admin?.isOwner && <option value="refund">Rental Refund</option>}
              </select>
            </div>
            <div>
              <label className="block text-[#A1A1AA] mb-1">Method</label>
              <select value={payMethod} onChange={e => setPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm">
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Amount (INR)</label>
            <input type="number" value={payAmount} onChange={e => setPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
          <div>
            <label className="block text-[#A1A1AA] mb-1">Transaction Ref (UPI / Bank ID)</label>
            <input type="text" value={payRef} onChange={e => setPayRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#18181B] border border-white/10 text-sm" />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}
