import { Shield, ArrowRight, Camera, MapPin, Phone, AlertTriangle } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { Link } from 'react-router-dom'

const rules = [
  {
    no: '01',
    title: '23-Hour Rental Cycle (23hr / Day)',
    desc: 'One-day rental is valid for 23 hours only. (23 மணி நேரத்திற்கு மட்டுமே ஒரு நாள் வாடகை பொருந்தும்.)',
  },
  {
    no: '02',
    title: 'Late Return Fee — ₹100 / Hour',
    desc: 'Any delay beyond 23 hours will be charged at ₹100 per hour. (23 மணி நேரத்திலிருந்து தாமதமானால் 1 மணி நேரத்திற்கு ₹100 வசூலிக்கப்படும்.)',
  },
  {
    no: '03',
    title: '50% Advance Above ₹2,000',
    desc: 'If the total rental amount exceeds ₹2,000, a 50% advance payment is required. (₹2,000க்கு மேல் சென்றால் 50% முன்பணம் செலுத்த வேண்டும்.)',
  },
  {
    no: '04',
    title: '2-Hour Pickup Window (Auto-Cancel)',
    desc: 'If the camera is not collected within 2 hours of your scheduled pickup time, the booking will be automatically cancelled. (குறிப்பிட்ட நேரத்திலிருந்து 2 மணி நேரத்திற்குள் எடுக்கவில்லை என்றால் Booking தானாகவே ரத்து செய்யப்படும்.)',
  },
  {
    no: '05',
    title: 'Pickup Timing Calculation',
    desc: 'Even if picked up up to 2 hours late, the rental period starts from your booked time. If picked up up to 1 hour early (unavoidable circumstances only), 23 hours is counted from the actual pickup time.',
  },
  {
    no: '06',
    title: 'Mandatory Original ID Proof (Passport / DL / 3 IDs)',
    desc: 'Passport: 1 original ID is sufficient. Driving Licence: 2 original IDs are sufficient. Without Driving Licence: 3 original ID proofs are mandatory. Customers under 18 must contact management first.',
  },
  {
    no: '07',
    title: 'Coimbatore Local ID Proof Mandatory',
    desc: 'A Coimbatore ID proof is mandatory. Outstation customers must call and confirm with our team before booking. (Coimbatore ID Proof கட்டாயம்; வேறு ஊரைச் சேர்ந்தவர் என்றால் call செய்து உறுதிப்படுத்தவும்.)',
  },
  {
    no: '08',
    title: 'No Colour Xerox, Duplicate, or E-Cards',
    desc: 'Colour photocopies, duplicate cards, or digital e-cards will not be accepted. Only physical original government IDs are valid.',
  },
  {
    no: '09',
    title: 'Camera Settings & Operation',
    desc: 'Customers are expected to operate professional camera settings using their own knowledge.',
  },
  {
    no: '10',
    title: 'Full Responsibility for External Damage',
    desc: 'You are fully responsible for any external physical damage to the camera body, lens, or accessories during the rental period.',
  },
  {
    no: '11',
    title: 'Report Electronic Errors Immediately',
    desc: 'As cameras are sensitive electronic items, inform us immediately if any vibration issue or error code occurs.',
  },
  {
    no: '12',
    title: 'Rain & Moisture Protection',
    desc: 'Handle electronics with utmost care. Avoid using the camera in rain, water splashes, or damp/humid areas.',
  },
  {
    no: '13',
    title: 'Cancellation & ₹100 Re-Booking Advance',
    desc: 'If you cancel a confirmed booking, your next booking will only be confirmed after paying a ₹100 advance (non-refundable if cancelled again).',
  },
  {
    no: '14',
    title: 'Memory Card Must Be Returned',
    desc: 'If you forget to return the memory card along with the camera, the return will not be marked complete until the memory card is handed over.',
  },
  {
    no: '15',
    title: 'Copy Your Own Photos',
    desc: 'Please copy/back up your photos before returning the gear. We do not provide photo copying or data transfer services at the shop.',
  },
  {
    no: '16',
    title: 'Management Decision Is Final',
    desc: 'In case of any rule violation or misconduct, the decision taken by RGR Camera Rental management is final.',
  },
  {
    no: '17',
    title: 'Original ID Returned Only After Full Handover',
    desc: 'Your original ID proofs will only be returned once every rented item and accessory has been completely returned and checked.',
  },
  {
    no: '18',
    title: 'Advance for Rentals Over 3 Days',
    desc: 'No advance payment for standard bookings — however, if renting for more than 3 days, 3 days’ advance payment is mandatory. (3 நாட்களுக்கு மேல் எடுத்தால் 3 நாட்கள் முன்பணம் செலுத்த வேண்டும்.)',
  },
  {
    no: '19',
    title: 'Strict Policy Enforcement',
    desc: 'All listed terms and conditions are strictly enforced for every booking. (*Conditions Apply.)',
  },
]

export default function RentalRulesPage() {
  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar />
      <div className="pt-28 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="reveal-up text-center mb-10">
            <div className="inline-flex items-center gap-2 text-[#F5B82E] text-xs font-bold uppercase tracking-wider mb-3 bg-[#F5B82E]/10 px-3.5 py-1.5 rounded-full">
              <Shield size={14} /> Store Policies • Updated 01/08/2026
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white">
              Terms & Conditions
            </h1>
            <p className="text-[#888888] mt-3 max-w-xl mx-auto text-sm sm:text-base">
              Please read all terms and conditions carefully before booking your camera equipment. *Conditions Apply.
            </p>
          </div>

          {/* Relocation & Advance Notice Banner */}
          <div className="reveal-up reveal-delay-75 grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="bg-[#161616] border border-[#F5B82E]/30 rounded-2xl p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 bg-[#F5B82E]/10 rounded-xl flex items-center justify-center flex-shrink-0 text-[#F5B82E]">
                <MapPin size={20} />
              </div>
              <div>
                <h3 className="text-[#F5B82E] font-bold text-sm mb-1">
                  Shop Relocated to Jothipuram
                </h3>
                <p className="text-[#AAAAAA] text-xs leading-relaxed">
                  Jothipuram, Coimbatore • New Office Number:{' '}
                  <a href="tel:+918189888879" className="text-white font-semibold underline">
                    8189888879
                  </a>
                </p>
              </div>
            </div>

            <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center flex-shrink-0 text-amber-400">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-amber-300 font-bold text-sm mb-1">
                  No Advance Payment*
                </h3>
                <p className="text-amber-300/80 text-xs leading-relaxed">
                  முன்பணம் தேவையில்லை — 3 நாட்களுக்கு மேல் எடுத்தால் 3 நாட்கள் முன்பணம் &amp; ₹2,000க்கு மேல் 50% முன்பணம் செலுத்த வேண்டும்.
                </p>
              </div>
            </div>
          </div>

          {/* Rules List */}
          <div className="space-y-3.5">
            {rules.map((rule, idx) => (
              <div
                key={rule.no}
                className={`reveal-up reveal-delay-${((idx % 4) + 1) * 75} bg-[#161616] border border-[#242424] rounded-2xl p-5 sm:p-6 hover:border-[#F5B82E]/30 transition-colors`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-9 h-9 bg-gradient-to-br from-[#F5B82E] to-[#E0A820] rounded-xl flex items-center justify-center text-[#111111] font-black text-xs font-mono shadow-md shadow-[#F5B82E]/20">
                    {rule.no}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-bold text-sm sm:text-base mb-1">{rule.title}</h3>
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
            <p className="text-[#888888] text-xs sm:text-sm mb-6 max-w-md mx-auto flex items-center justify-center gap-2">
              <Phone size={14} className="text-[#F5B82E]" />
              <span>Office: 8189888879 • Jothipuram, Coimbatore</span>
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
