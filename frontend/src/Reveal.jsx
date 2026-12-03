// Fade + rise driven by SCROLL POSITION (intersection ratio), not fired once
// on load: elements track the viewport both ways. Disabled under
// prefers-reduced-motion: content is simply visible.
import { useEffect, useRef } from 'react'

const EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)'

export default function Reveal({ children, className = '', as: Tag = 'div' }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduced = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (
      typeof IntersectionObserver === 'undefined' ||
      reduced
    ) {
      el.style.opacity = '1'
      el.style.transform = 'none'
      el.style.transition = 'none'
      return
    }
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const ratio = Math.min(1, entry.intersectionRatio)
          el.style.opacity = String(Math.min(1, ratio * 1.8))
          el.style.transform = `translateY(${(1 - ratio) * 26}px)`
        }
      },
      { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <Tag
      ref={ref}
      className={`reveal ${className}`.trim()}
      style={{
        opacity: 0,
        transform: 'translateY(26px)',
        transition: `opacity 0.25s ${EASE}, transform 0.25s ${EASE}`,
      }}
    >
      {children}
    </Tag>
  )
}
