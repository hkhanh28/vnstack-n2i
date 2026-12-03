// Museum identity helpers: one accent per room, shared by plan, corridor,
// exhibits and the tour. Room ids come from backend/data/exhibits.json.
export const ROOM_ACCENTS = {
  energy: '#E8A33D',
  health: '#4DB6A0',
  space: '#9A8CF0',
  society: '#E07A5F',
  nature: '#7CB87C',
  culture: '#C96F4A',
}

export const ROOM_ORDER = ['energy', 'health', 'space', 'society', 'nature', 'culture']

export function roomAccent(roomId) {
  return ROOM_ACCENTS[roomId] || '#ABA398'
}

// Gentle gradient pair for image fallbacks, per room.
export function roomGradient(roomId) {
  const base = roomAccent(roomId)
  return `linear-gradient(135deg, ${base}33 0%, ${base}14 55%, rgba(14,17,22,0) 100%)`
}
