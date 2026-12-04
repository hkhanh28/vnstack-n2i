// Per-exhibit accent colour (British Museum / Nordiska pattern): averaged from
// the CENTRAL region of the exhibit's image, pushed into a saturated, usable
// lightness range, cached by id, with the room accent as fallback.
// Guards: no canvas (jsdom/tests, old browsers) or failed image -> fallback.
import { useEffect, useState } from 'react'

const cache = new Map()

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      default: h = (r - g) / d + 4
    }
    h /= 6
  }
  return [h, s, l]
}

function hslToRgb(h, s, l) {
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  if (s === 0) {
    const v = Math.round(l * 255)
    return [v, v, v]
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ]
}

export function useExhibitColor(id, src, fallback) {
  const [color, setColor] = useState(fallback)

  useEffect(() => {
    let alive = true
    if (cache.has(id)) {
      setColor(cache.get(id))
      return undefined
    }
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      return undefined
    }
    const canvas = document.createElement('canvas')
    if (!canvas.getContext) return undefined
    const img = new Image()
    img.onload = () => {
      try {
        const size = 40
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        // sample the central region only
        const sx = img.naturalWidth * 0.25
        const sy = img.naturalHeight * 0.25
        const sw = img.naturalWidth * 0.5
        const sh = img.naturalHeight * 0.5
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size)
        const data = ctx.getImageData(0, 0, size, size).data
        let r = 0
        let g = 0
        let b = 0
        let n = 0
        for (let i = 0; i < data.length; i += 4) {
          r += data[i]; g += data[i + 1]; b += data[i + 2]; n += 1
        }
        const [h, s, l] = rgbToHsl(r / n, g / n, b / n)
        const sat = Math.min(0.95, Math.max(0.45, s * 1.6 + 0.15))
        const light = Math.min(0.72, Math.max(0.38, l * 0.55 + 0.3))
        const [rr, gg, bb] = hslToRgb(h, sat, light)
        const out = `rgb(${rr}, ${gg}, ${bb})`
        cache.set(id, out)
        if (alive) setColor(out)
      } catch {
        // canvas tainted or unreadable: keep the fallback
      }
    }
    img.src = src
    return () => {
      alive = false
    }
  }, [id, src, fallback])

  return color
}
