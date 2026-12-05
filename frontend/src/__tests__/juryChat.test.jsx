import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import { JURY_QUESTIONS } from '../juryQuestions.js'
import * as chatStore from '../chatStore.js'

// The data hooks are mocked (HomePage is not rendered at #/methode, but the
// header MemoryBar and friends still fetch).
vi.mock('../hooks.js', () => ({
  useFetch: (path) => ({
    status: 'ok',
    data: path === '/memory' ? { count: 0, total: 36 } : [{ id: 'solar-skin', name: 'Peau solaire', room: 'energy', year: 2031 }],
  }),
}))

const GUIDE_ANSWER =
  'C’est le four du soir (2034, salle Énergie) : son cœur en céramique garde assez de chaleur solaire pour cuire le repas du soir.'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  delete document.startViewTransition
  window.location.hash = ''
  localStorage.clear()
  chatStore.clearPending()
})

it('clicking a jury button on /methode opens the chat with the question sent', async () => {
  const fetchMock = vi.fn(async () => ({
    ok: true,
    json: async () => ({ answer: GUIDE_ANSWER, degraded: true, exhibit_ids: ['four-du-soir'] }),
  }))
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('scrollTo', vi.fn())
  window.history.replaceState({ key: 'jury' }, '', '#/methode')

  render(<App />)

  // The jury section is visible on the method page.
  expect(
    await screen.findByRole('heading', { name: 'Testez le Copilote : 3 questions pour le jury' })
  ).toBeTruthy()

  const question = JURY_QUESTIONS[0].question
  fireEvent.click(screen.getByRole('button', { name: `${question} · poser au guide` }))

  // The chat widget opens and the question is sent as a user message.
  const dialog = await screen.findByRole('dialog', { name: 'Guide du musée' })
  await waitFor(() => expect(within(dialog).getByText(question)).toBeTruthy())

  // The guide replies with the four du soir (degraded badge visible).
  await waitFor(() => expect(within(dialog).getByText(/four du soir/)).toBeTruthy())

  // The question was really POSTed to /curator/ask.
  const call = fetchMock.mock.calls.find(([url]) => String(url).includes('/curator/ask'))
  expect(call).toBeTruthy()
  expect(JSON.parse(call[1].body).question).toBe(question)
})

it('chatStore exposes the pending question through the snapshot sequence', () => {
  const s0 = chatStore.getSnapshot()
  chatStore.ask('bonjour')
  expect(chatStore.getSnapshot()).toBe(s0 + 1)
  expect(chatStore.getPendingQuestion()).toBe('bonjour')
  chatStore.clearPending()
  expect(chatStore.getPendingQuestion()).toBeNull()
  expect(chatStore.getSnapshot()).toBe(s0 + 1) // clearing does not re-render
})

it('chatStore ignores blank questions', () => {
  const s0 = chatStore.getSnapshot()
  chatStore.ask('   ')
  chatStore.ask('')
  expect(chatStore.getSnapshot()).toBe(s0)
  expect(chatStore.getPendingQuestion()).toBeNull()
})
