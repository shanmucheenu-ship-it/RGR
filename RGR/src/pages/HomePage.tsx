import { Link } from 'react-router-dom'
import { ArrowRight, Camera, CheckCircle, Star, Shield, Clock, MessageCircle, Sparkles } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { ADDITIONAL_ITEMS } from '../lib/data'
import { useCameras } from '../lib/useCameras'
import { getWhatsAppLink } from '../lib/utils'
import LightRays from '../components/ui/LightRays'

const PHONE = '+91 86104 42279'

const features = [
  {
    icon: Sparkles,
    title: 'Top-Tier Equipment',
    desc: 'Fully inspected, calibrated sensors with clean lenses and pre-charged high-capacity batteries.',
  },
  {
    icon: Clock,
    title: 'Instant Confirmation',
    desc: 'Quick booking verification with instant code generation sent directly to your phone via WhatsApp.',
  },
  {
    icon: Shield,
    title: 'Transparent Pricing',
    desc: 'Fixed daily rates with zero hidden charges. Pay safely at equipment pickup.',
  },
  {
    icon: CheckCircle,
    title: 'Local Store in Coimbatore',
    desc: 'Centrally located store at Gandhipuram for convenient pickup, returns, and lens testing.',
  },
]

const steps = [
  {
    no: '01',
    title: 'Select Camera & Lens',
    desc: 'Browse our collection of Canon and Nikon DSLRs and compatible zoom lenses.',
  },
  {
    no: '02',
    title: 'Pick Rental Schedule',
    desc: 'Select your shoot dates and convenient pickup and return time slots.',
  },
  {
    no: '03',
    title: 'Get WhatsApp Code',
    desc: 'Receive immediate confirmation with your official pickup code.',
  },
  {
    no: '04',
    title: 'Collect & Shoot',
    desc: 'Pick up your sanitized gear at our store and create amazing memories.',
  },
]

export default function HomePage() {
  const cameras = useCameras()
  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar />

      {/* ─── HERO ───────────────────────────────────────────────────────── */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden py-12 sm:py-16">
        {/* Background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0A0A0A] via-[#111111] to-[#181818]" />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: 'linear-gradient(#F5B82E 1px, transparent 1px), linear-gradient(90deg, #F5B82E 1px, transparent 1px)', backgroundSize: '60px 60px' }}
          />
          <div className="absolute inset-0 w-full h-full opacity-75">
            <LightRays
              raysOrigin="top-center"
              raysColor="#f5c45e"
              raysSpeed={1}
              lightSpread={0.5}
              rayLength={3}
              glow={0.6}
              haze={0.25}
              followMouse
              mouseInfluence={0.1}
            />
          </div>
          {/* Ambient golden glow spots */}
          <div className="absolute top-1/3 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#F5B82E]/5 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute top-1/2 right-10 -translate-y-1/2 w-[550px] h-[550px] bg-[#F5B82E]/8 rounded-full blur-[130px] pointer-events-none" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-16 sm:pt-20 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            
            {/* Left Content (Text, CTAs, Stats) */}
            <div className="lg:col-span-7 flex flex-col items-start text-left">
              {/* Badge */}
              <div className="reveal-up inline-flex items-center gap-2 bg-[#F5B82E]/10 border border-[#F5B82E]/25 rounded-full px-4 py-2 mb-5 shadow-sm">
                <Star size={14} className="text-[#F5B82E]" fill="#F5B82E" />
                <span className="text-[#F5B82E] text-xs sm:text-sm font-semibold tracking-wide">
                  Premium Camera & Lens Rentals in Coimbatore
                </span>
              </div>

              {/* Headline */}
              <h1 className="reveal-up reveal-delay-100 text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-white leading-[1.1] tracking-tight mb-4">
                Your Next Shot <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F5B82E] via-[#FAD06C] to-[#E0A820]">
                  Starts Right Here
                </span>
              </h1>

              {/* Subtext */}
              <p className="reveal-up reveal-delay-150 text-[#999999] text-base sm:text-lg max-w-xl mb-7 leading-relaxed">
                Rent high-performance Canon and Nikon DSLR bodies, telephoto lenses, and cinematography equipment with simple booking and instant confirmation.
              </p>

              {/* CTAs */}
              <div className="reveal-up reveal-delay-200 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                <Link
                  to="/book"
                  className="group flex items-center justify-center gap-2 bg-[#F5B82E] text-[#111111] px-8 py-3.5 sm:py-4 rounded-xl text-base font-extrabold hover:bg-[#E0A820] transition-all shadow-xl shadow-[#F5B82E]/20 w-full sm:w-auto"
                >
                  <Camera size={18} />
                  <span>Book Camera Now</span>
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/cameras"
                  className="flex items-center justify-center gap-2 bg-transparent border border-[#333333] hover:border-[#F5B82E]/50 text-white px-8 py-3.5 sm:py-4 rounded-xl text-base font-semibold hover:bg-white/5 transition-all w-full sm:w-auto"
                >
                  Browse Equipment
                </Link>
              </div>

              {/* Key Metrics */}
              <div className="reveal-up reveal-delay-250 grid grid-cols-3 gap-6 sm:gap-10 max-w-lg w-full mt-8 pt-6 border-t border-[#222222]">
                {[
                  { num: '6+', label: 'DSLR Models' },
                  { num: '100%', label: 'Tested Gear' },
                  { num: '24/7', label: 'Support Desk' },
                ].map(stat => (
                  <div key={stat.label} className="text-left">
                    <div className="text-2xl sm:text-3xl font-black text-[#F5B82E] font-mono">{stat.num}</div>
                    <div className="text-xs text-[#777777] mt-1 font-medium">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Content (Video: Clickable Link to Booking Page - hidden on mobile) */}
            <div className="hidden md:flex lg:col-span-5 items-center justify-center w-full reveal-scale reveal-delay-150">
              <Link
                to="/book"
                className="relative w-full max-w-lg lg:max-w-none group cursor-pointer block"
                title="Click to Book Camera"
              >
                {/* Glow backdrop effect */}
                <div className="absolute -inset-1.5 bg-gradient-to-r from-[#F5B82E]/30 via-[#E0A820]/20 to-[#F5B82E]/30 rounded-3xl blur-xl opacity-70 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

                {/* Video Card Container */}
                <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#F5B82E]/20 group-hover:border-[#F5B82E]/50 transition-all duration-300 bg-[#141414]/90 shadow-2xl shadow-black/80 backdrop-blur-xl group-hover:scale-[1.01]">
                  {/* Floating Top Badge */}
                  <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full text-xs font-medium text-white/90 shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-[#F5B82E] animate-pulse" />
                    <span>360° Exploded View</span>
                  </div>

                  {/* Video player */}
                  <video
                    src="/hero-camera-loop.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-auto aspect-video sm:aspect-[4/3] lg:aspect-video object-cover rounded-2xl block"
                  />
                </div>
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* ─── CAMERA COLLECTION ──────────────────────────────────────────── */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="reveal-up text-center mb-14">
            <div className="inline-flex items-center gap-2 text-[#F5B82E] text-xs font-bold uppercase tracking-wider mb-2 bg-[#F5B82E]/10 px-3.5 py-1.5 rounded-full">
              <Camera size={14} /> Available Inventory
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              Professional Camera Fleet
            </h2>
            <p className="text-[#888888] mt-2 max-w-xl mx-auto text-sm">
              All camera bodies come equipped with high-speed memory cards, battery charger, and carrying bag.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
            {cameras.slice(0, 6).map((camera, i) => (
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
                      <div className="relative text-center">
                        <Camera size={36} className="text-[#333333] mx-auto sm:w-14 sm:h-14" />
                        <span className="text-[#666666] text-[10px] sm:text-xs font-bold tracking-widest uppercase mt-1 sm:mt-2 block">
                          {camera.category}
                        </span>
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
                      <h3 className="text-white font-bold text-xs sm:text-base lg:text-lg group-hover:text-[#F5B82E] transition-colors line-clamp-1">
                        {camera.name}
                      </h3>
                      <span className="text-[#F5B82E] font-black font-mono text-xs sm:text-sm lg:text-base whitespace-nowrap">
                        {camera.pricePerDay > 0 ? `₹${camera.pricePerDay}/day` : 'Custom Rate'}
                      </span>
                    </div>
                    <p className="text-[#888888] text-[10px] sm:text-xs leading-relaxed line-clamp-2 mb-2 sm:mb-4">
                      {camera.description}
                    </p>

                    <div className="flex flex-wrap gap-1 sm:gap-1.5 mb-1 sm:mb-2">
                      {camera.specs.slice(0, 2).map((spec, sIdx) => (
                        <span key={sIdx} className="px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg bg-[#202020] border border-[#2A2A2A] text-[#AAAAAA] text-[9px] sm:text-[11px] font-medium whitespace-nowrap">
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 pt-0 sm:p-5 sm:pt-0 lg:p-6 lg:pt-0">
                  <div className="flex gap-1.5 sm:gap-2.5 pt-2 sm:pt-4 border-t border-[#242424]">
                    <Link
                      to={`/cameras/${camera.id}`}
                      className="flex-1 text-center text-[10px] sm:text-xs font-semibold text-[#888888] border border-[#2E2E2E] py-1.5 sm:py-3 rounded-lg sm:rounded-xl hover:text-white hover:border-[#F5B82E]/40 transition-colors truncate px-1"
                    >
                      <span className="sm:hidden">Details</span>
                      <span className="hidden sm:inline">View Specs</span>
                    </Link>
                    <Link
                      to={`/book?camera=${camera.id}`}
                      className="flex-1 text-center text-[10px] sm:text-xs font-extrabold bg-[#F5B82E] text-[#111111] py-1.5 sm:py-3 rounded-lg sm:rounded-xl hover:bg-[#E0A820] transition-colors shadow-lg shadow-[#F5B82E]/15 truncate px-1"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="reveal-up reveal-delay-200 text-center mt-12">
            <Link
              to="/cameras"
              className="inline-flex items-center gap-2 text-white bg-[#1C1C1C] border border-[#2A2A2A] hover:border-[#F5B82E]/50 px-6 py-3 rounded-xl transition-all font-semibold text-sm"
            >
              <span>Explore All Cameras & Lenses</span>
              <ArrowRight size={16} className="text-[#F5B82E]" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ───────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-20 bg-[#111111]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="reveal-up text-center mb-14">
            <div className="inline-flex items-center gap-2 text-[#F5B82E] text-xs font-bold uppercase tracking-wider mb-2 bg-[#F5B82E]/10 px-3.5 py-1.5 rounded-full">
              Seamless Workflow
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              How Renting Works
            </h2>
            <p className="text-[#888888] mt-2 max-w-xl mx-auto text-sm">
              We have eliminated tedious forms. Reserve in 4 simple steps without upfront online card payment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step, idx) => {
              const delays = ['reveal-delay-100', 'reveal-delay-200', 'reveal-delay-300', 'reveal-delay-400']
              return (
                <div
                  key={step.no}
                  className={`reveal-up ${delays[idx % 4]} bg-[#161616] border border-[#242424] rounded-2xl p-6 hover:border-[#F5B82E]/30 transition-all`}
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-[#F5B82E] to-[#E0A820] rounded-xl flex items-center justify-center text-[#111111] font-black text-lg mb-4 shadow-lg shadow-[#F5B82E]/20">
                    {step.no}
                  </div>
                  <h3 className="text-white font-bold text-base mb-2">{step.title}</h3>
                  <p className="text-[#888888] text-xs leading-relaxed">{step.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ─── WHY CHOOSE RGR ─────────────────────────────────────────────── */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="reveal-up text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              Why Creators Choose RGR
            </h2>
            <p className="text-[#888888] text-sm mt-2">Trusted by wedding photographers, filmmakers, and students across Coimbatore</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, idx) => {
              const Icon = f.icon
              const delays = ['reveal-delay-100', 'reveal-delay-200', 'reveal-delay-300', 'reveal-delay-400']
              return (
                <div
                  key={f.title}
                  className={`reveal-up ${delays[idx % 4]} bg-[#161616] border border-[#242424] rounded-2xl p-6 hover:border-[#F5B82E]/30 transition-all`}
                >
                  <div className="w-12 h-12 bg-[#F5B82E]/10 rounded-xl flex items-center justify-center mb-4 text-[#F5B82E]">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-white font-bold mb-2 text-base">{f.title}</h3>
                  <p className="text-[#888888] text-xs leading-relaxed">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ─── ACCESSORIES BAR ────────────────────────────────────────────── */}
      <section className="py-16 bg-[#111111]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="reveal-up flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Essential Production Gear
              </h2>
              <p className="text-[#888888] text-xs sm:text-sm mt-1">Available as quick add-ons during checkout</p>
            </div>
            <Link
              to="/book"
              className="text-xs font-bold text-[#F5B82E] hover:underline flex items-center gap-1"
            >
              Add with Booking <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {ADDITIONAL_ITEMS.map((item, idx) => {
              const delayClass = `reveal-delay-${((idx % 6) + 1) * 75}`
              return (
                <div
                  key={item.id}
                  className={`reveal-up ${delayClass} p-4 rounded-xl bg-[#161616] border border-[#242424] text-center hover:border-[#F5B82E]/30 transition-all`}
                >
                  <div className="font-semibold text-white text-xs mb-1">{item.label}</div>
                  <div className="text-[#F5B82E] font-mono text-xs font-bold">₹{item.price}/day</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ─── DIRECT WHATSAPP BANNER ─────────────────────────────────────── */}
      <section className="py-20 bg-[#0D0D0D]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="reveal-scale bg-gradient-to-br from-[#1C1C1C] to-[#141414] border border-[#282828] rounded-3xl p-8 sm:p-14">
            <div className="w-16 h-16 bg-[#25D366]/10 border border-[#25D366]/20 rounded-full flex items-center justify-center mx-auto mb-5 text-[#25D366]">
              <MessageCircle size={32} />
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mb-3">
              Need Instant Help or a Custom Package?
            </h2>
            <p className="text-[#888888] max-w-md mx-auto mb-8 text-sm">
              Our camera experts are on WhatsApp to confirm equipment availability or assist with custom lens setups.
            </p>
            <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
              <a
                href={getWhatsAppLink(PHONE, 'Hi RGR Camera Rental, I need help with equipment availability.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-white px-7 py-3.5 rounded-xl font-bold hover:bg-[#1ebe57] transition-all shadow-lg shadow-[#25D366]/20 text-sm"
              >
                <MessageCircle size={18} />
                <span>Chat on WhatsApp</span>
              </a>
              <Link
                to="/book"
                className="inline-flex items-center justify-center gap-2 bg-[#F5B82E] text-[#111111] px-7 py-3.5 rounded-xl font-bold hover:bg-[#E0A820] transition-all text-sm"
              >
                <Camera size={18} />
                <span>Book Gear Online</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
