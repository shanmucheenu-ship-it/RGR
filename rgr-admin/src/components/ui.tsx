import { ReactNode } from 'react'
import { STATUS_STYLES } from '../lib/format'

export function StatusBadge({ status }: { status?: string | null }) {
  const key = String(status || 'pending').toLowerCase()
  const style = STATUS_STYLES[key] || {
    label: status || 'Unknown',
    cls: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${style.cls}`}>
      {style.label}
    </span>
  )
}

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-2xl bg-[#111113] border border-white/[0.08] shadow-sm ${className}`}>
      {children}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-[#18181B] ${className}`} />
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-[#18181B] border border-white/[0.08] flex items-center justify-center text-[#F5B82E] mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[#FAFAFA]">{title}</h3>
      <p className="text-sm text-[#A1A1AA] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  danger?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
  children?: ReactNode
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-[150] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#111113] border border-white/10 p-6 shadow-2xl">
        <h3 className="text-lg font-semibold text-[#FAFAFA]">{title}</h3>
        <p className="text-sm text-[#A1A1AA] mt-1.5">{description}</p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-[#18181B] hover:bg-zinc-800 text-[#FAFAFA] border border-white/10 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 ${
              danger
                ? 'bg-[#EF4444] hover:bg-red-600 text-white'
                : 'bg-[#F5B82E] hover:bg-[#E0A820] text-[#09090B]'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
