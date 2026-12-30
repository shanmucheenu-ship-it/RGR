import { useState, ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ClipboardList,
  Camera,
  Users,
  CreditCard,
  Bell,
  Settings,
  ShieldCheck,
  FileText,
  LogOut,
  Menu,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  UserCog,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/bookings', label: 'Bookings', icon: ClipboardList, ownerOnly: false },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, ownerOnly: false },
  { to: '/inventory', label: 'Inventory', icon: Camera, ownerOnly: false },
  { to: '/customers', label: 'Customers & KYC', icon: Users, ownerOnly: false },
  { to: '/payments', label: 'Payments', icon: CreditCard, ownerOnly: false },
  { to: '/notifications', label: 'Notifications', icon: Bell, ownerOnly: false },
  { to: '/staff', label: 'Staff & Roles', icon: UserCog, ownerOnly: true },
  { to: '/settings', label: 'Store Settings', icon: Settings, ownerOnly: true },
  { to: '/audit-logs', label: 'Audit Logs', icon: FileText, ownerOnly: true },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { admin, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const visibleNav = NAV_ITEMS.filter(item => !item.ownerOnly || admin?.isOwner)

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!globalSearch.trim()) return
    navigate(`/bookings?search=${encodeURIComponent(globalSearch.trim())}`)
    setMobileOpen(false)
  }

  const breadcrumbs = location.pathname
    .split('/')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' '))

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-white/[0.08] bg-[#111113] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08]">
          <Link to="/bookings" className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/rgr-logo.jpg"
              alt="RGR Camera Rental"
              className="w-9 h-9 rounded-xl object-contain bg-black border border-[#F5B82E]/30 shrink-0"
            />
            {!collapsed && (
              <div className="leading-tight">
                <div className="text-sm font-bold tracking-tight text-[#FAFAFA]">RGR Admin</div>
                <div className="text-[10px] uppercase tracking-widest text-[#F5B82E]">Studio Console</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(c => !c)}
            className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#18181B] cursor-pointer"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map(item => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#F5B82E]/15 text-[#F5B82E] border border-[#F5B82E]/25'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#18181B] border border-transparent'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-2">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#18181B] transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#18181B] border border-[#F5B82E]/40 flex items-center justify-center text-xs font-bold text-[#F5B82E] shrink-0">
              {admin?.name?.charAt(0).toUpperCase() || 'A'}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate">{admin?.name}</div>
                <div className="text-[11px] text-[#A1A1AA] flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#F5B82E]" />
                  <span>{admin?.isOwner ? 'Owner' : 'Staff'}</span>
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-[#A1A1AA] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[#111113] border-r border-white/10 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/rgr-logo.jpg"
                  alt="RGR Camera Rental"
                  className="w-8 h-8 rounded-lg object-contain bg-black border border-[#F5B82E]/30 shrink-0"
                />
                <span className="font-bold text-[#F5B82E]">RGR Admin Console</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-[#A1A1AA] hover:text-white"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNav.map(item => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                        isActive
                          ? 'bg-[#F5B82E]/15 text-[#F5B82E] border border-[#F5B82E]/25'
                          : 'text-[#A1A1AA] hover:text-white hover:bg-[#18181B]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            <div className="p-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#EF4444] hover:bg-[#EF4444]/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#09090B]/85 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#18181B] border border-white/10 text-[#FAFAFA]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#A1A1AA] truncate">
              <Link to="/bookings" className="hover:text-white">Console</Link>
              {breadcrumbs.map((b, idx) => (
                <span key={idx} className="flex items-center gap-1.5">
                  <span>/</span>
                  <span className={idx === breadcrumbs.length - 1 ? 'text-[#FAFAFA] font-medium' : ''}>{b}</span>
                </span>
              ))}
              {breadcrumbs.length === 0 && (
                <span className="flex items-center gap-1.5">
                  <span>/</span>
                  <span className="text-[#FAFAFA] font-medium">Bookings</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleSearchSubmit} className="relative hidden sm:block">
              <Search className="w-3.5 h-3.5 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={e => setGlobalSearch(e.target.value)}
                placeholder="Search booking ref, phone..."
                className="w-56 md:w-72 pl-9 pr-3 py-1.5 rounded-xl bg-[#111113] border border-white/10 text-xs text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#F5B82E]/50"
              />
            </form>

            <Link
              to="/notifications"
              className="p-2 rounded-xl bg-[#111113] border border-white/10 text-[#A1A1AA] hover:text-[#F5B82E] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
            </Link>

            <Link
              to="/profile"
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#111113] border border-white/10 hover:border-[#F5B82E]/40 transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" title="Connected" />
              <span className="text-xs font-medium hidden md:inline">{admin?.name}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  )
}
