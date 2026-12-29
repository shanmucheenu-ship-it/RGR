import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle, Clock, XCircle, Camera, Battery, Package2, Home, RefreshCw, MessageSquare } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { formatDate, formatTime, getWhatsAppLink } from '../lib/utils'
import axios from 'axios'

const PHONE = '+91 86104 42279'

interface BookingStatus {
  reference: string
  bookingCode: string | null
  status: 'pending' | 'confirmed' | 'rejected'
  customerName: string
  cameraModel: string
  lensLabel: string
  additionalItems: string[]
  extraBattery: boolean
  bookingDate: string
  bookingTime: string
  returnDate: string
  returnTime: string
  confirmedAmount: number | null
  rejectionReason: string | null
}

export default function BookingStatusPage() {
  const { reference } = useParams()
  const [data, setData] = useState<BookingStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStatus = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await axios.get(`/api/bookings/${reference}/status`)
      setData(res.data)
    } catch {
      setError('Booking not found. Please verify your reference number.')
    } finally {
      setLoading(false)
    }
  }, [reference])

  useEffect(() => {
    let ignore = false
    const load = async () => {
      try {
        const res = await axios.get(`/api/bookings/${reference}/status`)
        if (!ignore) {
          setData(res.data)
          setError(null)
        }
      } catch {
        if (!ignore) {
          setError('Booking not found. Please verify your reference number.')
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
  }, [reference])

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar />
      <div className="pt-28 pb-20">
        <div className="max-w-2xl mx-auto px-4">

          {loading && (
            <div className="text-center py-20">
              <div className="w-16 h-16 border-4 border-[#2A2A2A] border-t-[#F5B82E] rounded-full animate-spin mx-auto mb-4" />
              <p className="text-[#888888] text-sm">Checking booking status...</p>
            </div>
          )}

          {error && (
            <div className="text-center py-20 bg-[#161616] border border-[#262626] rounded-2xl p-8">
              <XCircle size={56} className="text-red-500 mx-auto mb-4" />
              <h2 className="text-white text-xl font-bold mb-2">Booking Not Found</h2>
              <p className="text-[#888888] text-sm mb-6">{error}</p>
              <Link to="/book" className="btn-primary inline-flex items-center gap-2">
                <Home size={16} /> Book Camera Gear
              </Link>
            </div>
          )}

          {data && !loading && (
            <div className="space-y-5">
              {/* Status Card */}
              <div className={`reveal-scale rounded-3xl border p-8 text-center ${
                data.status === 'confirmed' ? 'bg-emerald-950/20 border-emerald-500/30' :
                data.status === 'rejected' ? 'bg-red-950/20 border-red-500/30' :
                'bg-amber-950/20 border-amber-500/30'
              }`}>
                <div className="flex justify-center mb-4">
                  {data.status === 'confirmed' && <CheckCircle size={60} className="text-emerald-400" />}
                  {data.status === 'pending' && <Clock size={60} className="text-amber-400 animate-pulse" />}
                  {data.status === 'rejected' && <XCircle size={60} className="text-red-400" />}
                </div>

                <h1 className="text-white text-2xl sm:text-3xl font-extrabold mb-2">
                  {data.status === 'confirmed' && 'Booking Approved & Confirmed!'}
                  {data.status === 'pending' && 'Booking Under Review'}
                  {data.status === 'rejected' && 'Booking Request Declined'}
                </h1>

                <p className="text-[#A1A1A1] text-sm max-w-md mx-auto">
                  {data.status === 'confirmed' && 'Your reservation is ready. Show your official Pickup Code below at our store along with your original ID.'}
                  {data.status === 'pending' && 'We are checking gear availability for your dates. You will receive an instant approval notification via WhatsApp shortly.'}
                  {data.status === 'rejected' && (data.rejectionReason || 'The selected equipment is unavailable for your chosen dates.')}
                </p>

                {/* Reference & Booking Code */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
                  <div className="bg-[#141414] border border-[#282828] rounded-xl px-4 py-3">
                    <div className="text-[#777777] text-xs font-semibold uppercase">Booking Ref</div>
                    <div className="text-white font-mono font-bold text-base mt-0.5">{data.reference}</div>
                  </div>
                  {data.status === 'confirmed' && data.bookingCode ? (
                    <div className="bg-[#F5B82E]/10 border border-[#F5B82E]/30 rounded-xl px-4 py-3">
                      <div className="text-[#F5B82E] text-xs font-semibold uppercase">Pickup Code</div>
                      <div className="text-[#F5B82E] font-mono font-extrabold text-base mt-0.5">{data.bookingCode}</div>
                    </div>
                  ) : (
                    <div className="bg-[#141414] border border-[#282828] rounded-xl px-4 py-3">
                      <div className="text-[#777777] text-xs font-semibold uppercase">Status</div>
                      <div className="text-amber-400 font-bold text-sm mt-0.5 capitalize">{data.status}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Booking Details */}
              <div className="reveal-up reveal-delay-150 bg-[#161616] border border-[#242424] rounded-2xl p-6 space-y-4 shadow-xl">
                <h2 className="text-white font-bold text-base border-b border-[#242424] pb-3">
                  Reservation Details
                </h2>

                <DetailRow icon={<Camera size={16} />} label="Camera Body" value={data.cameraModel} />
                <DetailRow icon={<Camera size={16} />} label="Selected Lens" value={data.lensLabel} />

                {data.additionalItems.length > 0 && (
                  <DetailRow icon={<Package2 size={16} />} label="Add-on Accessories" value={data.additionalItems.join(', ')} />
                )}

                <DetailRow
                  icon={<Battery size={16} />}
                  label="Extra Battery"
                  value={data.extraBattery ? 'Included (+₹50)' : 'Standard (1 Battery)'}
                />

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="bg-[#141414] border border-[#262626] rounded-xl p-3.5">
                    <div className="text-[#777777] text-xs font-semibold uppercase mb-1">Pickup Schedule</div>
                    <div className="text-white text-sm font-bold">{formatDate(data.bookingDate)}</div>
                    <div className="text-[#F5B82E] text-xs font-mono mt-0.5">{formatTime(data.bookingTime)}</div>
                  </div>
                  <div className="bg-[#141414] border border-[#262626] rounded-xl p-3.5">
                    <div className="text-[#777777] text-xs font-semibold uppercase mb-1">Return Schedule</div>
                    <div className="text-white text-sm font-bold">{formatDate(data.returnDate)}</div>
                    <div className="text-[#F5B82E] text-xs font-mono mt-0.5">{formatTime(data.returnTime)}</div>
                  </div>
                </div>

                {data.status === 'confirmed' && data.confirmedAmount && (
                  <div className="bg-[#F5B82E]/10 border border-[#F5B82E]/20 rounded-xl p-4 flex justify-between items-center">
                    <span className="text-xs text-[#888888] font-semibold uppercase">Confirmed Total Amount</span>
                    <span className="text-[#F5B82E] text-xl font-black font-mono">₹{data.confirmedAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="reveal-up reveal-delay-200 flex flex-col gap-3">
                <a
                  href={getWhatsAppLink(PHONE, `Hi RGR Camera Rental, checking my booking reference ${data.reference}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-[#25D366] text-white py-3.5 rounded-xl font-bold hover:bg-[#1ebe57] transition-colors shadow-lg shadow-[#25D366]/20 text-sm"
                >
                  <MessageSquare size={16} />
                  Chat with Store on WhatsApp
                </a>
                <button
                  onClick={fetchStatus}
                  className="flex items-center justify-center gap-2 border border-[#2A2A2A] text-[#888888] py-3 rounded-xl hover:text-white hover:border-[#F5B82E]/40 transition-all text-xs font-semibold"
                >
                  <RefreshCw size={14} />
                  Refresh Booking Status
                </button>
                <Link
                  to="/"
                  className="flex items-center justify-center gap-2 text-[#777777] py-2 hover:text-white transition-colors text-xs"
                >
                  <Home size={14} /> Back to Homepage
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="text-[#F5B82E] mt-0.5">{icon}</div>
      <div>
        <div className="text-[#777777] text-xs">{label}</div>
        <div className="text-white text-sm font-medium">{value}</div>
      </div>
    </div>
  )
}
