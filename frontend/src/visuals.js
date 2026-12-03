import { useEffect, useState, useSyncExternalStore } from 'react'
import { roomAccent } from './museum.js'
const colours = new Map()
const listeners = new Set()
export const idHash = (id) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0)
// Sample the central half of the same-origin image once, on its first load.
export function sampleAccent(image, id) {
  if (colours.has(id) || !image.naturalWidth) return
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 12
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(image, image.naturalWidth / 4, image.naturalHeight / 4, image.naturalWidth / 2, image.naturalHeight / 2, 0, 0, 12, 12)
    const pixels = ctx.getImageData(0, 0, 12, 12).data
    const sums = [0, 0, 0]
    for (let i = 0; i < pixels.length; i += 4) for (let c = 0; c < 3; c++) sums[c] += pixels[i + c] / 144 / 255
    const [r, g, b] = sums, max = Math.max(...sums), min = Math.min(...sums), d = max - min
    const l = (max + min) / 2
    let h = d === 0 ? idHash(id) % 360 : max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4)
    h = (h + 360) % 360
    const s = d === 0 ? .4 : d / (1 - Math.abs(2 * l - 1))
    colours.set(id, `hsl(${Math.round(h)} ${Math.round(Math.max(.38, Math.min(.7, s)) * 100)}% 72%)`)
    listeners.forEach((notify) => notify())
  } catch { /* Missing or CORS-blocked images retain their room accent. */ }
}
export function useExhibitAccent(exhibit) {
  return useSyncExternalStore((notify) => { listeners.add(notify); return () => listeners.delete(notify) },
    () => colours.get(exhibit?.id) || roomAccent(exhibit?.room))
}
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!media) return
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}
export function useScrollPosition(ref) {
  const reduced = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || reduced) return
    let frame = 0
    const update = () => {
      frame = 0
      const bounds = el.getBoundingClientRect()
      el.style.setProperty('--scroll', Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight + bounds.height))))
      el.style.setProperty('--entrance', Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight * .35))))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule) }
  }, [ref, reduced])
}
