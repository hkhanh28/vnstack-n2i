// Small component tests for the shared UI pieces.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ErrorState, Loading, SLOW_LOADING_MS, pluralExhibits } from '../ui.jsx'

afterEach(cleanup)

describe('Loading', () => {
  it('renders a polite loading status', () => {
    render(<Loading />)
    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Chargement')
    expect(status.textContent).not.toContain('se réveille')
  })

  it('explains the server wake-up when loading takes long', () => {
    vi.useFakeTimers()
    try {
      render(<Loading />)
      act(() => { vi.advanceTimersByTime(SLOW_LOADING_MS) })
      expect(screen.getByRole('status').textContent).toContain('se réveille')
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('ErrorState', () => {
  it('renders the message and a retry button that triggers onRetry', () => {
    const onRetry = vi.fn()
    render(<ErrorState message="service indisponible" onRetry={onRetry} />)
    expect(screen.getByRole('alert').textContent).toContain('service indisponible')
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('points to the rooms instead of retrying when the page does not exist', () => {
    render(
      <MemoryRouter>
        <ErrorState message="exhibit not found" onRetry={vi.fn()} notFound />
      </MemoryRouter>,
    )
    const alert = screen.getByRole('alert')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('n’existe pas')
    expect(alert.textContent).not.toContain('exhibit not found')
    expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Voir toutes les salles' }).getAttribute('href')).toBe('/salles')
  })
})

describe('pluralExhibits', () => {
  it('pluralises in French', () => {
    expect(pluralExhibits(1)).toBe('1 exposition')
    expect(pluralExhibits(6)).toBe('6 expositions')
  })
})
