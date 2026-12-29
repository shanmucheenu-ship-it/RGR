import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, Camera } from 'lucide-react'
import Logo from '../ui/Logo'
import PillNav, { type PillNavItem } from '../ui/PillNav'
import { cn } from '../../lib/utils'

interface NavLinkItem {
  label: string
  href: string
}

const navLinks: NavLinkItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Cameras', href: '/cameras' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Rental Rules', href: '/rental-rules' },
  { label: 'Contact', href: '/contact' },
]

const RouterLink = ({ href, to, children, ...props }: any) => {
  const target = to || href || '#'
  return (
    <Link to={target} {...props}>
      {children}
    </Link>
  )
}

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  const [prevPath, setPrevPath] = useState(location.pathname)
  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname)
    setOpen(false)
  }

  const activeHref = location.pathname === '/' && location.hash ? `/${location.hash}` : location.pathname

  const handleItemClick = (item: PillNavItem) => {
    if (item.href === '/#how-it-works' && location.pathname === '/') {
      const el = document.getElementById('how-it-works')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <header className={cn(
      'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
      scrolled
        ? 'bg-[#111111]/95 backdrop-blur-md border-b border-[#2A2A2A] shadow-xl shadow-black/20'
        : 'bg-transparent'
    )}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex-shrink-0">
            <Logo size="sm" />
          </Link>

          {/* Desktop nav with React Bits PillNav */}
          <div className="hidden md:flex items-center">
            <PillNav
              items={navLinks}
              activeHref={activeHref}
              linkComponent={RouterLink}
              theme="dark"
              layout="joined"
              itemStyle="pill"
              hoverEffect="fill"
              indicator="dot"
              highlightColor="#F5B82E"
              highlightTextColor="#111111"
              surface="glass"
              size="md"
              onItemClick={handleItemClick}
            />
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/book"
              className="flex items-center gap-2 bg-[#F5B82E] text-[#111111] px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#E0A820] transition-all duration-200 shadow-lg shadow-[#F5B82E]/20"
            >
              <Camera size={16} />
              Book Now
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setOpen(o => !o)}
            className="md:hidden p-2 rounded-lg text-[#888888] hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Toggle menu"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div className={cn(
        'md:hidden transition-all duration-300 overflow-hidden',
        open ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'
      )}>
        <div className="bg-[#111111]/98 backdrop-blur-md border-b border-[#2A2A2A] px-4 pb-4 space-y-1">
          {navLinks.map(link => (
            <Link
              key={link.href}
              to={link.href}
              className={cn(
                'block px-4 py-3 rounded-lg text-sm font-medium transition-colors',
                location.pathname === link.href
                  ? 'text-[#F5B82E] bg-[#F5B82E]/10'
                  : 'text-[#888888] hover:text-white hover:bg-white/5'
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/book"
            className="flex items-center justify-center gap-2 bg-[#F5B82E] text-[#111111] px-5 py-3 rounded-xl text-sm font-bold hover:bg-[#E0A820] transition-colors mt-3"
          >
            <Camera size={16} />
            Book Now
          </Link>
        </div>
      </div>
    </header>
  )
}
