export const ZONES = {
  energy: { x: 180, y: 170, points: '65,65 294,70 300,268 60,272' },
  health: { x: 500, y: 170, points: '385,72 612,65 617,270 380,265' },
  space: { x: 820, y: 170, points: '705,65 935,73 940,265 700,270' },
  society: { x: 180, y: 450, points: '60,345 298,350 294,550 65,555' },
  nature: { x: 500, y: 450, points: '380,350 615,344 611,555 385,549' },
  culture: { x: 820, y: 450, points: '703,347 937,352 932,550 700,556' },
  foyer: { x: 500, y: 660 },
}
export const NEIGHBOURS = {
  foyer: { ArrowUp: 'nature' },
  energy: { ArrowRight: 'health', ArrowDown: 'society' },
  health: { ArrowLeft: 'energy', ArrowRight: 'space', ArrowDown: 'nature' },
  space: { ArrowLeft: 'health', ArrowDown: 'culture' },
  society: { ArrowUp: 'energy', ArrowRight: 'nature' },
  nature: { ArrowUp: 'health', ArrowLeft: 'society', ArrowRight: 'culture', ArrowDown: 'foyer' },
  culture: { ArrowUp: 'space', ArrowLeft: 'nature' },
}
export function roomPath(from, to) {
  const queue = [[from]], seen = new Set([from])
  while (queue.length) {
    const path = queue.shift(), last = path.at(-1)
    if (last === to) return path.slice(1)
    for (const next of Object.values(NEIGHBOURS[last] || {})) if (!seen.has(next)) { seen.add(next); queue.push([...path, next]) }
  }
  return []
}
