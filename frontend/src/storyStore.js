// The story travels inside the frontend bundle. Vercel builds this app with
// frontend/ as its root, so a build cannot reach backend/: importing the
// chapters from there breaks the deploy. backend/data/story.json stays the
// backend's copy and story-copies.test.js keeps the two byte-identical.
import story from './data/story.json'

export { story }
export const STORY_KEY = 'vnstack.story'
const ids = new Set(story.fr.chapters.map((chapter) => chapter.id))

export function readStory() {
  let saved
  try { saved = JSON.parse(localStorage.getItem(STORY_KEY)) } catch { /* start a fresh reading */ }
  return {
    completed: Array.isArray(saved?.completed) ? [...new Set(saved.completed.filter((id) => ids.has(id)))] : [],
    selectedId: ids.has(saved?.selectedId) ? saved.selectedId : story.fr.chapters[0].id,
    largeText: saved?.largeText === true,
    muted: saved?.muted !== false,
  }
}

export function saveStory(progress) {
  try {
    localStorage.setItem(STORY_KEY, JSON.stringify(progress))
    return true
  } catch { return false }
}

// An invitation based on the local calendar day; nothing expires or locks.
export function suggestedChapter(date = new Date()) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  return story.fr.chapters[day % story.fr.chapters.length].id
}
