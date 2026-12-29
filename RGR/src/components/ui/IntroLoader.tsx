import { useEffect, useRef, useState } from 'react'

interface IntroLoaderProps {
  onComplete: () => void
}

export default function IntroLoader({ onComplete }: IntroLoaderProps) {
  const [fading, setFading] = useState(false)
  const [isMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  )
  const completedRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const finish = () => {
    if (completedRef.current) return
    completedRef.current = true
    setFading(true)
    window.setTimeout(onComplete, 500)
  }

  useEffect(() => {
    const video = videoRef.current
    if (video) {
      const playPromise = video.play()
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          window.setTimeout(finish, 1200)
        })
      }
    }

    const fallbackTimer = window.setTimeout(finish, 6000)
    return () => window.clearTimeout(fallbackTimer)
  }, [])

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#060604] flex items-center justify-center overflow-hidden transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading RGR Camera Rental"
    >
      <video
        ref={videoRef}
        src={isMobile ? '/cam-intro-mobile.mp4?v=2' : '/cam-intro.mp4?v=2'}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finish}
        onError={finish}
        className="w-full h-full object-cover"
      />

      <div className="absolute bottom-6 left-4 sm:left-1/2 sm:-translate-x-1/2 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/10">
        <span className="w-2 h-2 rounded-full bg-[#F5B82E] animate-pulse shrink-0" />
        <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] text-white/85 font-medium whitespace-nowrap">
          RGR Camera Rental
        </span>
      </div>

      <button
        type="button"
        onClick={finish}
        className="absolute bottom-6 right-4 sm:right-6 px-3.5 py-2 rounded-full text-xs font-medium text-white/75 hover:text-white bg-black/55 hover:bg-black/80 border border-white/15 backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
      >
        Skip
      </button>
    </div>
  )
}
