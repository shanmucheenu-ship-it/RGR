import { Link } from 'react-router-dom'
import { Camera } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { useCameras } from '../lib/useCameras'

export default function CamerasPage() {
  const cameras = useCameras()
  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar />
      <div className="pt-28 pb-20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="reveal-up text-center mb-12">
            <div className="inline-flex items-center gap-2 text-[#F5B82E] text-xs font-bold uppercase tracking-wider mb-3 bg-[#F5B82E]/10 px-3.5 py-1.5 rounded-full">
              <Camera size={14} /> Full Equipment Lineup
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white">
              Professional Camera Gear
            </h1>
            <p className="text-[#888888] mt-3 max-w-xl mx-auto text-sm sm:text-base">
              Choose from our curated collection of Canon and Nikon DSLR bodies, complete with kit lenses, chargers, and camera bags.
            </p>
          </div>

          {/* Camera Grid */}
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
            {cameras.map((camera, i) => (
              <div
                key={camera.id}
                className={`reveal-up ${
                  i % 3 === 0 ? 'reveal-delay-100' : i % 3 === 1 ? 'reveal-delay-200' : 'reveal-delay-300'
                } group bg-[#161616] border border-[#262626] rounded-xl sm:rounded-2xl overflow-hidden hover:border-[#F5B82E]/50 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-[#F5B82E]/10 flex flex-col justify-between`}
              >
                <div>
                  {/* Clean Unified Studio Image Stage */}
                  <div className="relative bg-white aspect-[4/3] flex items-center justify-center p-2.5 sm:p-5 lg:p-6 overflow-hidden border-b border-[#222222]">
                    {'badge' in camera && camera.badge && (
                      <div className="absolute top-2 left-2 sm:top-3.5 sm:left-3.5 z-10 bg-[#F5B82E] text-[#111111] text-[9px] sm:text-[11px] font-extrabold px-1.5 py-0.5 sm:px-3 sm:py-1 rounded-full uppercase tracking-wider shadow-md">
                        {camera.badge}
                      </div>
                    )}
                    {'image' in camera && camera.image ? (
                      <img
                        src={camera.image}
                        alt={camera.name}
                        className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
                      />
                    ) : (
                      <div className="text-center">
                        <Camera size={36} className="text-[#333333] mx-auto sm:w-14 sm:h-14" />
                        <div className="text-[#666666] text-[10px] sm:text-xs font-bold tracking-widest mt-1 sm:mt-2 uppercase">
                          {camera.category}
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 sm:bottom-3.5 sm:right-3.5 z-10 flex items-center gap-1 sm:gap-1.5 bg-black/80 backdrop-blur-md border border-white/10 rounded-full px-1.5 py-0.5 sm:px-3 sm:py-1 shadow-lg">
                      <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-emerald-400 text-[10px] sm:text-xs font-semibold">Available</span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-2.5 sm:p-5 lg:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-1 mb-1.5 sm:mb-2">
                      <h2 className="text-white font-bold text-xs sm:text-base lg:text-lg group-hover:text-[#F5B82E] transition-colors line-clamp-1">
                        {camera.name}
                      </h2>
                      <span className="text-[#F5B82E] font-black font-mono text-xs sm:text-sm lg:text-base whitespace-nowrap">
                        {camera.pricePerDay > 0 ? `₹${camera.pricePerDay}/day` : 'Custom Quote'}
                      </span>
                    </div>
                    <p className="text-[#888888] text-[10px] sm:text-xs leading-relaxed line-clamp-2 mt-0.5 mb-2 sm:mb-4">{camera.description}</p>

                    {/* Specs */}
                    {camera.specs.length > 0 && (
                      <div className="flex flex-wrap gap-1 sm:gap-1.5">
                        {camera.specs.slice(0, 2).map(spec => (
                          <span key={spec} className="text-[9px] sm:text-[11px] bg-[#202020] border border-[#2A2A2A] text-[#AAAAAA] px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg whitespace-nowrap">
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Price & Actions */}
                <div className="p-2.5 pt-0 sm:p-5 sm:pt-0 lg:p-6 lg:pt-0">
                  <div className="pt-2 sm:pt-4 border-t border-[#242424] flex gap-1.5 sm:gap-2.5">
                    <Link
                      to={`/cameras/${camera.id}`}
                      className="flex-1 text-center text-[10px] sm:text-xs font-semibold text-[#888888] border border-[#2E2E2E] py-1.5 sm:py-3 rounded-lg sm:rounded-xl hover:text-white hover:border-[#F5B82E]/40 transition-colors truncate px-1"
                    >
                      <span className="sm:hidden">Details</span>
                      <span className="hidden sm:inline">Specifications</span>
                    </Link>
                    <Link
                      to={`/book?camera=${camera.id}`}
                      className="flex-1 text-center text-[10px] sm:text-xs font-extrabold bg-[#F5B82E] text-[#111111] py-1.5 sm:py-3 rounded-lg sm:rounded-xl hover:bg-[#E0A820] transition-colors shadow-lg shadow-[#F5B82E]/15 truncate px-1"
                    >
                      <span className="sm:hidden">Book Now</span>
                      <span className="hidden sm:inline">Book Gear</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
