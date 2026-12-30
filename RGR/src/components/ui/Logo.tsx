import { cn } from '../../lib/utils'

interface LogoProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  theme?: 'dark' | 'light'
}

export default function Logo({ className, size = 'md', theme = 'dark' }: LogoProps) {
  const sizes = {
    sm: { outer: 'w-9 h-9', text: 'text-lg' },
    md: { outer: 'w-11 h-11', text: 'text-xl' },
    lg: { outer: 'w-16 h-16', text: 'text-3xl' },
  }

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {/* Official RGR Camera Rental Logo */}
      <img
        src="/rgr-logo.png"
        alt="RGR Camera Rental"
        className={cn(
          'rounded-full object-contain bg-black flex-shrink-0 shadow-lg shadow-[#F5B82E]/20 border border-[#F5B82E]/40 transition-transform duration-200 hover:scale-105',
          sizes[size].outer
        )}
      />

      {/* Text */}
      <div>
        <div className={cn(
          'font-black leading-none tracking-tight',
          theme === 'dark' ? 'text-white' : 'text-[#171717]',
          sizes[size].text
        )} style={{ fontFamily: 'Manrope, sans-serif' }}>
          RGR
          <span className="text-[#F5B82E]"> Camera</span>
        </div>
        <div className={cn(
          'text-xs font-medium tracking-widest uppercase mt-0.5',
          theme === 'dark' ? 'text-[#8E8E8E]' : 'text-[#747474]'
        )}>
          Rental · Coimbatore
        </div>
      </div>
    </div>
  )
}
