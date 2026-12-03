// Component test for the memory progress bar (header).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import MemoryBar from '../components/MemoryBar.jsx'

afterEach(cleanup)

vi.mock('../hooks.js', () => ({
  useFetch: () => ({
    status: 'ok',
    data: Array.from({ length: 36 }, (_, i) => ({ id: `exhibit-${i}` })),
  }),
}))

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
})
