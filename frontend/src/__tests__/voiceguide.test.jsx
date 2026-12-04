import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VoiceGuide from '../components/VoiceGuide.jsx'
import { setRegister } from '../registerStore.js'

// --- Web Speech API mocks -------------------------------------------------

let utterances = []

class MockSpeechSynthesisUtterance {
  constructor(text) {
    this.text = text
    utterances.push(this)
  }
}

function makeSpeech() {
  return {
    getVoices: vi.fn(() => []),
    speak: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
}

const FRENCH_VOICES = [
  { lang: 'fr-FR', voiceURI: 'fr1', name: 'French 1' },
  { lang: 'fr-CA', voiceURI: 'fr2', name: 'French 2' },
]

function exhibit(audio = 'Première phrase. Deuxième phrase. Troisième phrase !') {
  return { audio }
}

describe('VoiceGuide', () => {
  let speech

  beforeEach(() => {
    utterances = []
    speech = makeSpeech()
    vi.stubGlobal('speechSynthesis', speech)
    vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance)
    setRegister('adult')
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    setRegister('adult')
  })

  it('shows the unavailable message when speechSynthesis is missing', () => {
    vi.stubGlobal('speechSynthesis', undefined)
    render(<VoiceGuide exhibit={exhibit('Bonjour.')} />)
    expect(screen.getByText(/Le texte reste affiché ci-dessous/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Lecture' })).toBeNull()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('renders a voice select with French voices and speaks the first sentence on toggle', () => {
    speech.getVoices.mockReturnValue(FRENCH_VOICES)
    render(<VoiceGuide exhibit={exhibit()} />)
    const select = screen.getByRole('combobox')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['French 1', 'French 2'])
    expect(select.value).toBe('fr1')

    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(speech.speak).toHaveBeenCalledTimes(1)
    expect(utterances[0].text).toBe('Première phrase.')
    expect(utterances[0].lang).toBe('fr-FR')
    expect(utterances[0].rate).toBe(1)
    expect(screen.getByText('Lecture en cours')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
  })

  it('pauses while speaking and resumes from pause', () => {
    speech.getVoices.mockReturnValue(FRENCH_VOICES)
    render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(speech.pause).toHaveBeenCalledTimes(1)
    expect(screen.getByText('En pause')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(speech.resume).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Lecture en cours')).toBeTruthy()
  })

  it('advances through every sentence on onend and finishes with Lecture terminée', () => {
    speech.getVoices.mockReturnValue(FRENCH_VOICES)
    render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(speech.speak).toHaveBeenCalledTimes(1)

    act(() => utterances[0].onend())
    expect(speech.speak).toHaveBeenCalledTimes(2)
    expect(utterances[1].text).toBe('Deuxième phrase.')

    act(() => utterances[1].onend())
    expect(speech.speak).toHaveBeenCalledTimes(3)
    expect(utterances[2].text).toBe('Troisième phrase !')

    act(() => utterances[2].onend())
    expect(speech.speak).toHaveBeenCalledTimes(3)
    expect(screen.getByText('Lecture terminée')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Lecture' })).toBeTruthy()
  })

  it('ignores interrupted/canceled errors and stops on other errors', () => {
    speech.getVoices.mockReturnValue(FRENCH_VOICES)
    render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))

    act(() => utterances[0].onerror({ error: 'interrupted' }))
    expect(screen.getByText('Lecture en cours')).toBeTruthy()
    act(() => utterances[0].onerror({ error: 'canceled' }))
    expect(screen.getByText('Lecture en cours')).toBeTruthy()

    act(() => utterances[0].onerror({ error: 'not-allowed' }))
    expect(screen.getByText('La lecture s’est arrêtée.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Lecture' })).toBeTruthy()
  })

  it('reports the message when speechSynthesis.speak throws', () => {
    speech.speak.mockImplementation(() => {
      throw new Error('synthesis unavailable')
    })
    render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(screen.getByText('La lecture vocale n’est pas disponible sur ce navigateur.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Lecture' })).toBeTruthy()
  })

  it('reports the message when pause or resume throws', () => {
    render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))

    speech.pause.mockImplementation(() => {
      throw new Error('no pause')
    })
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByText('La lecture vocale n’est pas disponible sur ce navigateur.')).toBeTruthy()

    speech.pause.mockImplementation(() => {})
    speech.resume.mockImplementation(() => {
      throw new Error('no resume')
    })
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByText('En pause')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(screen.getByText('La lecture vocale n’est pas disponible sur ce navigateur.')).toBeTruthy()
  })

  it('restarts from the current sentence when the speed changes while speaking', () => {
    speech.getVoices.mockReturnValue(FRENCH_VOICES)
    render(<VoiceGuide exhibit={exhibit()} />)

    fireEvent.click(screen.getByRole('button', { name: '1.2×' }))
    expect(speech.speak).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: '1.2×' }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(utterances[0].rate).toBe(1.2)
    act(() => utterances[0].onend())
    expect(utterances[1].text).toBe('Deuxième phrase.')

    fireEvent.click(screen.getByRole('button', { name: '1×' }))
    expect(speech.speak).toHaveBeenCalledTimes(3)
    expect(utterances[2].text).toBe('Deuxième phrase.')
    // The restart reads `speed` from the current render closure, so the
    // restarted utterance still uses the previous speed until re-render.
    expect(utterances[2].rate).toBe(1.2)
  })

  it('defaults the speed to 0.9 in kids register and back to 1 in adult', () => {
    setRegister('kids')
    render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(utterances[0].rate).toBe(0.9)

    act(() => setRegister('adult'))
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(utterances[1].rate).toBe(1)
  })

  it('stops the reading and invalidates pending utterance callbacks', () => {
    render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(screen.getByText('Arrêté')).toBeTruthy()
    expect(speech.cancel).toHaveBeenCalled()

    act(() => utterances[0].onend())
    expect(screen.getByText('Arrêté')).toBeTruthy()
    act(() => utterances[0].onerror({ error: 'bad' }))
    expect(screen.getByText('Arrêté')).toBeTruthy()
    expect(speech.speak).toHaveBeenCalledTimes(1)
  })

  it('is a no-op when toggling without speechSynthesis at click time', () => {
    render(<VoiceGuide exhibit={exhibit()} />)
    vi.stubGlobal('speechSynthesis', undefined)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(speech.speak).not.toHaveBeenCalled()
  })

  it('discovers voices later through the voiceschanged event', () => {
    render(<VoiceGuide exhibit={exhibit()} />)
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.getByRole('button', { name: 'Lecture' })).toBeTruthy()

    const refresh = speech.addEventListener.mock.calls[0][1]
    speech.getVoices.mockReturnValue(FRENCH_VOICES)
    act(() => refresh())
    const select = screen.getByRole('combobox')
    expect(select.value).toBe('fr1')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['French 1', 'French 2'])
  })

  it('keeps the controls when getVoices throws and binds the chosen voice to utterances', () => {
    speech.getVoices.mockImplementation(() => {
      throw new Error('voices unavailable')
    })
    render(<VoiceGuide exhibit={exhibit()} />)
    expect(screen.getByRole('button', { name: 'Lecture' })).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()

    speech.getVoices.mockReturnValue(FRENCH_VOICES)
    act(() => speech.addEventListener.mock.calls[0][1]())
    const select = screen.getByRole('combobox')

    fireEvent.change(select, { target: { value: 'fr2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    expect(utterances[0].voice).toBe(FRENCH_VOICES[1])

    fireEvent.change(select, { target: { value: 'unknown-voice' } })
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    // unknown selection falls back to the best voice for the UI language (i18n)
    expect(utterances[1].voice).toBe(FRENCH_VOICES[0])
  })

  it('cancels any reading on unmount', () => {
    const view = render(<VoiceGuide exhibit={exhibit()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lecture' }))
    view.unmount()
    expect(speech.cancel).toHaveBeenCalled()
  })
})
