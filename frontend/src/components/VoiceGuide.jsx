// Voice guide (Guide vocal): reads the exhibit's "audio" script with the
// Web Speech API; falls back to the summary. Nothing ever autoplays; every
// speechSynthesis call is wrapped in try/catch; the queue is split into
// sentences because Chrome cuts long utterances after ~15 seconds.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import './VoiceGuide.css'
import * as registerStore from '../registerStore.js'

const SPEEDS = [0.8, 1, 1.2]
const KID_SPEED = 0.9
// Compare speeds with a small tolerance: these are binary floats (0.8, 0.9, 1.2)
// and `===` is unreliable (e.g. 0.1+0.7 !== 0.8).
const sameSpeed = (a, b) => Math.abs(a - b) < 0.01

function sentencesOf(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])\s+/)
    .filter(Boolean)
}

export default function VoiceGuide({ exhibit }) {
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

  // Discover French voices (getVoices() is often empty at first load).
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    setSupported(true)
    const refresh = () => {
      try {
        const french = window.speechSynthesis
          .getVoices()
          .filter((v) => (v.lang || '').toLowerCase().startsWith('fr'))
        setVoices(french)
        if (!voiceURI && french.length > 0) setVoiceURI(french[0].voiceURI)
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
  }, [voiceURI])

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
  }, [script])

  function stop() {
    genRef.current += 1
    setSpeaking(false)
    setPaused(false)
    setStatus('Arrêté')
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
    setStatus('Lecture en cours')

    const enqueue = (i) => {
      if (generation !== genRef.current) return // stopped meanwhile
      if (i >= sentences.length) {
        setSpeaking(false)
        setStatus('Lecture terminée')
        return
      }
      indexRef.current = i
      const utterance = new SpeechSynthesisUtterance(sentences[i])
      utterance.lang = 'fr-FR'
      utterance.rate = speed
      if (voiceRef.current) utterance.voice = voiceRef.current
      utterance.onend = () => {
        if (generation === genRef.current) enqueue(i + 1)
      }
      utterance.onerror = (event) => {
        if (event.error === 'canceled' || event.error === 'interrupted') return
        if (generation === genRef.current) {
          setSpeaking(false)
          setStatus('La lecture s’est arrêtée.')
        }
      }
      try {
        synthetic.speak(utterance)
      } catch {
        setSpeaking(false)
        setStatus('La lecture vocale n’est pas disponible sur ce navigateur.')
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
        setStatus('En pause')
      } catch {
        setStatus('La lecture vocale n’est pas disponible sur ce navigateur.')
      }
      return
    }
    if (paused) {
      try {
        synthetic.resume()
        setPaused(false)
        setStatus('Lecture en cours')
      } catch {
        setStatus('La lecture vocale n’est pas disponible sur ce navigateur.')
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
        <p>La lecture vocale n’est pas disponible sur ce navigateur. Le texte reste affiché ci-dessous.</p>
      </div>
    )
  }

  return (
    <section className="voice-guide" aria-label="Guide vocal de l’exposition">
      <div className="voice-controls">
        <button
          type="button"
          className={`voice-btn voice-toggle${speaking && !paused ? ' is-on' : ''}`}
          onClick={togglePlay}
          aria-pressed={speaking && !paused}
        >
          <span aria-hidden="true">{speaking && !paused ? '⏸' : '▶'}</span>
          {speaking && !paused ? 'Pause' : 'Lecture'}
        </button>
        <button type="button" className="voice-btn" onClick={stop}>
          <span aria-hidden="true">⏹</span>
          Stop
        </button>
        <span className="voice-speed-group" aria-label="Vitesse de lecture">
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
            Voix :
            <select
              value={voiceURI}
              onChange={(e) => {
                setVoiceURI(e.target.value)
                voiceRef.current =
                  voices.find((v) => v.voiceURI === e.target.value) || null
              }}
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
