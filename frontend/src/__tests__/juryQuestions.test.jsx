import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import JuryQuestions from '../components/JuryQuestions.jsx'
import { JURY_QUESTIONS } from '../juryQuestions.js'
import { ask } from '../chatStore.js'

vi.mock('../chatStore.js', () => ({ ask: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

beforeEach(() => {
  ask.mockClear()
})

it('renders the 3 jury buttons with their questions', () => {
  render(<JuryQuestions />)
  expect(
    screen.getByRole('heading', { name: 'Testez le Copilote : 3 questions pour le jury' })
  ).toBeTruthy()
  JURY_QUESTIONS.forEach((item) => {
    expect(
      screen.getByRole('button', { name: `Poser au guide : ${item.question}` })
    ).toBeTruthy()
  })
  // one button per jury question, no more
  expect(screen.getAllByRole('button')).toHaveLength(JURY_QUESTIONS.length)
})

it('shows the expected answer in one line for each question', () => {
  render(<JuryQuestions />)
  expect(screen.getAllByText(/Réponse attendue/)).toHaveLength(JURY_QUESTIONS.length)
  JURY_QUESTIONS.forEach((item) => {
    expect(screen.getByText(item.expected)).toBeTruthy()
  })
})

it('sends the question to the chat store when a button is clicked', () => {
  render(<JuryQuestions />)
  fireEvent.click(
    screen.getByRole('button', { name: `Poser au guide : ${JURY_QUESTIONS[2].question}` })
  )
  expect(ask).toHaveBeenCalledTimes(1)
  expect(ask).toHaveBeenCalledWith(JURY_QUESTIONS[2].question)
})

it('shows and sends the English wording when the site is in English', async () => {
  const language = await import('../language.js')
  const { act } = await import('@testing-library/react')
  act(() => language.setLanguage('en'))
  try {
    render(<JuryQuestions />)
    for (const item of JURY_QUESTIONS) {
      expect(screen.getByRole('button', { name: `Ask the guide: ${item.question_en}` })).toBeTruthy()
      expect(screen.getByText(item.expected_en)).toBeTruthy()
    }
    fireEvent.click(screen.getByRole('button', { name: `Ask the guide: ${JURY_QUESTIONS[2].question_en}` }))
    expect(ask).toHaveBeenCalledWith(JURY_QUESTIONS[2].question_en)
  } finally {
    act(() => language.setLanguage('fr'))
  }
})
