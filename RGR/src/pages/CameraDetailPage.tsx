import { useParams, Link } from 'react-router-dom'
import { Camera, CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { LENS_OPTIONS } from '../lib/data'
import { useCameras } from '../lib/useCameras'

export default function CameraDetailPage() {
  const { id } = useParams()
  const cameras = useCameras()
  const cameraIndex = cameras.findIndex(c => c.id === id)
  const camera = cameras[cameraIndex]
  const compatibleLenses = LENS_OPTIONS.filter(l => (l.compatibleCameras as readonly string[]).includes(id || ''))

  if (!camera) {
    return (
      <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center p-4">
        <div className="text-center">
          <Camera size={64} className="text-[#333333] mx-auto mb-4" />
          <h1 className="text-white text-2xl font-bold mb-2">Camera Not Found</h1>
          <Link to="/cameras" className="text-[#F5B82E] hover:underline inline-flex items-center gap-1">
            <ArrowLeft size={16} /> Back to All Cameras
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar />
      <div className="pt-28 pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back */}
          <Link to="/cameras" className="inline-flex items-center gap-2 text-[#888888] hover:text-white text-xs sm:text-sm mb-8 transition-colors">
            <ArrowLeft size={16} />
            Back to Cameras
          </Link>

          <div className="grid md:grid-cols-2 gap-10">
            {/* Image */}
            <div className="reveal-scale rounded-3xl bg-white border border-[#262626] flex items-center justify-center min-h-[360px] sm:min-h-[440px] relative p-8 overflow-hidden shadow-2xl">
              {'badge' in camera && camera.badge && (
                <div className="absolute top-5 left-5 z-10 bg-[#F5B82E] text-[#111111] text-xs font-black px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-lg">
                  {camera.badge}
                </div>
              )}
              {'image' in camera && camera.image ? (
                <img
                  src={camera.image}
                  alt={camera.name}
                  className="max-h-[340px] w-auto object-contain hover:scale-105 transition-transform duration-500 ease-out"
                />
              ) : (
                <div className="text-center">
                  <Camera size={110} className="text-[#333333] mx-auto mb-4" />
                  <h2 className="text-[#666666] text-2xl font-black tracking-wider uppercase">{camera.name}</h2>
                </div>
              )}
            </div>

            {/* Details */}
            <div className="reveal-up reveal-delay-150">
              <span className="text-[#888888] text-xs font-bold uppercase tracking-widest">{camera.category}</span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1 mb-2">
                {camera.name}
              </h1>

              {/* Price & Availability */}
              <div className="flex items-center gap-4 mb-5">
                <span className="text-2xl font-black text-[#F5B82E] font-mono">
                  {camera.pricePerDay > 0 ? `₹${camera.pricePerDay}/day` : 'Custom Quote'}
                </span>
                <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-emerald-400 text-xs font-medium">Ready for Rent</span>
                </div>
              </div>

              <p className="text-[#999999] leading-relaxed text-sm mb-6">{camera.description}</p>

              {/* Specs */}
              {camera.specs.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-white font-bold text-sm mb-3">Key Features & Specifications</h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    {camera.specs.map(spec => (
                      <div key={spec} className="flex items-center gap-2 bg-[#181818] border border-[#262626] rounded-xl px-3.5 py-2.5">
                        <CheckCircle size={14} className="text-[#F5B82E] flex-shrink-0" />
                        <span className="text-[#CCCCCC] text-xs font-medium">{spec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Compatible Lenses */}
              {compatibleLenses.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-white font-bold text-sm mb-3">Compatible Lenses</h3>
                  <div className="space-y-2">
                    {compatibleLenses.map(lens => (
                      <div key={lens.id} className="flex items-center justify-between bg-[#181818] border border-[#262626] rounded-xl px-3.5 py-2.5">
                        <span className="text-[#CCCCCC] text-xs font-medium">{lens.label}</span>
                        {lens.pricePerDay > 0 ? (
                          <span className="text-xs text-[#F5B82E] font-mono font-bold">+₹{lens.pricePerDay}/day</span>
                        ) : (
                          <span className="text-xs text-emerald-400 font-medium">Included</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CTAs */}
              <div className="flex gap-3">
                <Link
                  to={`/book?camera=${camera.id}`}
                  className="flex-1 text-center bg-[#F5B82E] text-[#111111] py-3.5 rounded-xl font-extrabold hover:bg-[#E0A820] transition-colors flex items-center justify-center gap-2 text-sm shadow-lg shadow-[#F5B82E]/20"
                >
                  <span>Book This Camera</span>
                  <ArrowRight size={16} />
                </Link>
                <Link
                  to="/contact"
                  className="border border-[#2A2A2A] text-[#888888] px-5 py-3.5 rounded-xl hover:text-white hover:border-[#F5B82E]/30 transition-all text-xs font-semibold flex items-center"
                >
                  Contact Desk
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
