import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy, useState } from 'react'
import IntroLoader from './components/ui/IntroLoader'
import PageLoader from './components/ui/PageLoader'
import ScrollRevealManager from './components/ui/ScrollRevealManager'

// Customer pages
const HomePage = lazy(() => import('./pages/HomePage'))
const CamerasPage = lazy(() => import('./pages/CamerasPage'))
const CameraDetailPage = lazy(() => import('./pages/CameraDetailPage'))
const BookingPage = lazy(() => import('./pages/BookingPage'))
const BookingStatusPage = lazy(() => import('./pages/BookingStatusPage'))
const RentalRulesPage = lazy(() => import('./pages/RentalRulesPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))

// Admin pages
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage'))
const AdminBookingDetailPage = lazy(() => import('./pages/admin/AdminBookingDetailPage'))
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage'))
const AdminNotificationsPage = lazy(() => import('./pages/admin/AdminNotificationsPage'))

function App() {
  const [showIntro, setShowIntro] = useState(true)

  return (
    <BrowserRouter>
      {showIntro && <IntroLoader onComplete={() => setShowIntro(false)} />}
      <ScrollRevealManager />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Customer routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/cameras" element={<CamerasPage />} />
          <Route path="/cameras/:id" element={<CameraDetailPage />} />
          <Route path="/book" element={<BookingPage />} />
          <Route path="/booking/:reference" element={<BookingStatusPage />} />
          <Route path="/rental-rules" element={<RentalRulesPage />} />
          <Route path="/contact" element={<ContactPage />} />

          {/* Admin routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/bookings" element={<AdminBookingsPage />} />
          <Route path="/admin/bookings/:id" element={<AdminBookingDetailPage />} />
          <Route path="/admin/inventory" element={<AdminInventoryPage />} />
          <Route path="/admin/notifications" element={<AdminNotificationsPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
