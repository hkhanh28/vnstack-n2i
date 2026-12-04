import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App.jsx'
import { setLanguage } from '../language.js'
import { setRegister } from '../registerStore.js'
import { story } from '../storyStore.js'

vi.mock('../hooks.js', () => ({ useFetch: () => ({ status: 'ok', data: { count: 0, total: 36 } }) }))

afterEach(() => {
  cleanup()
  setLanguage('fr')
  setRegister('adult')
  window.history.replaceState(null, '', '#/')
  vi.unstubAllGlobals()
})

it('opens the story route in both registers and follows the shell language switch', () => {
  localStorage.clear()
  setRegister('adult')
  setLanguage('fr')
  window.history.replaceState(null, '', '#/histoires')
  vi.stubGlobal('scrollTo', vi.fn())
  render(<App />)
  expect(document.querySelector('.kid-decor')).toBeNull()
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(story.fr.title)
  expect(screen.getByRole('link', { name: 'Les histoires d’Eddie' }).getAttribute('href')).toBe('#/histoires')
  fireEvent.click(screen.getByRole('checkbox', { name: /Mode enfant/ }))
  expect(document.documentElement.classList.contains('kid-mode')).toBe(true)
  expect(document.querySelector('.kid-decor').getAttribute('aria-hidden')).toBe('true')
  expect(document.querySelectorAll('.kid-decor svg')).toHaveLength(18)
  expect(screen.getByRole('link', { name: 'Les histoires d’Eddie' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'EN', exact: true }))
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(story.en.title)
  expect(screen.getByRole('button', { name: 'Read the story' })).toBeTruthy()
  expect(document.documentElement.lang).toBe('en')
})
