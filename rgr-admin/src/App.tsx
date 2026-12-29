import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ProtectedRoute } from './components/ProtectedRoute'
import AdminLayout from './components/AdminLayout'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const UnauthorizedPage = lazy(() => import('./pages/UnauthorizedPage'))
const BookingsPage = lazy(() => import('./pages/BookingsPage'))
const BookingDetailPage = lazy(() => import('./pages/BookingDetailPage'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const InventoryPage = lazy(() => import('./pages/InventoryPage'))
const CustomersPage = lazy(() => import('./pages/CustomersPage'))
const CustomerDetailPage = lazy(() => import('./pages/CustomerDetailPage'))
const PaymentsPage = lazy(() => import('./pages/PaymentsPage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const StaffPage = lazy(() => import('./pages/StaffPage'))
const AuditLogsPage = lazy(() => import('./pages/AuditLogsPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15000,
      refetchOnWindowFocus: false,
    },
  },
})

function PageFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-[#18181B] border-t-[#F5B82E] animate-spin" />
    </div>
  )
}

function AdminShell({
  children,
  requireOwner = false,
}: {
  children: React.ReactNode
  requireOwner?: boolean
}) {
  return (
    <ProtectedRoute requireOwner={requireOwner}>
      <AdminLayout>
        <Suspense fallback={<PageFallback />}>{children}</Suspense>
      </AdminLayout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/unauthorized" element={<UnauthorizedPage />} />

                  <Route path="/" element={<Navigate to="/bookings" replace />} />
                  <Route path="/bookings" element={<AdminShell><BookingsPage /></AdminShell>} />
                  <Route path="/bookings/:id" element={<AdminShell><BookingDetailPage /></AdminShell>} />
                  <Route path="/calendar" element={<AdminShell><CalendarPage /></AdminShell>} />
                  <Route path="/inventory" element={<AdminShell><InventoryPage /></AdminShell>} />
                  <Route path="/customers" element={<AdminShell><CustomersPage /></AdminShell>} />
                  <Route path="/customers/:id" element={<AdminShell><CustomerDetailPage /></AdminShell>} />
                  <Route path="/payments" element={<AdminShell><PaymentsPage /></AdminShell>} />
                  <Route path="/notifications" element={<AdminShell><NotificationsPage /></AdminShell>} />
                  <Route path="/profile" element={<AdminShell><ProfilePage /></AdminShell>} />

                  <Route path="/staff" element={<AdminShell requireOwner><StaffPage /></AdminShell>} />
                  <Route path="/settings" element={<AdminShell requireOwner><SettingsPage /></AdminShell>} />
                  <Route path="/audit-logs" element={<AdminShell requireOwner><AuditLogsPage /></AdminShell>} />

                  <Route path="*" element={<Navigate to="/bookings" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
