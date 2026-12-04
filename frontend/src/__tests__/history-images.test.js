// Every photograph on the history half of the museum is hotlinked from
// Wikimedia Commons. Commons serves files from upload.wikimedia.org only;
// there is no thumb.wikimedia.org, and 135 image URLs in these three files
// pointed at that host, so no history photograph ever loaded — the pages
// silently fell back to their placeholder because the <img> onError handlers
// hid the broken images.
//
// This test fails the build if an image URL goes anywhere but the real host,
// or loses the credit a free licence requires.
// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const FILES = ['images.json', 'milestones.json', 'chapters.json']
const read = (name) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../public/data/${name}`, import.meta.url)), 'utf8'))

// An image entry is any object carrying a url plus the credit fields.
function imagesIn(node, found = []) {
  if (Array.isArray(node)) {
    for (const item of node) imagesIn(item, found)
  } else if (node && typeof node === 'object') {
    if (typeof node.url === 'string' && (node.credit !== undefined || node.alt !== undefined)) found.push(node)
    for (const value of Object.values(node)) imagesIn(value, found)
  }
  return found
}

const all = FILES.flatMap((name) => imagesIn(read(name)).map((image) => ({ ...image, file: name })))

describe('history photographs', () => {
  it('finds image entries in every data file', () => {
    expect(all.length).toBeGreaterThan(100)
    for (const name of FILES) expect(all.some((image) => image.file === name)).toBe(true)
  })

  it('serves every photograph from upload.wikimedia.org', () => {
    const wrong = all
      .filter((image) => new URL(image.url).host !== 'upload.wikimedia.org')
      .map((image) => `${image.file}: ${image.url}`)
    expect(wrong).toEqual([])
  })

  it('uses a Commons file path, so the thumbnail really exists', () => {
    const bad = all
      .filter((image) => !/^\/wikipedia\/commons\//.test(new URL(image.url).pathname))
      .map((image) => `${image.file}: ${image.url}`)
    expect(bad).toEqual([])
  })

  it('keeps the credit and licence each free licence requires', () => {
    const uncredited = all
      .filter((image) => !image.credit || !image.licence)
      .map((image) => `${image.file}: ${image.id || image.url}`)
    expect(uncredited).toEqual([])
  })
})
