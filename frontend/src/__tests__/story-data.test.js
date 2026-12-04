import { describe, expect, it } from 'vitest'
import { story } from '../storyStore.js'
import catalogue from '../../../backend/data/exhibits.json'
import milestones from '../../public/data/milestones.json'

describe('the bilingual Eddie story', () => {
  it('keeps locale identities, chronology and real rooms aligned', () => {
    expect(Object.keys(story).sort()).toEqual(['en', 'fr'])
    const rooms = catalogue.rooms.map((room) => room.id).sort()
    for (const locale of Object.values(story)) {
      expect(locale.title).toBeTruthy()
      expect(locale.intro).toBeTruthy()
      expect(locale.chapters).toHaveLength(12)
      expect(new Set(locale.chapters.map((chapter) => chapter.id)).size).toBe(12)
      const years = locale.chapters.map((chapter) => chapter.year)
      expect(years).toEqual([...years].sort((a, b) => a - b))
      expect([years[0], years.at(-1)]).toEqual([2006, 2046])
      expect([...new Set(locale.chapters.map((chapter) => chapter.room_id))].sort()).toEqual(rooms)
    }
    story.fr.chapters.forEach((chapter, i) => {
      const translated = story.en.chapters[i]
      for (const field of ['id', 'year', 'room_id', 'kind', 'source_id']) expect(translated[field]).toBe(chapter[field])
    })
  })

  it('uses short passages, short sentences, one question and matching source records', () => {
    const sources = [...milestones, ...catalogue.exhibits]
    for (const locale of Object.values(story)) for (const chapter of locale.chapters) {
      expect(chapter.text.split(/\s+/).length).toBeGreaterThanOrEqual(60)
      expect(chapter.text.split(/\s+/).length).toBeLessThanOrEqual(90)
      for (const sentence of chapter.text.split(/[.!?]/).filter((text) => text.trim())) {
        expect(sentence.trim().split(/\s+/).length).toBeLessThanOrEqual(12)
      }
      expect(chapter.question.match(/\?/g)).toHaveLength(1)
      expect(chapter.kind).toBe(chapter.year >= 2028 ? 'projection' : 'history')
      const source = sources.find((entry) => entry.id === chapter.source_id)
      expect(source).toMatchObject({ year: chapter.year, room: chapter.room_id })
    }
  })
})
