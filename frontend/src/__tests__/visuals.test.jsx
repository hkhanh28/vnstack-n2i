// visuals.js: accent sampling + accent/reduced-motion/scroll-position hooks.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { idHash, sampleAccent, useExhibitAccent, useReducedMotion, useScrollPosition } from '../visuals.js'

function makeData(r, g, b) {
  const data = new Uint8ClampedArray(12 * 12 * 4)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
    data[i + 3] = 255
  }
  return data
}

function installCanvas({ data = makeData(200, 100, 50), throwing = false, noCtx = false } = {}) {
  const ctx = {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => {
      if (throwing) throw new Error('cors blocked')
      return { data }
    }),
  }
  const fakeCanvas = { width: 0, height: 0, getContext: vi.fn(() => (noCtx ? null : ctx)) }
  const originalCreateElement = document.createElement.bind(document)
  const spy = vi
    .spyOn(document, 'createElement')
    .mockImplementation((tag) => (tag === 'canvas' ? fakeCanvas : originalCreateElement(tag)))
  return { ctx, fakeCanvas, spy }
}

function stubMatchMedia(matches) {
  const handlers = new Map()
  const media = {
    matches,
    addEventListener: vi.fn((type, cb) => handlers.set(type, cb)),
    removeEventListener: vi.fn((type, _cb) => handlers.delete(type)),
  }
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  return { media, handlers }
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('idHash', () => {
  it('is deterministic and returns a non-negative integer', () => {
    expect(idHash('solar-skin')).toBe(idHash('solar-skin'))
    expect(idHash('')).toBe(0)
    expect(Number.isInteger(idHash('x'))).toBe(true)
    expect(idHash('anything')).toBeGreaterThanOrEqual(0)
  })
})

describe('sampleAccent', () => {
  it('samples the central region, stores the colour and notifies listeners', () => {
    const { ctx, spy } = installCanvas()
    const { result } = renderHook(() => useExhibitAccent({ id: 'acc-e1', room: 'energy' }))
    expect(result.current).toBe('#E8A33D')
    act(() => {
      sampleAccent({ naturalWidth: 100, naturalHeight: 80 }, 'acc-e1')
    })
    expect(spy).toHaveBeenCalledWith('canvas')
    expect(ctx.drawImage).toHaveBeenCalledWith(expect.anything(), 25, 20, 50, 40, 0, 0, 12, 12)
    expect(result.current).toMatch(/^hsl\(\d+ \d+% 72%\)$/)
  })

  it('uses the id hash for hue when every pixel is identical (d === 0)', () => {
    installCanvas({ data: makeData(90, 90, 90) })
    const { result } = renderHook(() => useExhibitAccent({ id: 'acc-gray', room: 'space' }))
    act(() => {
      sampleAccent({ naturalWidth: 50, naturalHeight: 50 }, 'acc-gray')
    })
    expect(result.current).toBe(`hsl(${idHash('acc-gray') % 360} 40% 72%)`)
  })

  it('is a no-op for images with no natural width', () => {
    const { spy } = installCanvas()
    expect(() => {
      sampleAccent({ naturalWidth: 0 }, 'acc-zero')
    }).not.toThrow()
    expect(spy).not.toHaveBeenCalled()
  })

  it('is a no-op when the id is already cached', () => {
    const { spy } = installCanvas({ data: makeData(10, 20, 30) })
    sampleAccent({ naturalWidth: 10 }, 'acc-cached')
    expect(spy).toHaveBeenCalledTimes(1)
    sampleAccent({ naturalWidth: 10, naturalHeight: 10 }, 'acc-cached')
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('swallows errors from reading pixels', () => {
    const { ctx } = installCanvas({ throwing: true })
    const { result } = renderHook(() => useExhibitAccent({ id: 'acc-throw', room: 'nature' }))
    expect(() => {
      act(() => sampleAccent({ naturalWidth: 10, naturalHeight: 10 }, 'acc-throw'))
    }).not.toThrow()
    expect(ctx.drawImage).toHaveBeenCalled()
    expect(result.current).toBe('#7CB87C')
  })

  it('leaves the colour unset when the canvas context is missing', () => {
    installCanvas({ noCtx: true })
    const { result } = renderHook(() => useExhibitAccent({ id: 'acc-noctx', room: 'health' }))
    act(() => {
      sampleAccent({ naturalWidth: 10, naturalHeight: 10 }, 'acc-noctx')
    })
    expect(result.current).toBe('#4DB6A0')
  })
})

describe('useExhibitAccent', () => {
  it('falls back to the room accent for unknown rooms and missing exhibits', () => {
    const { result: unknownRoom } = renderHook(() => useExhibitAccent({ id: 'x', room: 'bogus' }))
    expect(unknownRoom.current).toBe('#ABA398')
    const { result: noExhibit } = renderHook(() => useExhibitAccent())
    expect(noExhibit.current).toBe('#ABA398')
  })

  it('notifies remaining subscribers after one hook unsubscribes', () => {
    installCanvas({ data: makeData(5, 200, 120) })
    const first = renderHook(() => useExhibitAccent({ id: 'acc-unsub', room: 'culture' }))
    first.unmount()
    const second = renderHook(() => useExhibitAccent({ id: 'acc-unsub', room: 'culture' }))
    expect(second.result.current).toBe('#C96F4A')
    expect(() => act(() => sampleAccent({ naturalWidth: 8, naturalHeight: 8 }, 'acc-unsub'))).not.toThrow()
    expect(second.result.current).toMatch(/^hsl\(/)
  })
})

describe('useReducedMotion', () => {
  it('returns false when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined)
    const { result } = renderHook(() => useReducedMotion())
    expect(result.current).toBe(false)
  })

  it('reflects matchMedia and updates on change events', () => {
    const { media, handlers } = stubMatchMedia(false)
    const { result, unmount } = renderHook(() => useReducedMotion())
    expect(result.current).toBe(false)
    media.matches = true
    act(() => handlers.get('change')())
    expect(result.current).toBe(true)
    unmount()
    expect(media.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function))
  })
})

describe('useScrollPosition', () => {
  it('does nothing when the ref has no element', () => {
    stubMatchMedia(false)
    const addSpy = vi.spyOn(window, 'addEventListener')
    const { result } = renderHook(() => useScrollPosition({ current: null }))
    expect(result.current).toBeUndefined()
    expect(addSpy).not.toHaveBeenCalledWith('scroll', expect.any(Function))
  })

  it('does nothing when reduced motion is on', () => {
    stubMatchMedia(true)
    const addSpy = vi.spyOn(window, 'addEventListener')
    const el = { style: { setProperty: vi.fn() }, getBoundingClientRect: vi.fn(() => ({ top: 0, height: 100 })) }
    renderHook(() => useScrollPosition({ current: el }))
    expect(el.style.setProperty).not.toHaveBeenCalled()
    expect(addSpy).not.toHaveBeenCalledWith('scroll', expect.any(Function))
  })

  it('sets --scroll/--entrance on mount, on scroll and on resize, then cleans up', () => {
    stubMatchMedia(false)
    const raf = vi.fn((cb) => {
      cb()
      return 0
    })
    const caf = vi.fn()
    vi.stubGlobal('requestAnimationFrame', raf)
    vi.stubGlobal('cancelAnimationFrame', caf)
    vi.stubGlobal('innerHeight', 800)
    const rect = vi.fn()
      .mockReturnValueOnce({ top: 100, height: 500 })
      .mockReturnValueOnce({ top: 400, height: 500 })
      .mockReturnValue({ top: 200, height: 500 })
    const el = { style: { setProperty: vi.fn() }, getBoundingClientRect: rect }
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    const { unmount } = renderHook(() => useScrollPosition({ current: el }))

    // initial mount: (800 - 100) / (800 + 500) = 700/1300; entrance clamps to 1
    expect(el.style.setProperty).toHaveBeenNthCalledWith(1, '--scroll', 700 / 1300)
    expect(el.style.setProperty).toHaveBeenNthCalledWith(2, '--entrance', 1)
    expect(addSpy).toHaveBeenCalledWith('scroll', expect.any(Function), { passive: true })
    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })
    expect(el.style.setProperty).toHaveBeenCalledWith('--scroll', 400 / 1300)

    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    expect(rect).toHaveBeenCalledTimes(3)

    unmount()
    expect(caf).toHaveBeenCalled()
    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function))
    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function))
  })
})
