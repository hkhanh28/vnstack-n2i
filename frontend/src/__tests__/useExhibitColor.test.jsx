// useExhibitColor hook: cached per-exhibit accent colour sampled from the
// central region of the exhibit image, with fallbacks when canvas/Image are
// unavailable, the canvas context is missing, or reading pixels throws.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, renderHook } from '@testing-library/react'
import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import { useExhibitColor } from '../useExhibitColor.js'

// 40x40 canvas -> 1600 pixels -> 6400 bytes of RGBA data.
function makeData(r, g, b) {
  const data = new Uint8ClampedArray(40 * 40 * 4)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
    data[i + 3] = 255
  }
  return data
}

function installCanvas({ noCtx = false, data, throwing = false } = {}) {
  const ctx = {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => {
      if (throwing) throw new Error('tainted canvas')
      return { data }
    }),
  }
  const fakeCanvas = {
    width: 0,
    height: 0,
    // arrow defined in the BODY so it can see `ctx` (a default-parameter
    // arrow would live in the parameter scope and throw ReferenceError)
    getContext: vi.fn(() => (noCtx ? null : ctx)),
  }
  const originalCreateElement = document.createElement.bind(document)
  const createElementSpy = vi
    .spyOn(document, 'createElement')
    .mockImplementation((tag) => (tag === 'canvas' ? fakeCanvas : originalCreateElement(tag)))
  return { ctx, fakeCanvas, createElementSpy }
}

function installImage() {
  const img = {
    naturalWidth: 100,
    naturalHeight: 80,
    onload: null,
    _src: '',
    get src() {
      return this._src
    },
    set src(v) {
      this._src = v
    },
  }
  const ImageMock = vi.fn(() => img)
  vi.stubGlobal('Image', ImageMock)
  return { img, ImageMock }
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('rgbToHsl/hslToRgb round trip via onload', () => {
  it('computes the expected accent for a solid red image and caches it', () => {
    const { img, ImageMock } = installImage()
    installCanvas({ data: makeData(255, 0, 0) })
    const { result, unmount } = renderHook(() => useExhibitColor('red-x', 'red.png', 'fallback'))
    expect(result.current).toBe('fallback')
    act(() => {
      img.onload()
    })
    expect(result.current).toBe('rgb(250, 44, 44)')
    // cache hit on the next mount: no new Image, colour straight from cache
    unmount()
    const second = renderHook(() => useExhibitColor('red-x', 'red.png', 'fallback'))
    expect(second.result.current).toBe('rgb(250, 44, 44)')
    expect(ImageMock).toHaveBeenCalledTimes(1)
  })

  it('round-trips green, blue and gray pixels into rgb strings', () => {
    const green = installImage()
    installCanvas({ data: makeData(0, 255, 0) })
    const g = renderHook(() => useExhibitColor('green-x', 'g.png', 'fb'))
    act(() => green.img.onload())
    expect(g.result.current).toBe('rgb(44, 250, 44)')

    const blue = installImage()
    installCanvas({ data: makeData(0, 0, 255) })
    const b = renderHook(() => useExhibitColor('blue-x', 'b.png', 'fb'))
    act(() => blue.img.onload())
    expect(b.result.current).toBe('rgb(44, 44, 250)')

    // gray: max === min -> s = 0, exercising the hslToRgb s === 0 branch
    const gray = installImage()
    installCanvas({ data: makeData(100, 100, 100) })
    const gr = renderHook(() => useExhibitColor('gray-x', 'gray.png', 'fb'))
    act(() => gray.img.onload())
    expect(gr.result.current).toBe('rgb(187, 76, 76)')
  })

  it('round-trips mixed and r-max/g<b pixel buffers', () => {
    const mix = installImage()
    installCanvas({ data: makeData(200, 100, 50) })
    const m = renderHook(() => useExhibitColor('mix-x', 'm.png', 'fb'))
    act(() => mix.img.onload())
    expect(m.result.current).toBe('rgb(250, 110, 41)')

    // max === r with g < b takes the `g < b ? 6 : 0` branch
    const rgm = installImage()
    installCanvas({ data: makeData(255, 100, 200) })
    const r = renderHook(() => useExhibitColor('rgm-x', 'rgm.png', 'fb'))
    act(() => rgm.img.onload())
    expect(r.result.current).toBe('rgb(251, 97, 196)')
  })
})

describe('useExhibitColor fallbacks', () => {
  it('keeps the fallback when Image is undefined', () => {
    vi.stubGlobal('Image', undefined)
    const { result } = renderHook(() => useExhibitColor('no-image', 'x.png', 'fb-image'))
    expect(result.current).toBe('fb-image')
  })

  it('keeps the fallback when document is undefined', () => {
    const realDoc = globalThis.document
    const container = realDoc.createElement('div')
    let seen = 'unset'
    const onColor = (c) => {
      seen = c
    }
    function Probe() {
      const color = useExhibitColor('no-doc', 'x.png', 'fb-doc')
      useEffect(() => onColor(color), [color])
      return null
    }
    vi.stubGlobal('document', undefined)
    let root
    expect(() => {
      act(() => {
        root = createRoot(container)
        root.render(<Probe />)
      })
    }).not.toThrow()
    expect(seen).toBe('fb-doc')
    act(() => root.unmount())
  })

  it('keeps the fallback when the canvas context is missing', () => {
    installImage()
    installCanvas({ noCtx: true })
    const { result } = renderHook(() => useExhibitColor('no-ctx', 'x.png', 'fb-ctx'))
    expect(result.current).toBe('fb-ctx')
  })

  it('keeps the fallback when reading pixels throws', () => {
    const { img } = installImage()
    installCanvas({ data: makeData(1, 2, 3), throwing: true })
    const { result } = renderHook(() => useExhibitColor('tainted', 'x.png', 'fb-tainted'))
    expect(() => act(() => img.onload())).not.toThrow()
    expect(result.current).toBe('fb-tainted')
  })

  it('does not set the colour after unmount (cleanup sets alive=false)', () => {
    const { img } = installImage()
    installCanvas({ data: makeData(0, 0, 255) })
    const seen = []
    function Probe() {
      const color = useExhibitColor('alive-x', 'x.png', 'fb-alive')
      useEffect(() => {
        seen.push(color)
      }, [color])
      return null
    }
    const { unmount } = render(<Probe />)
    unmount()
    act(() => img.onload())
    // only the initial fallback was ever observed; the late onload is ignored
    expect(seen).toEqual(['fb-alive'])
  })
})
