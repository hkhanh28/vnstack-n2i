import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import HistoryImage from '../components/HistoryImage.jsx'
import { KindBadge } from '../components/HistoryShared.jsx'
import { milestone, projection } from './history-fixtures.js'
import { setLanguage } from '../language.js'

afterEach(() => { cleanup(); setLanguage('fr') })

it('draws a labelled original SVG for a projection and preserves its fiction badge', () => {
  const { container } = render(<MemoryRouter><KindBadge item={projection} /><HistoryImage item={projection} /></MemoryRouter>)
  expect(screen.getByText('Projection — ce musée imagine')).toBeTruthy()
  expect(screen.getByRole('img', { name: /Illustration dessinée.*2027.*Nature/ }).tagName).toBe('svg')
  expect(container.querySelector('.history-image-lost')).toBeNull()
  expect(container.querySelector('img')).toBeNull()
  expect(container.querySelector('svg').getAttribute('preserveAspectRatio')).toBe('xMidYMid slice')
})

it('moves photo licence and source links to credits while preserving the author', () => {
  const { container } = render(<MemoryRouter><HistoryImage item={milestone} detailed /></MemoryRouter>)
  expect(container.querySelector('figure').classList.contains('history-image-detailed')).toBe(true)
  expect(container.querySelector('figcaption').textContent).toBe('Image authorCrédits')
  expect(screen.getByRole('link', { name: 'Crédits' }).getAttribute('href')).toBe('/credits#cell-image')
  expect(container.querySelector('figcaption a[href^="https"]')).toBeNull()
  expect(screen.getByRole('img', { name: 'Une cellule' }).getAttribute('alt')).toBe('Une cellule')
})

it('shows an honest unavailable state after a failed photo and retries a changed source', () => {
  const view = render(<MemoryRouter><HistoryImage item={milestone} /></MemoryRouter>)
  fireEvent.error(screen.getByRole('img', { name: 'Une cellule' }))
  expect(screen.getByText('Image indisponible. La description reste accessible.')).toBeTruthy()
  expect(screen.getByText('Image author')).toBeTruthy()
  view.rerender(<MemoryRouter><HistoryImage item={{ ...milestone, image: { ...milestone.image, url: 'https://example.org/recovered.jpg' } }} /></MemoryRouter>)
  expect(screen.getByRole('img', { name: 'Une cellule' }).getAttribute('src')).toBe('https://example.org/recovered.jpg')
})

it('does not present a missing historical photo as a future projection', () => {
  render(<MemoryRouter><HistoryImage item={{ ...milestone, image: null, image_lost: true }} /></MemoryRouter>)
  expect(screen.getByText('Image indisponible. La description reste accessible.')).toBeTruthy()
  expect(screen.queryByText('Illustration originale du musée')).toBeNull()
})
