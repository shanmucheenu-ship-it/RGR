export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount))
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30' },
  confirmed: { label: 'Confirmed', cls: 'bg-[#3B82F6]/15 text-[#3B82F6] border-[#3B82F6]/30' },
  picked_up: { label: 'Picked Up', cls: 'bg-[#F5B82E]/15 text-[#F5B82E] border-[#F5B82E]/30' },
  active: { label: 'Active', cls: 'bg-[#F5B82E]/15 text-[#F5B82E] border-[#F5B82E]/30' },
  returned: { label: 'Returned', cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30' },
  completed: { label: 'Completed', cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30' },
  overdue: { label: 'Overdue', cls: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30' },
  refund_pending: { label: 'Refund Pending', cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30' },
  rejected: { label: 'Rejected', cls: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30' },
  cancelled: { label: 'Cancelled', cls: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30' },
  available: { label: 'Available', cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30' },
  rented: { label: 'Rented', cls: 'bg-[#F5B82E]/15 text-[#F5B82E] border-[#F5B82E]/30' },
  maintenance: { label: 'Maintenance', cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30' },
  damaged: { label: 'Damaged', cls: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30' },
  retired: { label: 'Retired', cls: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30' },
  verified: { label: 'Verified', cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30' },
  paid: { label: 'Paid', cls: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30' },
  partial: { label: 'Partial', cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30' },
  unpaid: { label: 'Unpaid', cls: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30' },
  refunded: { label: 'Refunded', cls: 'bg-[#3B82F6]/15 text-[#3B82F6] border-[#3B82F6]/30' },
}
