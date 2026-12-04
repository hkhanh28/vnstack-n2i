import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import * as registerStore from '../registerStore.js'

const STATUS = {
  ready: 'storyvoice.hint', playing: 'voice.playing', paused: 'voice.paused',
  done: 'voice.done', stopped: 'voice.stopped', error: 'voice.stoppedError', unavailable: 'voice.unavailable',
}

function bestVoice(voices, language) {
  const tag = language === 'en' ? 'en-GB' : 'fr-FR'
  return voices.find((voice) => voice.lang === tag && voice.localService)
    || voices.find((voice) => voice.localService)
    || voices.find((voice) => voice.lang === tag)
    || voices[0]
}

export default function StorytellerGuide({ text }) {
  const language = useLanguage(), t = useT()
  const register = useSyncExternalStore(registerStore.subscribe, registerStore.getSnapshot)
  const sentences = useMemo(() => String(text).replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+/).filter(Boolean), [text])
  const [voices, setVoices] = useState([])
  const [phase, setPhase] = useState('ready')
  const [active, setActive] = useState(-1)
  const generation = useRef(0), timer = useRef(null), pending = useRef(null), paused = useRef(false)
  const playControl = useRef(null)
  const voice = bestVoice(voices, language)

  const reset = useCallback((next = 'stopped') => {
    generation.current += 1
    clearTimeout(timer.current)
    timer.current = null
    pending.current = null
    paused.current = false
    setActive(-1)
    setPhase(next)
    try {
      const speech = window.speechSynthesis
      speech?.cancel()
      // cancel() empties the queue but preserves the engine's paused state.
      // Resume the empty queue so the next explicit reading can start.
      if (speech?.paused) speech.resume()
    } catch { /* the text remains available */ }
  }, [])

  useEffect(() => {
    reset('ready')
    const speech = window.speechSynthesis
    if (!speech || typeof window.SpeechSynthesisUtterance !== 'function') {
      setVoices([])
      setPhase('unavailable')
      return
    }
    const refresh = () => {
      try {
        const matching = speech.getVoices().filter((entry) => entry.lang?.toLowerCase().startsWith(language))
        setVoices(matching)
        if (!matching.length) reset('unavailable')
        else setPhase((previous) => previous === 'unavailable' ? 'ready' : previous)
      } catch { setVoices([]); reset('unavailable') }
    }
    refresh()
    try { speech.addEventListener?.('voiceschanged', refresh) } catch { /* discovery is optional */ }
    return () => {
      reset()
      try { speech.removeEventListener?.('voiceschanged', refresh) } catch { /* optional API */ }
    }
  }, [text, language, register, reset])

  function enqueue(index, token) {
    if (token !== generation.current) return
    if (paused.current) { pending.current = index; return }
    if (index >= sentences.length) { setActive(-1); setPhase('done'); return }
    pending.current = null
    try {
      const utterance = new SpeechSynthesisUtterance(sentences[index])
      utterance.voice = voice
      utterance.lang = language === 'en' ? 'en-GB' : 'fr-FR'
      utterance.rate = register === 'kids' ? 0.85 : 0.95
      utterance.pitch = 1.1
      utterance.onend = () => {
        if (token !== generation.current) return
        pending.current = index + 1
        timer.current = setTimeout(() => {
          timer.current = null
          enqueue(index + 1, token)
        }, 250)
      }
      utterance.onerror = (event) => {
        if (token !== generation.current) return
        reset(['canceled', 'interrupted'].includes(event.error) ? 'stopped' : 'error')
      }
      setActive(index)
      window.speechSynthesis.speak(utterance)
    } catch { reset('error') }
  }

  function toggle() {
    const speech = window.speechSynthesis
    if (!speech || !voice || !sentences.length) return
    try {
      if (phase === 'playing') {
        paused.current = true
        speech.pause()
        setPhase('paused')
      } else if (phase === 'paused') {
        paused.current = false
        speech.resume()
        setPhase('playing')
        if (pending.current !== null && timer.current === null) enqueue(pending.current, generation.current)
      } else {
        reset('playing')
        enqueue(0, generation.current)
      }
    } catch { reset('error') }
  }

  const playing = phase === 'playing', inProgress = playing || phase === 'paused'
  const playLabel = playing ? 'voice.pause' : phase === 'paused' ? 'storyvoice.resume' : 'storyvoice.read'
  return <section className="story-narration" aria-label={t('storyvoice.aria')}>
    <div className="story-voice-controls">
      <button ref={playControl} type="button" disabled={!voice || !sentences.length} onClick={toggle} aria-pressed={playing}>{t(playLabel)}</button>
      <button type="button" disabled={!inProgress} onClick={() => { reset(); playControl.current?.focus() }}>{t('voice.stop')}</button>
    </div>
    <p className="story-voice-status" role="status">{t(STATUS[phase])}</p>
    <p className="story-text">{sentences.map((sentence, index) => <span key={index} aria-current={index === active ? 'true' : undefined} className={index === active ? 'story-current-sentence' : undefined}>{sentence}{' '}</span>)}</p>
  </section>
}
