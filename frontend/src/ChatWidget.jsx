import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { postJson } from './api.js'
import * as registerStore from './registerStore.js'
import * as chatStore from './chatStore.js'

const WELCOME = {
  role: 'guide',
  text: 'Bonjour ! Je suis le guide du musée. Posez-moi une question sur les expositions.',
  degraded: false,
  ids: [],
}

// The three jury test queries, shown under the chat box as clickable examples:
// (a) a normal question, (b) a comparison, (c) the trap (an invention the
// museum does not hold — the guide must say it does not know).
const EXAMPLES = [
  'Parlez-moi du Solar Skin.',
  'Comparez le Solar Skin et la Lampe du retour.',
  'Connaissez-vous le téléporteur de Lyon ?',
]

// Floating chat with the AI guide "Copilote" — shown on every page.
// Keyboard: the round button toggles the panel (aria-expanded), Escape closes
// it and returns focus to the button, messages are announced via aria-live.
export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([WELCOME])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const openButtonRef = useRef(null)
  const inputRef = useRef(null)

  // External "ask" channel: jury demo buttons on /methode and the home page
  // call chatStore.ask(question); open the panel and send it.
  const asked = useSyncExternalStore(chatStore.subscribe, chatStore.getSnapshot)
  const sendRef = useRef(send)
  sendRef.current = send
  useEffect(() => {
    if (asked <= 0) return
    const question = chatStore.getPendingQuestion()
    chatStore.clearPending()
    if (question) {
      setOpen(true)
      void sendRef.current(question)
    }
  }, [asked])

  // Focus the input the moment the panel opens.
  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  function close() {
    setOpen(false)
    openButtonRef.current?.focus()
  }

  function onPanelKeyDown(event) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      close()
    }
  }

  async function send(question) {
    const text = String(question || '').trim()
    if (!text || busy) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text }])
    setBusy(true)
    try {
      const body = await postJson('/curator/ask', {
        question: text,
        register: registerStore.getRegister(),
      })
      setMessages((prev) => [
        ...prev,
        { role: 'guide', text: body.answer, degraded: body.degraded, ids: body.exhibit_ids || [] },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'guide',
          text: `Impossible de joindre le guide pour le moment (${err.message}). Réessayez dans un instant.`,
          isError: true,
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    // send() is async but never rejects (all failures are caught internally
    // and turned into an in-chat error message); mark it as fire-and-forget.
    void send(input)
  }

  return (
    <div className="chat-widget">
      <button
        type="button"
        ref={openButtonRef}
        className="chat-toggle"
        aria-expanded={open}
        aria-controls="chat-panel"
        aria-label={open ? 'Fermer le guide du musée' : 'Ouvrir le guide du musée'}
        onClick={() => setOpen((o) => !o)}
      >
        💬
      </button>

      {open && (
        <section
          id="chat-panel"
          className="chat-panel"
          role="dialog"
          aria-label="Guide du musée"
          onKeyDown={onPanelKeyDown}
        >
          <header className="chat-header">
            <h2>Guide du musée</h2>
            <button type="button" className="chat-close" aria-label="Fermer" onClick={close}>
              ×
            </button>
          </header>

          <div className="chat-messages" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg chat-msg-${m.role}${m.isError ? ' chat-msg-error' : ''}`}>
                {m.degraded && (
                  <span className="badge degraded-badge">Réponse simplifiée (IA indisponible)</span>
                )}
                <p>{m.text}</p>
                {m.ids && m.ids.length > 0 && (
                  <div className="chat-id-links">
                    {m.ids.map((id) => (
                      <Link key={id} to={`/exhibit/${id}`} className="chat-id-link">
                        Voir : {id} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="chat-msg chat-msg-guide">
                <p>Le guide réfléchit<span className="busy-dots" aria-hidden="true" /></p>
              </div>
            )}
          </div>

          {/*
            ChatWidget children
          */}
          <form className="chat-form" onSubmit={handleSubmit}>
            <label htmlFor="chat-input" className="visually-hidden">
              Votre question au guide
            </label>
            <input
              id="chat-input"
              ref={inputRef}
              className="chat-input"
              type="text"
              value={input}
              maxLength={500}
              placeholder="Votre question…"
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="chat-send" disabled={busy || !input.trim()}>
              Envoyer
            </button>
          </form>

          <div className="chat-examples" aria-label="Questions d’exemple">
            <span className="chat-examples-label">Essayez :</span>
            {EXAMPLES.map((q) => (
              <button key={q} type="button" className="chat-example" onClick={() => void send(q)}>
                {q}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
