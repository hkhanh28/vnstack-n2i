import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import KidsStoryPage from '../pages/KidsStoryPage.jsx'
import { setLanguage } from '../language.js'
import { readStory, saveStory, story, STORY_KEY, suggestedChapter } from '../storyStore.js'

beforeEach(() => {
  localStorage.clear()
  setLanguage('fr')
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
})
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); setLanguage('fr') })

function chapterButton(year) {
  return within(screen.getByRole('navigation', { name: /Choisir|Choose/ })).getByRole('button', { name: new RegExp(String(year)) })
}

describe('reading Eddie’s story', () => {
  it('opens every chapter, suggests one gently, and changes language without a request', () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    render(<KidsStoryPage />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(story.fr.title)
    const navigation = screen.getByRole('navigation', { name: 'Choisir un chapitre' })
    expect(within(navigation).getAllByRole('button')).toHaveLength(12)
    expect(screen.getAllByText('Chapitre du jour')).toHaveLength(1)
    expect(within(navigation).getAllByRole('button').every((button) => !button.disabled)).toBe(true)
    fireEvent.click(chapterButton(2046))
    expect(screen.getByRole('heading', { name: story.fr.chapters[11].title })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Chapitre suivant' }).disabled).toBe(true)
    act(() => setLanguage('en'))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(story.en.title)
    expect(document.querySelector('.story-text').textContent.trim()).toBe(story.en.chapters[11].text)
    expect(screen.getByRole('button', { name: 'Next chapter' }).disabled).toBe(true)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('keeps one souvenir per finished chapter across remounts and language changes', () => {
    const first = render(<KidsStoryPage />)
    expect(screen.getByRole('progressbar').value).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: 'J’ai fini ce chapitre' }))
    expect(screen.getByRole('img', { name: 'Souvenir de 2006' })).toBeTruthy()
    expect(screen.getByRole('progressbar').value).toBe(1)
    expect(screen.getByRole('button', { name: 'Souvenir dans mon album' }).disabled).toBe(true)
    const next = screen.getByRole('button', { name: 'Chapitre suivant' })
    next.focus()
    fireEvent.click(next)
    expect(document.activeElement).toBe(next)
    fireEvent.click(screen.getByRole('button', { name: 'Texte plus grand' }))
    first.unmount()
    render(<KidsStoryPage />)
    expect(screen.getByRole('heading', { name: story.fr.chapters[1].title })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Texte plus grand' }).getAttribute('aria-pressed')).toBe('true')
    act(() => setLanguage('en'))
    expect(screen.getByRole('img', { name: 'Memory from 2006' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Previous chapter' }))
    expect(screen.getByRole('progressbar').value).toBe(1)
    expect(JSON.parse(localStorage.getItem(STORY_KEY)).completed).toEqual(['eddie-2006'])
  })

  it.each([false, true])('collects all souvenirs with reduced motion = %s', (reduced) => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    const { container } = render(<KidsStoryPage />)
    story.fr.chapters.forEach((chapter) => {
      fireEvent.click(chapterButton(chapter.year))
      fireEvent.click(screen.getByRole('button', { name: 'J’ai fini ce chapitre' }))
    })
    expect(screen.getByRole('progressbar').value).toBe(12)
    expect(screen.getByText(/Gardien de mémoire ·/)).toBeTruthy()
    expect(screen.getAllByRole('img', { name: /^Souvenir de/ })).toHaveLength(12)
    expect(!!container.querySelector('.story-confetti')).toBe(!reduced)
    if (!reduced) {
      act(() => vi.advanceTimersByTime(1400))
      expect(container.querySelector('.story-confetti')).toBeNull()
    }
  })

  it('continues reading and collecting when browser storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    render(<KidsStoryPage />)
    fireEvent.click(screen.getByRole('button', { name: 'J’ai fini ce chapitre' }))
    expect(screen.getByRole('progressbar').value).toBe(1)
    expect(screen.getByText('Ta lecture reste gardée pendant cette visite.')).toBeTruthy()
    fireEvent.click(chapterButton(2033))
    expect(document.querySelector('.story-text').textContent.trim()).toBe(story.fr.chapters[8].text)
  })

  it('starts quietly and plays gentle sounds only after explicit unmuting', async () => {
    const context = {
      state: 'suspended', currentTime: 0, destination: {}, resume: vi.fn().mockResolvedValue(), close: vi.fn().mockResolvedValue(),
      createOscillator: vi.fn(), createGain: vi.fn(),
    }
    const oscillator = { type: '', frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
    context.createOscillator.mockReturnValue(oscillator)
    context.createGain.mockReturnValue({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() })
    const Audio = vi.fn(function () { return context })
    vi.stubGlobal('AudioContext', Audio)
    render(<KidsStoryPage />)
    fireEvent.click(chapterButton(2012))
    expect(Audio).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Sons désactivés' }))
    await act(async () => fireEvent.click(chapterButton(2015)))
    expect(Audio).toHaveBeenCalledTimes(1)
    expect(context.resume).toHaveBeenCalled()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'J’ai fini ce chapitre' })))
    expect(oscillator.frequency.setValueAtTime).toHaveBeenLastCalledWith(660, 0)
    await act(async () => oscillator.onended())
    expect(context.close).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Sons activés' }))
    expect(screen.getByRole('button', { name: 'Sons désactivés' }).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('saved story data', () => {
  it('rejects broken, unknown and duplicate progress without locking chapters', () => {
    localStorage.setItem(STORY_KEY, '{broken')
    expect(readStory().completed).toEqual([])
    localStorage.setItem(STORY_KEY, JSON.stringify({ completed: ['missing', 'eddie-2006', 'eddie-2006'], selectedId: 'missing' }))
    expect(readStory()).toMatchObject({ completed: ['eddie-2006'], selectedId: 'eddie-2006', muted: true })
    expect(saveStory({ ...readStory(), selectedId: 'eddie-2046', largeText: true, muted: false })).toBe(true)
    expect(readStory()).toMatchObject({ selectedId: 'eddie-2046', largeText: true, muted: false })
    expect(suggestedChapter(new Date(2026, 11, 4))).toBe(suggestedChapter(new Date(2026, 11, 4, 23)))
  })
})
