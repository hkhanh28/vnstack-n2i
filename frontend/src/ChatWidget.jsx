import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { postJson } from './api.js'
import { getLanguage } from './language.js'
import { useT } from './i18n.js'
import * as registerStore from './registerStore.js'
import * as chatStore from './chatStore.js'

// The three jury test queries, shown under the chat box as clickable examples:
// (a) a normal question, (b) a comparison, (c) the trap (an invention the
// museum does not hold — the guide must say it does not know). Their exact
// wording lives in i18n (chat.example1..3) so it follows the site language.
const EXAMPLE_KEYS = ['chat.example1', 'chat.example2', 'chat.example3']

// Floating chat with the AI guide "Copilote" — shown on every page.
// Keyboard: the round button toggles the panel (aria-expanded), Escape closes
// it and returns focus to the button, messages are announced via aria-live.
export default function ChatWidget() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'guide', welcome: true, degraded: false, ids: [] },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const openButtonRef = useRef(null)
  const inputRef = useRef(null)
  const listRef = useRef(null)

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

  // Keep the latest exchange in view: put the newest question at the top of
  // the list so its answer can be read from the first line.
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const questions = list.querySelectorAll('.chat-msg-user')
    const last = questions[questions.length - 1]
    if (!last) return
    list.scrollTop += last.getBoundingClientRect().top - list.getBoundingClientRect().top - 8
  }, [messages, busy, open])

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
        lang: getLanguage(),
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
          text: t('chat.error', { message: err.message }),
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
        aria-label={open ? t('chat.close') : t('chat.open')}
        onClick={() => setOpen((o) => !o)}
      >
        💬
      </button>

      {open && (
        <section
          id="chat-panel"
          className="chat-panel"
          role="dialog"
          aria-label={t('chat.title')}
          onKeyDown={onPanelKeyDown}
        >
          <header className="chat-header">
            <h2>{t('chat.title')}</h2>
            <button type="button" className="chat-close" aria-label={t('chat.closeLabel')} onClick={close}>
              ×
            </button>
          </header>

          <div className="chat-messages" aria-live="polite" ref={listRef}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg chat-msg-${m.role}${m.isError ? ' chat-msg-error' : ''}`}>
                {m.degraded && (
                  <span className="badge degraded-badge">{t('chat.degraded')}</span>
                )}
                <p>{m.welcome ? t('chat.welcome') : m.text}</p>
                {m.ids && m.ids.length > 0 && (
                  <div className="chat-id-links">
                    {m.ids.map((id) => (
                      <Link key={id} to={`/exhibit/${id}`} className="chat-id-link">
                        {t('chat.see', { id })} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="chat-msg chat-msg-guide">
                <p>{t('chat.thinking')}<span className="busy-dots" aria-hidden="true" /></p>
              </div>
            )}
          </div>

          <form className="chat-form" onSubmit={handleSubmit}>
            <label htmlFor="chat-input" className="visually-hidden">
              {t('chat.inputLabel')}
            </label>
            <input
              id="chat-input"
              ref={inputRef}
              className="chat-input"
              type="text"
              value={input}
              maxLength={500}
              placeholder={t('chat.placeholder')}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="chat-send" disabled={busy || !input.trim()}>
              {t('chat.send')}
            </button>
          </form>

          <div className="chat-examples" aria-label={t('chat.examplesAria')}>
            <span className="chat-examples-label">{t('chat.try')}</span>
            {EXAMPLE_KEYS.map((key) => (
              <button key={key} type="button" className="chat-example" onClick={() => void send(t(key))}>
                {t(key)}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
