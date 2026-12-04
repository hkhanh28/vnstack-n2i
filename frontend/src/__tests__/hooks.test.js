// useFetch hook (hooks.js): idle/loading/ok/error states, retry, abort.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useFetch } from '../hooks.js'

const fetchJson = vi.fn()

vi.mock('../api.js', () => ({
  fetchJson: (...args) => fetchJson(...args),
}))

afterEach(() => {
  cleanup()
  fetchJson.mockReset()
})

describe('useFetch', () => {
  it('goes idle when path is null', () => {
    const { result } = renderHook(() => useFetch(null))
    expect(result.current.status).toBe('idle')
    expect(fetchJson).not.toHaveBeenCalled()
  })

  it('loads then transitions to ok with data', async () => {
    fetchJson.mockResolvedValue({ count: 3 })
    const { result } = renderHook(() => useFetch('/memory'))
    expect(result.current.status).toBe('loading')
    await act(async () => {})
    expect(result.current.status).toBe('ok')
    expect(result.current.data).toEqual({ count: 3 })
    expect(result.current.error).toBe('')
  })

  it('transitions to error and keeps the message', async () => {
    fetchJson.mockRejectedValue(new Error('api down'))
    const { result } = renderHook(() => useFetch('/memory'))
    await act(async () => {})
    expect(result.current.status).toBe('error')
    expect(result.current.error).toBe('api down')
  })

  it('re-runs the fetch when retry is called', async () => {
    fetchJson.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce({ ok: true })
    const { result } = renderHook(() => useFetch('/memory'))
    await act(async () => {})
    expect(result.current.status).toBe('error')
    act(() => result.current.retry())
    expect(result.current.status).toBe('loading')
    await act(async () => {})
    expect(result.current.status).toBe('ok')
    expect(fetchJson).toHaveBeenCalledTimes(2)
  })

  it('ignores the result after an unmount (abort on cleanup)', async () => {
    fetchJson.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ x: 1 }), 50)))
    const { unmount } = renderHook(() => useFetch('/memory'))
    unmount()
    await act(async () => { await new Promise((r) => setTimeout(r, 60)) })
    expect(fetchJson).toHaveBeenCalledTimes(1)
  })
})