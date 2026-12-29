import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, Package, Bell, LogOut,
  Clock, CheckCircle, RotateCcw, Camera,
  TrendingUp, Menu, X
} from 'lucide-react'
import Logo from '../../components/ui/Logo'
import axios from 'axios'
import { cn } from '../../lib/utils'

interface DashboardStats {
  pendingRequests: number
  confirmedBookings: number
  todayPickups: number
  todayReturns: number
  availableEquipment: number
}

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/admin' },
  { label: 'Bookings', icon: BookOpen, href: '/admin/bookings' },
  { label: 'Inventory', icon: Package, href: '/admin/inventory' },
  { label: 'Notifications', icon: Bell, href: '/admin/notifications' },
]

function AdminSidebar({ activeHref, onClose }: { activeHref: string; onClose?: () => void }) {
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await axios.post('/api/admin/auth/logout', {}, { withCredentials: true })
    } finally {
      navigate('/admin/login')
    }
  }

  return (
    <div className="flex flex-col h-full bg-[#0D0D0D] border-r border-[#1E1E1E]">
      <div className="flex items-center justify-between p-5 border-b border-[#1E1E1E]">
        <Logo size="sm" />
        {onClose && (
          <button onClick={onClose} className="text-[#747474] hover:text-white p-1">
            <X size={20} />
          </button>
        )}
      </div>

      <div className="text-[#4A4A4A] text-xs font-semibold uppercase tracking-widest px-5 mt-6 mb-2">
        Operations Management
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map(item => {
          const Icon = item.icon
          const active = activeHref === item.href
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active
                  ? 'bg-[#F5B82E]/10 text-[#F5B82E] border border-[#F5B82E]/20'
                  : 'text-[#888888] hover:text-white hover:bg-white/5'
              )}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-[#1E1E1E]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#888888] hover:text-red-400 hover:bg-red-950/20 transition-all"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get('/api/admin/stats', { withCredentials: true })
        setStats(res.data)
      } catch {
        navigate('/admin/login')
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [navigate])

  const statCards = stats
    ? [
        { label: 'Pending Requests', value: stats.pendingRequests, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', href: '/admin/bookings?status=pending' },
        { label: 'Confirmed Bookings', value: stats.confirmedBookings, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', href: '/admin/bookings?status=confirmed' },
        { label: "Today's Pickups", value: stats.todayPickups, icon: Camera, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', href: '/admin/bookings' },
        { label: "Today's Returns", value: stats.todayReturns, icon: RotateCcw, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20', href: '/admin/bookings' },
        { label: 'Available Equipment', value: stats.availableEquipment, icon: Package, color: 'text-[#F5B82E]', bg: 'bg-[#F5B82E]/10 border-[#F5B82E]/20', href: '/admin/inventory' },
      ]
    : []

  return (
    <div className="min-h-screen bg-[#111111] flex text-white">
      {/* Desktop sidebar */}
      <div className="hidden lg:block w-60 flex-shrink-0">
        <div className="fixed top-0 left-0 h-full w-60">
          <AdminSidebar activeHref="/admin" />
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-64">
            <AdminSidebar activeHref="/admin" onClose={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 lg:ml-0 min-w-0">
        {/* Top bar */}
        <div className="sticky top-0 z-40 bg-[#111111]/90 backdrop-blur border-b border-[#1E1E1E] px-4 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#747474] hover:text-white rounded-lg"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-white font-bold text-lg">
                Admin Dashboard
              </h1>
              <p className="text-[#747474] text-xs">RGR Camera Rental Management System</p>
            </div>
          </div>
          <Link
            to="/admin/bookings"
            className="text-xs font-semibold text-[#F5B82E] border border-[#F5B82E]/30 px-3.5 py-2 rounded-xl hover:bg-[#F5B82E]/10 transition-colors"
          >
            Manage Bookings
          </Link>
        </div>

        <div className="p-4 lg:p-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-[#1C1C1C] border border-[#2A2A2A] rounded-2xl p-5 h-28 skeleton" />
              ))}
            </div>
          ) : (
            <>
              {/* Stat cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
                {statCards.map(card => {
                  const Icon = card.icon
                  return (
                    <Link
                      key={card.label}
                      to={card.href}
                      className={`bg-[#161616] border ${card.bg} rounded-2xl p-5 hover:scale-105 transition-transform`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className={`w-10 h-10 rounded-xl ${card.bg} border flex items-center justify-center`}>
                          <Icon size={20} className={card.color} />
                        </div>
                        <TrendingUp size={14} className="text-[#3A3A3A]" />
                      </div>
                      <div className={`text-3xl font-black mb-1 font-mono ${card.color}`}>{card.value}</div>
                      <div className="text-[#888888] text-xs font-medium leading-tight">{card.label}</div>
                    </Link>
                  )
                })}
              </div>

              {/* Quick actions */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-[#161616] border border-[#242424] rounded-2xl p-6">
                  <h2 className="text-white font-bold mb-4">Quick Operations</h2>
                  <div className="space-y-2.5">
                    <Link to="/admin/bookings?status=pending" className="flex items-center justify-between p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl hover:bg-amber-500/20 transition-colors group">
                      <div className="flex items-center gap-2.5">
                        <Clock size={16} className="text-amber-400" />
                        <span className="text-white text-sm font-medium">Review Pending Customer Requests</span>
                      </div>
                      <span className="text-amber-400 text-sm font-bold font-mono">{stats?.pendingRequests ?? 0}</span>
                    </Link>
                    <Link to="/admin/bookings" className="flex items-center justify-between p-3.5 bg-[#141414] border border-[#242424] rounded-xl hover:border-[#F5B82E]/30 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <BookOpen size={16} className="text-[#F5B82E]" />
                        <span className="text-white text-sm font-medium">All Bookings & History</span>
                      </div>
                    </Link>
                    <Link to="/admin/notifications" className="flex items-center justify-between p-3.5 bg-[#141414] border border-[#242424] rounded-xl hover:border-[#F5B82E]/30 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <Bell size={16} className="text-[#F5B82E]" />
                        <span className="text-white text-sm font-medium">WhatsApp Delivery Audit Logs</span>
                      </div>
                    </Link>
                  </div>
                </div>

                <div className="bg-[#161616] border border-[#242424] rounded-2xl p-6">
                  <h2 className="text-white font-bold mb-4">Today's Store Schedule</h2>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3.5 p-3.5 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                      <Camera size={18} className="text-blue-400" />
                      <div>
                        <div className="text-white text-sm font-bold">{stats?.todayPickups ?? 0} Pickup(s) scheduled for today</div>
                        <div className="text-[#888888] text-xs">Verify customer original ID at counter</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3.5 p-3.5 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                      <RotateCcw size={18} className="text-purple-400" />
                      <div>
                        <div className="text-white text-sm font-bold">{stats?.todayReturns ?? 0} Return(s) expected today</div>
                        <div className="text-[#888888] text-xs">Inspect sensor, lens caps, and accessories upon return</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
