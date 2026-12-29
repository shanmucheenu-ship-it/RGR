import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({
  children,
  requireOwner = false,
}: {
  children: ReactNode
  requireOwner?: boolean
}) {
  const { admin, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#18181B] border-t-[#F5B82E] animate-spin" />
          <p className="text-xs uppercase tracking-widest text-[#A1A1AA]">Verifying Session</p>
        </div>
      </div>
    )
  }

  if (!admin) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (requireOwner && !admin.isOwner) {
    return <Navigate to="/unauthorized" replace />
  }

  return <>{children}</>
}
