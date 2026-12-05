// English coverage of the static history data: every field that the English
// site shows must have its *_en twin, so EN visitors never fall back to French.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path) => JSON.parse(readFileSync(join(__dirname, '../../public', path), 'utf-8'))
const missing = (rows, fields) => rows.flatMap((row) => fields.filter((f) => row[f] && !String(row[`${f}_en`] || '').trim()).map((f) => `${row.id}.${f}`))

describe('English data', () => {
  it('covers the glossary, quiz, tours and voices', () => {
    expect(missing(read('data/glossaire.json'), ['term', 'definition'])).toEqual([])
    expect(missing(read('data/quiz.json'), ['question', 'explanation'])).toEqual([])
    expect(missing(read('data/temoignages.json'), ['persona', 'text', 'attribution'])).toEqual([])
    const tours = read('data/parcours.json')
    expect(missing(tours, ['title', 'introduction', 'ordering_reason'])).toEqual([])
    expect(missing(tours.flatMap((t) => t.stops.map((s) => ({ ...s, id: `${t.id}/${s.order}` }))), ['reason'])).toEqual([])
  })

  it('covers image credits and chapter titles', () => {
    expect(missing(read('data/images.json'), ['alt', 'changes'])).toEqual([])
    expect(missing(read('data/chapters.json'), ['title'])).toEqual([])
  })

  it('covers the chapters, step by step', () => {
    const chapters = read('data/chapters.json')
    expect(missing(chapters, ['introduction', 'pull_quote', 'quote_attribution', 'source_line'])).toEqual([])
    expect(missing(chapters.flatMap((c) => c.steps), ['title', 'text', 'image_caption', 'source_line'])).toEqual([])
  })

  it('covers the milestones and projections, including easy-read text', () => {
    const fields = ['title', 'summary', 'story', 'kids', 'falc', 'image_caption', 'editorial_note']
    expect(missing(read('data/milestones.json'), fields)).toEqual([])
    expect(missing(read('data/future.json'), fields)).toEqual([])
  })

  it('has an English alt text for every exhibit image', () => {
    expect(Object.keys(read('exhibits/alts-en.json')).sort()).toEqual(Object.keys(read('exhibits/alts.json')).sort())
  })

  it('starts every English quiz question like the French ones', () => {
    for (const q of read('data/quiz.json')) expect(q.question_en.startsWith('True or false: ')).toBe(true)
  })
})
