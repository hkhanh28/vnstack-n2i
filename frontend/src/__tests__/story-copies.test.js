// The chapters exist twice on purpose: the frontend bundle reads
// frontend/src/data/story.json (Vercel builds with frontend/ as its root and
// cannot reach backend/), while the API reads backend/data/story.json. This
// test fails the build as soon as the two drift apart, so a chapter edited on
// one side can never ship alone.
// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const read = (relative) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8')

describe('story.json copies', () => {
  it('keeps the frontend copy byte-identical to the backend one', () => {
    expect(read('../data/story.json')).toBe(read('../../../backend/data/story.json'))
  })

  it('ships every chapter the backend knows about', () => {
    const frontend = JSON.parse(read('../data/story.json'))
    const backend = JSON.parse(read('../../../backend/data/story.json'))
    expect(frontend.fr.chapters.map((chapter) => chapter.id)).toEqual(backend.fr.chapters.map((chapter) => chapter.id))
    expect(frontend.en.chapters.map((chapter) => chapter.id)).toEqual(frontend.fr.chapters.map((chapter) => chapter.id))
  })
})
