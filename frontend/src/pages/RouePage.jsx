// Roue du Temps — the museum's casino wheel.
// Spins hit GET /wheel/spin?session_id=... ; the result is revealed as a
// playing card with the year on a slot reel, the casino HUD, a jackpot
// banner and the Conservateur's commentary (degraded mode flagged).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useFetch } from '../hooks.js'
import { ErrorState, Loading } from '../ui.jsx'
import { usePageTitle } from '../usePageTitle.js'
import { useLanguage } from '../language.js'
import { useT } from '../i18n.js'
import { ROOM_ACCENTS, ROOM_ORDER } from '../museum.js'
import ExhibitVisual from '../components/ExhibitVisual.jsx'
import MuseumArtwork from '../components/MuseumArtwork.jsx'
import { API_URL } from '../api.js'
import './RouePage.css'

const SESSION_KEY = 'vnstack.wheel.session'
const ALL_IN_SPINS = 3
let fallbackCounter = 0

// Cryptographically random session id: prefer randomUUID, fall back to
// getRandomValues (never Math.random). Both require a crypto object the
// browser always has; the final Date.now() suffix keeps ids unique if a
// previous id was already stored.
function makeId() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID()
    }
    if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16)
      globalThis.crypto.getRandomValues(bytes)
      const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
      return `roue-${Date.now()}-${hex}`
    }
  } catch {
    // fall through to the time-based id
  }
  fallbackCounter += 1
  return `roue-${Date.now()}-${fallbackCounter}`
}

let memorySessionId = null

// Random, stable per browser, kept in localStorage; any failure falls back
// to an in-memory id so the wheel always works.
export function getSessionId() {
  try {
    const stored = window.localStorage.getItem(SESSION_KEY)
    if (stored) return stored
    const fresh = makeId()
    window.localStorage.setItem(SESSION_KEY, fresh)
    return fresh
  } catch {
    if (!memorySessionId) memorySessionId = makeId()
    return memorySessionId
  }
}

class HttpError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function spinOnce(sessionId, lang) {
  const res = await fetch(`${API_URL}/wheel/spin?session_id=${encodeURIComponent(sessionId)}&lang=${encodeURIComponent(lang)}`)
  let body = null
  try {
    body = await res.json()
  } catch {
    body = null
  }
  if (!res.ok) {
    throw new HttpError(
      body && body.error ? body.error : `Erreur ${res.status}`,
      res.status
    )
  }
  return body
}

const reducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// --------------------------------------------------------------------------- //
// Slot-machine year reel: three rolling digit columns (CSS only)
// --------------------------------------------------------------------------- //

function SlotReel({ year, spinCount }) {
  const digits = String(year)
  const staticLeading = digits[0] // years are 2006-2046: the "2" never changes
  const rolling = digits.slice(1).split('') // hundreds, tens, units
  return (
    <span className="slot-reel" aria-hidden="true">
      <span className="slot-digit slot-static">{staticLeading}</span>
      {rolling.map((digit, col) => (
        // Keying on the spin restarts the drop animation on every spin. The
        // digit is rendered directly rather than offset inside a strip of
        // cells, which used to park each column between two digits.
        <span className="slot-column" key={`${spinCount}-${col}`}>
          <span className="slot-cell" style={{ animationDelay: `${col * 130}ms` }}>{digit}</span>
        </span>
      ))}
    </span>
  )
}

// --------------------------------------------------------------------------- //
// Casino HUD with a short count-up on change
// --------------------------------------------------------------------------- //

function useCountUp(value) {
  const [display, setDisplay] = useState(value)
  const fromRef = useRef(value)
  useEffect(() => {
    const from = fromRef.current
    fromRef.current = value
    if (reducedMotion() || from === value) {
      setDisplay(value)
      return undefined
    }
    const start = performance.now()
    const duration = 450
    let raf = 0
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration)
      setDisplay(Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return display
}

function HudItem({ label, value, sub }) {
  const shown = useCountUp(value)
  return (
    <div className="hud-item">
      <span className="hud-label">{label}</span>
      <span className="hud-value" aria-hidden="true">{shown}</span>
      {sub && <span className="hud-sub">{sub}</span>}
      <span className="visually-hidden">{value}</span>
    </div>
  )
}

// --------------------------------------------------------------------------- //
// The wheel itself
// --------------------------------------------------------------------------- //

const SEGMENTS = 12
const WEDGE = 360 / SEGMENTS // 30°

// Wedge from the disc centre (cx, cy): without the centre the whole disc is
// drawn around the viewBox origin and only one quarter of it stays visible.
export function wedgePath(from, to, radius, cx = 0, cy = 0) {
  const a0 = ((from - 90) * Math.PI) / 180
  const a1 = ((to - 90) * Math.PI) / 180
  const x0 = cx + radius * Math.cos(a0)
  const y0 = cy + radius * Math.sin(a0)
  const x1 = cx + radius * Math.cos(a1)
  const y1 = cy + radius * Math.sin(a1)
  return `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`
}

function Wheel({ rotation, spinning, reduced }) {
  const t = useT()
  const center = 150
  const radius = 140
  const labelRadius = radius * 0.62
  const segments = Array.from({ length: SEGMENTS }, (_, i) => {
    const roomId = ROOM_ORDER[i % ROOM_ORDER.length]
    const from = i * WEDGE
    const centerAngle = from + WEDGE / 2
    const rad = (centerAngle * Math.PI) / 180
    return {
      roomId,
      color: ROOM_ACCENTS[roomId],
      path: wedgePath(from, from + WEDGE, radius, center, center),
      labelX: center + labelRadius * Math.sin(rad),
      labelY: center - labelRadius * Math.cos(rad),
      // Labels run along the radius, so neighbouring wedges never collide;
      // the left half is turned over to keep every word upright.
      labelAngle: centerAngle <= 180 ? centerAngle - 90 : centerAngle + 90,
    }
  })
  return (
    <div className={`wheel-wrap${spinning ? ' is-spinning' : ''}`}>
      <svg
        className="wheel"
        viewBox="0 0 300 300"
        role="img"
        aria-label={t('roue.wheelAria')}
      >
        <g
          className="wheel-disc"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: reduced ? 'none' : 'transform 3.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)',
          }}
        >
          {segments.map((seg, i) => (
            <g key={i}>
              <path d={seg.path} fill={seg.color} stroke="var(--ink)" strokeWidth="2" />
              <text
                x={seg.labelX}
                y={seg.labelY}
                transform={`rotate(${seg.labelAngle} ${seg.labelX} ${seg.labelY})`}
                className="wheel-label"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {t(`rooms.${seg.roomId}`)}
              </text>
            </g>
          ))}
        </g>
        <circle cx={center} cy={center} r="26" fill="var(--surface-2)" stroke="var(--hairline)" />
        <circle cx={center} cy={center} r="9" fill="var(--paper)" />
      </svg>
      <span className="wheel-marker" aria-hidden="true" />
    </div>
  )
}

// --------------------------------------------------------------------------- //
// Page
// --------------------------------------------------------------------------- //

export default function RouePage() {
  const t = useT(), language = useLanguage()
  usePageTitle(t('hist.docTitle', { title: t('roue.docTitle') }))

  const [sessionId] = useState(() => getSessionId())
  const roomsState = useFetch('/rooms')
  const exhibitsState = useFetch('/exhibits')

  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [allIn, setAllIn] = useState(false)
  const [result, setResult] = useState(null)
  const [limitError, setLimitError] = useState(false)
  const [error, setError] = useState(null)
  const [spinCount, setSpinCount] = useState(0)
  const resultRef = useRef(null)
  const reduced = reducedMotion()

  const anyLoading = roomsState.status === 'loading' || exhibitsState.status === 'loading'
  const errorState = exhibitsState.status === 'error'
    ? exhibitsState
    : roomsState.status === 'error' ? roomsState : null

  const roomNames = roomsState.status === 'ok'
    ? Object.fromEntries(roomsState.data.map((r) => [r.id, r.name]))
    : null
  const exhibitById = exhibitsState.status === 'ok'
    ? Object.fromEntries(exhibitsState.data.map((e) => [e.id, e]))
    : {}

  function landingRotation(roomId) {
    const index = ROOM_ORDER.indexOf(roomId)
    const segment = index === -1 ? 0 : index // each room appears twice; first copy
    const desiredMod = (360 - (segment * WEDGE + WEDGE / 2) + 360) % 360
    const currentMod = ((rotation % 360) + 360) % 360
    const delta = (desiredMod - currentMod + 360) % 360
    return rotation + 4 * 360 + delta
  }

  // The spin response carries only exhibit_id: take the room from the loaded
  // catalogue so the wheel stops on the room of the exhibit that was drawn.
  const roomOf = (response) => exhibitById[response.exhibit_id]?.room || response.room || ROOM_ORDER[0]

  async function landOn(response) {
    const target = landingRotation(roomOf(response))
    setRotation(target)
    if (reduced) return
    await sleep(3650)
  }

  async function performSpin() {
    setSpinning(true)
    setLimitError(false)
    setError(null)
    try {
      const response = await spinOnce(sessionId, language)
      await landOn(response)
      return response
    } catch (err) {
      if (err instanceof HttpError && err.status === 429) {
        setLimitError(true)
      } else {
        setError({ message: err.message || t('roue.error') })
      }
      return null
    } finally {
      setSpinning(false)
    }
  }

  async function handleSpin() {
    const response = await performSpin()
    if (!response) return
    setResult({ ...response })
    setSpinCount((c) => c + 1)
    requestAnimationFrame(() => resultRef.current?.focus())
  }

  async function handleAllIn() {
    setAllIn(true)
    let sum = 0
    let last = null
    for (let i = 0; i < ALL_IN_SPINS; i += 1) {
      const response = await performSpin()
      if (!response) break // limit or error already surfaced
      sum += response.tokens_won
      last = response
    }
    setAllIn(false)
    if (last) {
      setResult({ ...last, allInSum: sum })
      setSpinCount((c) => c + 1)
      requestAnimationFrame(() => resultRef.current?.focus())
    }
  }

  if (anyLoading) return <Loading />
  if (errorState) return <ErrorState message={errorState.error} onRetry={errorState.retry} />

  const exhibit = result ? exhibitById[result.exhibit_id] : null

  return (
    <article className="roue-page">
      <Link to="/" className="back-link">{t('roue.back')}</Link>
      <h1>{t('roue.docTitle')}</h1>
      <p className="lead">
        {t('roue.lead')}
      </p>

      <div className="roue-layout">
        <section className="roue-stage" aria-label={t('roue.stageAria')}>
          <Wheel rotation={rotation} spinning={spinning} reduced={reduced} />
          <div className="roue-actions">
            <button type="button" className="btn btn-lg" onClick={handleSpin} disabled={spinning}>
              {t('roue.spin')}
            </button>
            <button
              type="button"
              className="btn btn-allin"
              onClick={handleAllIn}
              disabled={spinning || allIn}
            >
              {t(allIn ? 'roue.allInBusy' : 'roue.allIn')}
            </button>
          </div>
          <section className="roue-room-legend" aria-label={t('roue.roomsLegend')}>
            <h2>{t('roue.roomsLegend')}</h2>
            <ul>{ROOM_ORDER.map((room) => <li key={room} style={{ '--legend-colour': `var(--room-${room})` }}><span aria-hidden="true" />{t(`rooms.${room}`)}</li>)}</ul>
          </section>
          {spinning && (
            <p className="roue-status" role="status">{t('roue.spinning')}</p>
          )}
          {limitError && (
            <div className="roue-limit" role="alert">
              <p>
                {t('roue.limit')}
              </p>
            </div>
          )}
          {error && !limitError && (
            <ErrorState message={error.message} onRetry={handleSpin} />
          )}
        </section>

        <aside className="roue-side" aria-live="polite">
          <div className="roue-hud" aria-label={t('roue.hudAria')}>
            <HudItem label={t('roue.tokens')} value={result ? result.tokens_total : 0} />
            <HudItem
              label={t('roue.mise')}
              value={result ? result.mise : 0}
              sub={result ? t('roue.budget', { budget: result.mise_budget }) : t('roue.budgetDefault')}
            />
            <HudItem label={t('roue.streak')} value={result ? result.streak : 0} />
          </div>

          {!result && <section className="roue-welcome">
            <MuseumArtwork room="culture" index={3} />
            <h2>{t('roue.welcomeTitle')}</h2>
            <p>{t('roue.welcomeText')}</p>
            <ol><li>{t('roue.ruleChoose')}</li><li>{t('roue.ruleDiscover')}</li><li>{t('roue.ruleKeep')}</li></ol>
            <Link to="/carnet">{t('nav.carnet')}</Link>
          </section>}

          {result && (
            <div
              ref={resultRef}
              tabIndex={-1}
              className="roue-card"
              style={{ '--ex-c': exhibit ? ROOM_ACCENTS[exhibit.room] || '#ABA398' : '#ABA398' }}
            >
              <div className="roue-card-top">
                <span className="badge">{t('roue.year', { year: result.year })}</span>
                <SlotReel year={result.year} spinCount={spinCount} />
              </div>
              {exhibit && (
                <ExhibitVisual exhibit={exhibit} room={exhibit.room} className="roue-card-img" />
              )}
              {!exhibit && <MuseumArtwork room={result.room || 'culture'} index={result.year % 12} />}
              <div className="roue-card-body">
                <h2>{exhibit ? exhibit.name : result.exhibit_id}</h2>
                <p className="roue-card-meta">
                  {exhibit ? (roomNames ? roomNames[exhibit.room] : t(`rooms.${exhibit.room}`)) : ''}
                  {' · '}{t((language === 'en' ? result.tokens_won === 1 : result.tokens_won < 2) ? 'roue.tokenWon' : 'roue.tokensWon', { tokens: result.tokens_won })}
                  {result.allInSum !== undefined && (
                    <span className="roue-allin-sum">{t('roue.allInSum', { sum: result.allInSum })}</span>
                  )}
                </p>
                {exhibit && <Link to={`/exhibit/${exhibit.id}`} className="roue-card-link">{t('roue.seeExhibit')}</Link>}
              </div>

              {result.jackpot && (
                <div className="jackpot-banner" role="status">
                  {result.jackpot_message}
                </div>
              )}

              <div className="roue-comment">
                <p className="roue-comment-label">
                  {t('roue.curator')}
                  {result.ai_comment_degraded && (
                    <span className="badge degraded-badge">
                      {t('roue.degraded')}
                    </span>
                  )}
                </p>
                <p className="roue-comment-text">{result.ai_comment}</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </article>
  )
}
