import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * ScrollRevealManager
 * Automatically initializes IntersectionObserver to animate elements as they enter the viewport.
 * - Handles route transitions & auto-scroll to top
 * - Observes elements with `.reveal`, `.reveal-up`, `.reveal-scale`, `.reveal-fade`, or `[data-reveal]`
 * - Automatically registers sections and major cards for smooth scroll-reveal across the whole web app
 * - Watches DOM mutations for dynamic content / lazy loaded components
 */
export default function ScrollRevealManager() {
  const { pathname } = useLocation()

  // Scroll to top on page navigation
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      {
        root: null,
        rootMargin: '0px 0px -40px 0px',
        threshold: 0.08,
      }
    )

    // Elements to observe
    const observeElements = () => {
      // 1. Explicit reveal targets
      const targets = document.querySelectorAll<HTMLElement>(
        '.reveal, .reveal-up, .reveal-scale, .reveal-fade, [data-reveal]:not(.is-revealed)'
      )
      targets.forEach((el) => {
        if (!el.classList.contains('is-revealed')) {
          observer.observe(el)
        }
      })

      // 2. Auto-reveal sections that don't have no-reveal class
      const autoSections = document.querySelectorAll<HTMLElement>(
        'section:not(.no-reveal):not(.reveal):not(.reveal-up):not(.is-revealed)'
      )
      autoSections.forEach((el) => {
        el.classList.add('reveal-up')
        observer.observe(el)
      })
    }

    // Initial pass (short delay to let React DOM settle)
    const timer = setTimeout(observeElements, 50)

    // MutationObserver to capture dynamically injected elements
    const mutationObserver = new MutationObserver(() => {
      observeElements()
    })

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    })

    return () => {
      clearTimeout(timer)
      observer.disconnect()
      mutationObserver.disconnect()
    }
  }, [pathname])

  return null
}
