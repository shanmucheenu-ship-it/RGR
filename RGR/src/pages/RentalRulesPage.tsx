import { Shield, ArrowRight, Camera } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { Link } from 'react-router-dom'

const rules = [
  {
    no: '01',
    title: 'Mandatory Government Photo ID',
    desc: 'You must present an original government-issued photo ID (Aadhaar Card, Voter ID, or Driving License) during equipment pickup at our store. A digital copy or photocopy alone is not accepted.',
  },
  {
    no: '02',
    title: 'Contact Verification & Reference',
    desc: 'First-time renters must provide an active alternate mobile number or relative reference. Our team performs a brief, one-minute verification call prior to dispatch.',
  },
  {
    no: '03',
    title: 'Safe Handling & Sensor Care',
    desc: 'Equipment is handed over fully tested, sensor-cleaned, and scratch-free. Renters are responsible for safe transit, using the provided padded camera bag and avoiding exposure to rain, sand, or extreme heat.',
  },
  {
    no: '04',
    title: 'Rental Slots & Punctual Return',
    desc: 'Standard rentals are booked on a 24-hour cycle. Extensions must be requested at least 4 hours in advance to prevent clashes with reserved bookings.',
  },
  {
    no: '05',
    title: 'Batteries, Memory Cards & Accessories',
    desc: 'All rented cameras come with an original battery, high-speed SD card, and wall charger. Please return all included cables and lens caps.',
  },
  {
    no: '06',
    title: 'Payment & Pickup Code',
    desc: 'No advance online payment is required when reserving. Present your official Booking Code received on WhatsApp at our store desk and settle payment upon pickup.',
  },
]

export default function RentalRulesPage() {
  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar />
      <div className="pt-28 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="reveal-up text-center mb-12">
            <div className="inline-flex items-center gap-2 text-[#F5B82E] text-xs font-bold uppercase tracking-wider mb-3 bg-[#F5B82E]/10 px-3.5 py-1.5 rounded-full">
              <Shield size={14} /> Store Policies
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white">
              Rental Rules & Guidelines
            </h1>
            <p className="text-[#888888] mt-3 max-w-xl mx-auto text-sm sm:text-base">
              Clear, transparent store policies to ensure a smooth, worry-free rental experience for all creators.
            </p>
          </div>

          {/* Important Highlight */}
          <div className="reveal-up reveal-delay-100 bg-amber-950/20 border border-amber-500/30 rounded-2xl p-5 mb-8 flex items-start gap-4">
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center flex-shrink-0 text-amber-400">
              <Shield size={20} />
            </div>
            <div>
              <h3 className="text-amber-300 font-bold text-sm mb-1">
                Original Government Photo ID Required at Pickup
              </h3>
              <p className="text-amber-300/80 text-xs leading-relaxed">
                Please bring your original physical Aadhaar Card, Driving License, or Voter ID when collecting your reserved gear at our Gandhipuram store.
              </p>
            </div>
          </div>

          {/* Rules List */}
          <div className="space-y-4">
            {rules.map((rule, idx) => (
              <div
                key={rule.no}
                className={`reveal-up reveal-delay-${((idx % 4) + 1) * 75} bg-[#161616] border border-[#242424] rounded-2xl p-6 hover:border-[#F5B82E]/30 transition-colors`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-9 h-9 bg-gradient-to-br from-[#F5B82E] to-[#E0A820] rounded-xl flex items-center justify-center text-[#111111] font-black text-xs font-mono shadow-md shadow-[#F5B82E]/20">
                    {rule.no}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-bold text-base mb-1">{rule.title}</h3>
                    <p className="text-[#888888] text-xs leading-relaxed">{rule.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Book CTA */}
          <div className="reveal-scale reveal-delay-150 mt-12 text-center bg-[#161616] border border-[#242424] rounded-2xl p-8 sm:p-10 shadow-xl">
            <h3 className="text-white font-extrabold text-xl mb-2">
              Ready to Book Your Camera?
            </h3>
            <p className="text-[#888888] text-xs sm:text-sm mb-6 max-w-md mx-auto">
              Our online booking takes under a minute with zero upfront card payment required.
            </p>
            <Link
              to="/book"
              className="inline-flex items-center gap-2 bg-[#F5B82E] text-[#111111] px-8 py-3.5 rounded-xl font-extrabold text-sm hover:bg-[#E0A820] transition-colors shadow-lg shadow-[#F5B82E]/20"
            >
              <Camera size={16} />
              <span>Book Equipment Online</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
