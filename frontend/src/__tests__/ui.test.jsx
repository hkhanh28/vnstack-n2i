// Small component tests for the shared UI pieces.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ErrorState, Loading, pluralExhibits } from '../ui.jsx'

afterEach(cleanup)

describe('Loading', () => {
  it('renders a polite loading status', () => {
    render(<Loading />)
    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Chargement')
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
})

describe('pluralExhibits', () => {
  it('pluralises in French', () => {
    expect(pluralExhibits(1)).toBe('1 exposition')
    expect(pluralExhibits(6)).toBe('6 expositions')
  })
})
