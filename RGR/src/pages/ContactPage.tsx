import { Phone, Mail, MapPin, Clock, MessageSquare, ArrowRight, ShieldCheck } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { Link } from 'react-router-dom'
import { getWhatsAppLink } from '../lib/utils'

const PHONE = '+91 86104 42279'
const EMAIL = 'rgrcamerarental@gmail.com'

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <Navbar />
      <div className="pt-28 pb-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="reveal-up text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-extrabold text-white">
              Get in Touch
            </h1>
            <p className="text-[#888888] mt-3 max-w-xl mx-auto text-sm sm:text-base">
              Have questions regarding equipment availability, custom rental packages, or store pickup? Reach out directly.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Contact cards */}
            <div className="space-y-4">
              {/* WhatsApp */}
              <a
                href={getWhatsAppLink(PHONE, 'Hi RGR Camera Rental, I have an inquiry about renting a camera.')}
                target="_blank"
                rel="noopener noreferrer"
                className="reveal-up reveal-delay-100 group flex items-start gap-4 bg-[#161616] border border-[#242424] rounded-2xl p-5 hover:border-[#25D366]/40 transition-all shadow-md"
              >
                <div className="w-12 h-12 bg-[#25D366]/10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-[#25D366]/20 transition-colors text-[#25D366]">
                  <MessageSquare size={22} />
                </div>
                <div>
                  <div className="text-white font-bold text-sm">Direct WhatsApp Support</div>
                  <div className="text-[#888888] text-xs mt-0.5">{PHONE}</div>
                  <div className="text-[#25D366] text-xs font-semibold mt-1">Instant reply & availability check</div>
                </div>
              </a>

              {/* Phone */}
              <a
                href={`tel:${PHONE}`}
                className="reveal-up reveal-delay-150 group flex items-start gap-4 bg-[#161616] border border-[#242424] rounded-2xl p-5 hover:border-[#F5B82E]/40 transition-all shadow-md"
              >
                <div className="w-12 h-12 bg-[#F5B82E]/10 rounded-xl flex items-center justify-center flex-shrink-0 text-[#F5B82E]">
                  <Phone size={22} />
                </div>
                <div>
                  <div className="text-white font-bold text-sm">Phone Call</div>
                  <div className="text-[#888888] text-xs mt-0.5">{PHONE}</div>
                  <div className="text-[#F5B82E] text-xs font-semibold mt-1">Available 8:00 AM – 9:00 PM daily</div>
                </div>
              </a>

              {/* Email */}
              <a
                href={`mailto:${EMAIL}`}
                className="reveal-up reveal-delay-200 group flex items-start gap-4 bg-[#161616] border border-[#242424] rounded-2xl p-5 hover:border-[#F5B82E]/40 transition-all shadow-md"
              >
                <div className="w-12 h-12 bg-[#F5B82E]/10 rounded-xl flex items-center justify-center flex-shrink-0 text-[#F5B82E]">
                  <Mail size={22} />
                </div>
                <div>
                  <div className="text-white font-bold text-sm">Email Inquiries</div>
                  <div className="text-[#888888] text-xs mt-0.5">{EMAIL}</div>
                  <div className="text-[#AAAAAA] text-xs mt-1">For corporate or multi-day shoot quotes</div>
                </div>
              </a>

              {/* Location */}
              <div className="reveal-up reveal-delay-250 flex items-start gap-4 bg-[#161616] border border-[#242424] rounded-2xl p-5">
                <div className="w-12 h-12 bg-[#F5B82E]/10 rounded-xl flex items-center justify-center flex-shrink-0 text-[#F5B82E]">
                  <MapPin size={22} />
                </div>
                <div>
                  <div className="text-white font-bold text-sm">Store Location</div>
                  <div className="text-[#888888] text-xs mt-0.5">Gandhipuram, Coimbatore, Tamil Nadu 641012</div>
                  <div className="text-[#777777] text-xs mt-1">Central access near Gandhipuram bus stand</div>
                </div>
              </div>

              {/* Hours */}
              <div className="reveal-up reveal-delay-300 flex items-start gap-4 bg-[#161616] border border-[#242424] rounded-2xl p-5">
                <div className="w-12 h-12 bg-[#F5B82E]/10 rounded-xl flex items-center justify-center flex-shrink-0 text-[#F5B82E]">
                  <Clock size={22} />
                </div>
                <div>
                  <div className="text-white font-bold text-sm">Operating Hours</div>
                  <div className="text-[#888888] text-xs mt-0.5">Monday to Sunday: 8:00 AM – 9:00 PM</div>
                </div>
              </div>
            </div>

            {/* Info panel */}
            <div className="reveal-scale reveal-delay-200 bg-[#161616] border border-[#242424] rounded-3xl p-7 flex flex-col justify-between shadow-xl">
              <div>
                <h2 className="text-white font-extrabold text-2xl mb-3">
                  RGR Camera Rental
                </h2>
                <p className="text-[#888888] text-sm leading-relaxed mb-6">
                  Based in Coimbatore, RGR Camera Rental provides photographers, wedding cinematographers, students, and content creators with fully tested DSLR gear and accessories.
                </p>

                <div className="space-y-3 pt-2 border-t border-[#242424]">
                  <div className="flex items-center gap-2.5 text-xs text-[#CCCCCC]">
                    <ShieldCheck size={16} className="text-[#F5B82E]" />
                    Genuine Canon & Nikon DSLRs with original sensors
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#CCCCCC]">
                    <ShieldCheck size={16} className="text-[#F5B82E]" />
                    Telephoto and wide-angle zoom lens bundles
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#CCCCCC]">
                    <ShieldCheck size={16} className="text-[#F5B82E]" />
                    Tripods, wireless mics, speedlites & reflectors available
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#CCCCCC]">
                    <ShieldCheck size={16} className="text-[#F5B82E]" />
                    Automated WhatsApp booking confirmation code
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-[#242424]">
                <Link
                  to="/book"
                  className="w-full text-center bg-[#F5B82E] text-[#111111] py-3.5 rounded-xl font-extrabold hover:bg-[#E0A820] transition-colors flex items-center justify-center gap-2 text-sm shadow-lg shadow-[#F5B82E]/20"
                >
                  <span>Book Equipment Online</span>
                  <ArrowRight size={16} />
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
