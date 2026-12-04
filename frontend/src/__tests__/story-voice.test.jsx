import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VoiceGuide from '../components/VoiceGuide.jsx'
import KidsStoryPage from '../pages/KidsStoryPage.jsx'
import { setLanguage } from '../language.js'
import { setRegister } from '../registerStore.js'

const FR = { lang: 'fr-FR', voiceURI: 'fr-local', name: 'French local', localService: true }
const EN = { lang: 'en-GB', voiceURI: 'en-local', name: 'English local', localService: true }
const TEXT = 'First sentence. Second sentence!'
let utterances, speech

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  setLanguage('fr')
  setRegister('kids')
  utterances = []
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(text) { this.text = text; utterances.push(this) } })
  speech = { getVoices: vi.fn(() => [FR, EN]), speak: vi.fn(), cancel: vi.fn(), pause: vi.fn(), resume: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() }
  vi.stubGlobal('speechSynthesis', speech)
})
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); setLanguage('fr'); setRegister('adult') })

function renderVoice(text = TEXT) {
  return render(<VoiceGuide mode="storyteller" exhibit={{ audio: text }} />)
}
function play() { fireEvent.click(screen.getByRole('button', { name: /Lire l’histoire|Read the story/ })) }
function end(index) { act(() => utterances[index].onend()) }
function nextSentence() { act(() => vi.advanceTimersByTime(250)) }

describe('storyteller mode in VoiceGuide', () => {
  it('starts on demand, highlights each sentence, pauses between sentences and finishes', () => {
    const { container } = renderVoice()
    expect(speech.speak).not.toHaveBeenCalled()
    expect(container.querySelector('.story-text').textContent.trim()).toBe(TEXT)
    play()
    expect(utterances[0]).toMatchObject({ text: 'First sentence.', lang: 'fr-FR', voice: FR })
    expect(utterances[0].rate).toBeCloseTo(0.85)
    expect(utterances[0].pitch).toBeGreaterThan(1)
    expect(container.querySelector('[aria-current="true"]').textContent.trim()).toBe('First sentence.')
    end(0)
    act(() => vi.advanceTimersByTime(249))
    expect(speech.speak).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(1))
    expect(speech.speak).toHaveBeenCalledTimes(2)
    expect(container.querySelector('[aria-current="true"]').textContent.trim()).toBe('Second sentence!')
    end(1)
    nextSentence()
    expect(screen.getByText('Lecture terminée')).toBeTruthy()
    expect(container.querySelector('[aria-current="true"]')).toBeNull()
    expect(screen.getByRole('button', { name: 'Stop' }).disabled).toBe(true)
  })

  it('pauses and resumes both an utterance and the silent sentence gap', () => {
    renderVoice()
    play()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(speech.pause).toHaveBeenCalled()
    expect(screen.getByText('En pause')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre l’histoire' }))
    expect(speech.resume).toHaveBeenCalled()
    end(0)
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    nextSentence()
    expect(speech.speak).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre l’histoire' }))
    expect(speech.speak).toHaveBeenCalledTimes(2)
  })

  it('stops pending speech and ignores callbacks from earlier playbacks', () => {
    const view = renderVoice()
    play()
    end(0)
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Lire l’histoire' }))
    nextSentence()
    act(() => { utterances[0].onend(); utterances[0].onerror({ error: 'network' }) })
    expect(speech.speak).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Arrêté')).toBeTruthy()
    play()
    view.unmount()
    end(1)
    nextSentence()
    expect(speech.speak).toHaveBeenCalledTimes(2)
    expect(speech.removeEventListener).toHaveBeenCalled()
  })

  it.each(['stop', 'new-script', 'language'])('starts reading again after pausing and %s', (action) => {
    speech.paused = false
    speech.pause.mockImplementation(() => { speech.paused = true })
    speech.resume.mockImplementation(() => { speech.paused = false })
    const started = []
    speech.speak.mockImplementation((utterance) => {
      if (!speech.paused) started.push(utterance.text)
    })
    const view = renderVoice()
    play()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    if (action === 'stop') fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    if (action === 'new-script') view.rerender(<VoiceGuide mode="storyteller" exhibit={{ audio: 'Another memory. A fresh page.' }} />)
    if (action === 'language') act(() => setLanguage('en'))
    expect(speech.paused).toBe(false)
    expect(speech.speak).toHaveBeenCalledTimes(1)
    play()
    expect(started).toHaveLength(2)
    expect(started[1]).toBe(action === 'new-script' ? 'Another memory.' : 'First sentence.')
    expect(speech.paused).toBe(false)
  })

  it('switches to the English voice and cancels French speech without autoplay', () => {
    renderVoice()
    play()
    act(() => setLanguage('en'))
    expect(screen.getByRole('button', { name: 'Read the story' })).toBeTruthy()
    expect(speech.speak).toHaveBeenCalledTimes(1)
    end(0)
    nextSentence()
    expect(speech.speak).toHaveBeenCalledTimes(1)
    play()
    expect(utterances[1]).toMatchObject({ lang: 'en-GB', voice: EN })
    act(() => setRegister('adult'))
    play()
    expect(utterances[2].rate).toBeCloseTo(0.95)
  })

  it('prefers a local voice, then the exact language, then another matching voice', () => {
    const canadian = { lang: 'fr-CA', name: 'Local fallback', localService: true }
    speech.getVoices.mockReturnValue([{ ...FR, localService: false }, canadian])
    const view = renderVoice()
    play()
    expect(utterances[0].voice).toBe(canadian)
    view.unmount()
    speech.getVoices.mockReturnValue([{ lang: 'fr-BE' }, { ...FR, localService: false }])
    const second = renderVoice()
    play()
    expect(utterances[1].voice.lang).toBe('fr-FR')
    second.unmount()
    speech.getVoices.mockReturnValue([{ lang: 'fr-BE' }])
    renderVoice()
    play()
    expect(utterances[2].voice.lang).toBe('fr-BE')
  })

  it('silently keeps readable text when voices are absent, discovering them later', () => {
    speech.getVoices.mockReturnValue([])
    renderVoice()
    expect(screen.getByRole('button', { name: 'Lire l’histoire' }).disabled).toBe(true)
    expect(screen.getByText('First sentence.')).toBeTruthy()
    expect(speech.speak).not.toHaveBeenCalled()
    speech.getVoices.mockReturnValue([FR])
    act(() => speech.addEventListener.mock.calls[0][1]())
    play()
    expect(speech.speak).toHaveBeenCalledTimes(1)
  })

  it.each(['missing-api', 'missing-constructor', 'voices-error'])('retains the story when synthesis is unavailable: %s', (failure) => {
    if (failure === 'missing-api') vi.stubGlobal('speechSynthesis', undefined)
    if (failure === 'missing-constructor') vi.stubGlobal('SpeechSynthesisUtterance', undefined)
    if (failure === 'voices-error') speech.getVoices.mockImplementation(() => { throw new Error('unavailable') })
    const { container } = renderVoice()
    expect(container.querySelector('.story-text').textContent.trim()).toBe(TEXT)
    expect(screen.getByRole('button', { name: 'Lire l’histoire' }).disabled).toBe(true)
    expect(speech.speak).not.toHaveBeenCalled()
  })

  it('recovers from synthesis errors and safely handles optional event API failures', () => {
    speech.addEventListener.mockImplementation(() => { throw new Error('not supported') })
    speech.removeEventListener.mockImplementation(() => { throw new Error('not supported') })
    speech.cancel.mockImplementation(() => { throw new Error('already stopped') })
    const view = renderVoice()
    speech.speak.mockImplementationOnce(() => { throw new Error('unavailable') })
    play()
    expect(screen.getByText('La lecture s’est arrêtée.')).toBeTruthy()
    play()
    act(() => utterances[1].onerror({ error: 'interrupted' }))
    expect(screen.getByText('Arrêté')).toBeTruthy()
    play()
    act(() => utterances[2].onerror({ error: 'network' }))
    expect(screen.getByText('La lecture s’est arrêtée.')).toBeTruthy()
    play()
    speech.pause.mockImplementationOnce(() => { throw new Error('blocked') })
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByText('La lecture s’est arrêtée.')).toBeTruthy()
    play()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    speech.resume.mockImplementationOnce(() => { throw new Error('blocked') })
    fireEvent.click(screen.getByRole('button', { name: 'Reprendre l’histoire' }))
    expect(screen.getByText('La lecture s’est arrêtée.')).toBeTruthy()
    view.unmount()
  })

  it('does not start an empty script or when the speech API disappears', () => {
    const view = render(<VoiceGuide mode="storyteller" exhibit={{ summary: '' }} />)
    expect(screen.getByRole('button', { name: 'Lire l’histoire' }).disabled).toBe(true)
    view.rerender(<VoiceGuide mode="storyteller" exhibit={{ summary: TEXT }} />)
    vi.stubGlobal('speechSynthesis', undefined)
    play()
    expect(speech.speak).not.toHaveBeenCalled()
  })

  it('reads the chapter on the page and cancels when turning to another chapter', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
    const { container } = render(<KidsStoryPage />)
    play()
    expect(utterances[0].text).toBe('Eddie entre dans la salle Santé avec son carnet vide.')
    expect(container.querySelector('.story-current-sentence')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Chapitre suivant' }))
    end(0)
    nextSentence()
    expect(speech.speak).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.story-current-sentence')).toBeNull()
    expect(container.querySelector('.story-confetti')).toBeNull()
    expect(container.querySelector('[tabindex]')).toBeNull()
    play()
    expect(utterances[1].text).toBe('Dans la salle Espace, Lumie survole une étoile en papier.')
  })
})
