import { Link } from 'react-router-dom'
import { Phone, Mail, MessageCircle, MapPin, Clock, Lock } from 'lucide-react'
import Logo from '../ui/Logo'
import { t } from '../../lib/translations'
import { getWhatsAppLink } from '../../lib/utils'

const PHONE = '+91 86104 42279'
const EMAIL = 'rgrcamerarental@gmail.com'

export default function Footer() {
  return (
    <footer className="bg-[#0A0A0A] border-t border-[#1E1E1E]">
      {/* WhatsApp CTA Banner */}
      <div className="reveal-up bg-gradient-to-r from-[#F5B82E]/10 via-[#F5B82E]/5 to-[#F5B82E]/10 border-b border-[#F5B82E]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-white">
                Ready to Shoot Your Next Project?
              </h3>
              <p className="text-[#888888] mt-1 text-sm">
                Chat with our camera specialists on WhatsApp for instant equipment availability & package advice.
              </p>
            </div>
            <a
              href={getWhatsAppLink(PHONE, 'Hi, I want to rent a camera from RGR Camera Rental')}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-[#25D366] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#1ebe57] transition-colors shadow-lg shadow-[#25D366]/20 whitespace-nowrap"
            >
              <MessageCircle size={20} />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="reveal-up reveal-delay-100 lg:col-span-2">
            <Logo size="md" />
            <p className="mt-4 text-[#888888] text-sm leading-relaxed max-w-md">
              {t.common.footerNote}
            </p>
            <div className="flex items-center gap-3 mt-5">
              <a href="#" aria-label="Instagram" className="w-9 h-9 rounded-lg bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center text-[#747474] hover:text-[#F5B82E] hover:border-[#F5B82E]/30 transition-all">
                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </a>
              <a href="#" aria-label="YouTube" className="w-9 h-9 rounded-lg bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center text-[#747474] hover:text-[#F5B82E] hover:border-[#F5B82E]/30 transition-all">
                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/>
                  <polygon points="10 15 15 12 10 9 10 15"/>
                </svg>
              </a>
              <a
                href={getWhatsAppLink(PHONE)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-lg bg-[#1C1C1C] border border-[#2A2A2A] flex items-center justify-center text-[#747474] hover:text-[#25D366] hover:border-[#25D366]/30 transition-all"
              >
                <MessageCircle size={16} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="reveal-up reveal-delay-200">
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              Quick Links
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: 'Home', href: '/' },
                { label: 'All Cameras', href: '/cameras' },
                { label: 'Book Equipment', href: '/book' },
                { label: 'Rental Guidelines', href: '/rental-rules' },
                { label: 'Store Contact', href: '/contact' },
              ].map(link => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-[#888888] hover:text-[#F5B82E] text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="reveal-up reveal-delay-300">
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              Store Contact
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href={`tel:${PHONE}`}
                  className="flex items-start gap-2.5 text-[#888888] hover:text-white text-sm transition-colors"
                >
                  <Phone size={15} className="mt-0.5 flex-shrink-0 text-[#F5B82E]" />
                  <span>{PHONE}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${EMAIL}`}
                  className="flex items-start gap-2.5 text-[#888888] hover:text-white text-sm transition-colors"
                >
                  <Mail size={15} className="mt-0.5 flex-shrink-0 text-[#F5B82E]" />
                  <span>{EMAIL}</span>
                </a>
              </li>
              <li>
                <div className="flex items-start gap-2.5 text-[#888888] text-sm">
                  <MapPin size={15} className="mt-0.5 flex-shrink-0 text-[#F5B82E]" />
                  <span>Gandhipuram, Coimbatore, Tamil Nadu</span>
                </div>
              </li>
              <li>
                <div className="flex items-start gap-2.5 text-[#888888] text-sm">
                  <Clock size={15} className="mt-0.5 flex-shrink-0 text-[#F5B82E]" />
                  <span>Mon–Sun: 8:00 AM – 9:00 PM</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="reveal-up reveal-delay-200 mt-10 pt-6 border-t border-[#1E1E1E] flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-[#666666] text-xs text-center">
            {t.common.copyright}
          </p>
          <div className="flex items-center gap-3 text-[#666666] text-xs">
            <span>Professional Camera & Lens Rental in Coimbatore</span>
            <span className="text-[#333333]">•</span>
            <Link
              to="/admin/login"
              className="text-[#666666] hover:text-[#F5B82E] transition-colors flex items-center gap-1.5 py-1 px-2 rounded hover:bg-white/5"
            >
              <Lock size={12} className="text-[#F5B82E]" />
              <span>Admin Portal</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
