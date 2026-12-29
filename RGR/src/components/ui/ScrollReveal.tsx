import React, { useEffect, useRef, useState } from 'react'

interface ScrollRevealProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  className?: string
  delay?: number // in ms (e.g. 100, 200, 300)
  direction?: 'up' | 'scale' | 'fade'
  threshold?: number
  once?: boolean
  as?: React.ElementType
}

/**
 * ScrollReveal Component
 * Wraps content in a hardware-accelerated scroll reveal animation.
 * When scrolled into view, it fades in and rises smoothly from the bottom.
 */
export default function ScrollReveal({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  threshold = 0.1,
  once = true,
  as: Component = 'div',
  style,
  ...rest
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [isRevealed, setIsRevealed] = useState(() => {
    return typeof window !== 'undefined' && typeof IntersectionObserver === 'undefined'
  })

  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsRevealed(true)
            if (once) {
              observer.unobserve(entry.target)
            }
          } else if (!once) {
            setIsRevealed(false)
          }
        })
      },
      {
        threshold,
        rootMargin: '0px 0px -40px 0px',
      }
    )

    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [threshold, once])

  const getVariantClass = () => {
    if (direction === 'scale') return 'reveal-scale'
    if (direction === 'fade') return 'reveal-fade'
    return 'reveal-up'
  }

  const customStyle: React.CSSProperties = {
    ...style,
    ...(delay > 0 ? { transitionDelay: `${delay}ms` } : {}),
  }

  return (
    <Component
      ref={ref}
      data-reveal="true"
      style={customStyle}
      className={`${getVariantClass()} ${isRevealed ? 'is-revealed' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Component>
  )
}
