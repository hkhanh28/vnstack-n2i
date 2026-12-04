// Voice guide (Guide vocal): reads the exhibit's "audio" script with the
// Web Speech API; falls back to the summary. Nothing ever autoplays; every
// speechSynthesis call is wrapped in try/catch; the queue is split into
// sentences because Chrome cuts long utterances after ~15 seconds.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import './VoiceGuide.css'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import * as registerStore from '../registerStore.js'
import StorytellerGuide from './StorytellerGuide.jsx'

const SPEEDS = [0.8, 1, 1.2]
const KID_SPEED = 0.9
// Compare speeds with a small tolerance: these are binary floats (0.8, 0.9, 1.2)
// and `===` is unreliable (e.g. 0.1+0.7 !== 0.8).
const sameSpeed = (a, b) => Math.abs(a - b) < 0.01

// Speech synthesis matches the UI language (fr-FR / en-GB).
export const SPEECH_LANG = { fr: 'fr-FR', en: 'en-GB' }

function sentencesOf(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])\s+/)
    .filter(Boolean)
}

export default function VoiceGuide({ mode, ...props }) {
  return mode === 'storyteller' ? <StorytellerGuide text={props.exhibit.audio || props.exhibit.summary || ''} /> : <ExhibitVoiceGuide {...props} />
}

function ExhibitVoiceGuide({ exhibit }) {
  const language = useLanguage(), t = useT()
  const script = exhibit.audio || exhibit.summary || ''
  const [supported, setSupported] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [paused, setPaused] = useState(false)
  const [voices, setVoices] = useState([])
  const [voiceURI, setVoiceURI] = useState('')
  const [speed, setSpeed] = useState(1)
  const [status, setStatus] = useState('')
  const register = useSyncExternalStore(
    registerStore.subscribe,
    registerStore.getSnapshot
  )

  const sentencesRef = useRef([])
  const genRef = useRef(0)
  const indexRef = useRef(0)
  const voiceRef = useRef(null)

  // Default reading speed depends on the register (0.9x in child mode).
  useEffect(() => {
    setSpeed((prev) => (register === 'kids' ? KID_SPEED : sameSpeed(prev, KID_SPEED) ? 1 : prev))
  }, [register])

  // Discover voices for the current language (getVoices() is often empty at
  // first load); switching language resets the chosen voice.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    setSupported(true)
    const tag = language === 'en' ? 'en' : 'fr'
    const refresh = () => {
      try {
        const matching = window.speechSynthesis
          .getVoices()
          .filter((v) => (v.lang || '').toLowerCase().startsWith(tag))
        setVoices(matching)
        setVoiceURI((previous) => {
          if (matching.some((v) => v.voiceURI === previous)) return previous
          return matching.length > 0 ? matching[0].voiceURI : ''
        })
      } catch {
        // voices unavailable: the written text remains, controls are hidden
      }
    }
    refresh()
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refresh)
    } catch {
      // ignore
    }
    return () => {
      try {
        window.speechSynthesis.removeEventListener?.('voiceschanged', refresh)
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
  }, [language, voiceURI])

  // Keep the actual voice object in sync with the selected URI.
  useEffect(() => {
    voiceRef.current = voices.find((v) => v.voiceURI === voiceURI) || null
  }, [voices, voiceURI])

  // Leaving the exhibit (or unmount) must stop the reading.
  useEffect(() => {
    sentencesRef.current = sentencesOf(script)
    stop()
    return () => {
      try {
        window.speechSynthesis?.cancel()
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script])

  function stop() {
    genRef.current += 1
    setSpeaking(false)
    setPaused(false)
    setStatus(t('voice.stopped'))
    try {
      window.speechSynthesis?.cancel()
    } catch {
      // ignore
    }
  }

  function speakFrom(index) {
    const synthetic = window.speechSynthesis
    if (!synthetic) return
    const generation = genRef.current + 1
    genRef.current = generation
    const sentences = sentencesRef.current
    setSpeaking(true)
    setPaused(false)
    setStatus(t('voice.playing'))

    const enqueue = (i) => {
      if (generation !== genRef.current) return // stopped meanwhile
      if (i >= sentences.length) {
        setSpeaking(false)
        setStatus(t('voice.done'))
        return
      }
      indexRef.current = i
      const utterance = new SpeechSynthesisUtterance(sentences[i])
      utterance.lang = SPEECH_LANG[language] || 'fr-FR'
      utterance.rate = speed
      if (voiceRef.current) utterance.voice = voiceRef.current
      utterance.onend = () => {
        if (generation === genRef.current) enqueue(i + 1)
      }
      utterance.onerror = (event) => {
        if (event.error === 'canceled' || event.error === 'interrupted') return
        if (generation === genRef.current) {
          setSpeaking(false)
          setStatus(t('voice.stoppedError'))
        }
      }
      try {
        synthetic.speak(utterance)
      } catch {
        setSpeaking(false)
        setStatus(t('voice.notSupported'))
      }
    }
    enqueue(index)
  }

  function togglePlay() {
    const synthetic = window.speechSynthesis
    if (!synthetic) return
    if (speaking && !paused) {
      try {
        synthetic.pause()
        setPaused(true)
        setStatus(t('voice.paused'))
      } catch {
        setStatus(t('voice.notSupported'))
      }
      return
    }
    if (paused) {
      try {
        synthetic.resume()
        setPaused(false)
        setStatus(t('voice.playing'))
      } catch {
        setStatus(t('voice.notSupported'))
      }
      return
    }
    speakFrom(0)
  }

  function changeSpeed(next) {
    setSpeed(next)
    if (speaking && !paused) {
      // restart from the current sentence at the new speed, keeping position
      speakFrom(indexRef.current)
    }
  }

  if (!supported) {
    return (
      <div className="voice-guide voice-guide-unavailable">
        <p>{t('voice.unavailable')}</p>
      </div>
    )
  }

  return (
    <section className="voice-guide" aria-label={t('voice.aria')}>
      <div className="voice-controls">
        <button
          type="button"
          className={`voice-btn voice-toggle${speaking && !paused ? ' is-on' : ''}`}
          onClick={togglePlay}
          aria-pressed={speaking && !paused}
        >
          <span aria-hidden="true">{speaking && !paused ? '⏸' : '▶'}</span>
          {speaking && !paused ? t('voice.pause') : t('voice.play')}
        </button>
        <button type="button" className="voice-btn" onClick={stop}>
          <span aria-hidden="true">⏹</span>
          {t('voice.stop')}
        </button>
        <span className="voice-speed-group" aria-label={t('voice.speed')}>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              className={`voice-btn voice-speed${sameSpeed(speed, s) ? ' is-active' : ''}`}
              aria-pressed={sameSpeed(speed, s)}
              onClick={() => changeSpeed(s)}
            >
              {s}×
            </button>
          ))}
        </span>
        {voices.length > 0 && (
          <label className="voice-voice">
            {t('voice.voice')}
            <select
              value={voiceURI}
              onChange={(e) => setVoiceURI(e.target.value)}
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="voice-status" aria-live="polite">{status}</p>
      </div>
    </section>
  )
}
