// Fog peephole: an irregular polygon, deterministic per exhibit id.
// The aperture is small while the exhibit is veiled; on reveal it grows to
// cover the whole frame, so a single clip-path transition does the work.
export function peephole(id) {
  let seed = 0
  for (let i = 0; i < id.length; i += 1) {
    seed = (seed * 31 + id.charCodeAt(i)) % 2147483647
  }
  const rand = () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  const cx = 42 + rand() * 16 // 42-58% horizontal centre
  const cy = 40 + rand() * 20 // 40-60% vertical centre
  const sides = 7
  // one fixed irregular shape, scaled between the two phases so the
  // clip-path interpolation morphs smoothly
  const shape = []
  for (let i = 0; i < sides; i += 1) {
    shape.push({
      angle: (i / sides) * Math.PI * 2 + rand() * 0.5,
      jitter: 0.72 + rand() * 0.56,
    })
  }
  const ring = (radius) => `polygon(${shape
    .map((p) => {
      const x = cx + Math.cos(p.angle) * radius * p.jitter
      const y = cy + Math.sin(p.angle) * radius * p.jitter
      return `${x.toFixed(2)}% ${y.toFixed(2)}%`
    })
    .join(', ')})`
  return { aperture: ring(7), open: ring(170) }
}
