// Component tests for the memory bars (personal + collective in the header).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import MemoryBar from '../components/MemoryBar.jsx'

// Mock the data hooks: /exhibits returns 36 cards, /memory returns the
// collective counter; memoryMode.error simulates an unreachable API.
const { mockUseFetch, memoryMode } = vi.hoisted(() => {
  const memoryMode = { error: false, notes: 0 }
  const mockUseFetch = (url) => {
    if (url === '/memory') {
      return memoryMode.error
        ? { status: 'error', error: 'api down' }
        : { status: 'ok', data: { count: 3, total: 36, notes: memoryMode.notes } }
    }
    return {
      status: 'ok',
      data: Array.from({ length: 36 }, (_, i) => ({ id: `exhibit-${i}` })),
    }
  }
  return { mockUseFetch, memoryMode }
})

vi.mock('../hooks.js', () => ({
  useFetch: (url) => mockUseFetch(url),
}))

afterEach(cleanup)

describe('MemoryBar', () => {
  it('renders 0 % when the memory is empty', () => {
    localStorage.removeItem('vnstack.revealed')
    render(<MemoryBar />)
    const bar = screen.getByRole('progressbar')
    expect(bar.getAttribute('aria-valuenow')).toBe('0')
    expect(bar.textContent).toContain('Mémoire du musée : 0 %')
  })

  it('shows the revealed share of the catalogue', () => {
    localStorage.setItem('vnstack.revealed', JSON.stringify(['solar-skin']))
    render(<MemoryBar />)
    const bar = screen.getByRole('progressbar')
    expect(bar.getAttribute('aria-valuenow')).toBe('3') // 1 / 36
    expect(bar.textContent).toContain('Mémoire du musée : 3 %')
  })

  it('stays at 0 % when localStorage throws', () => {
    const originalGet = Storage.prototype.getItem
    Storage.prototype.getItem = () => {
      throw new Error('storage blocked')
    }
    try {
      render(<MemoryBar />)
      expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0')
    } finally {
      Storage.prototype.getItem = originalGet
    }
  })

  it('shows the collective memory next to the personal meter', () => {
    localStorage.removeItem('vnstack.revealed')
    render(<MemoryBar />)
    expect(screen.getByText('Mémoire collective : 3/36')).toBeTruthy()
  })

  it('counts free-text souvenirs left through curl next to the collective memory', () => {
    memoryMode.notes = 2
    try {
      render(<MemoryBar />)
      expect(screen.getByText(/Mémoire collective : 3\/36 · 2 mot/)).toBeTruthy()
    } finally {
      memoryMode.notes = 0
    }
  })

  it('hides the collective counter when the API is unreachable', () => {
    memoryMode.error = true
    try {
      render(<MemoryBar />)
      // The pill keeps its place (no layout shift), but it is invisible and
      // hidden from screen readers: no false "0/36" is announced.
      const pill = screen.getByText(/Mémoire collective/)
      expect(pill.getAttribute('aria-hidden')).toBe('true')
      expect(pill.classList.contains('is-pending')).toBe(true)
      // the personal meter still renders
      expect(screen.getByRole('progressbar')).toBeTruthy()
    } finally {
      memoryMode.error = false
    }
  })
})
