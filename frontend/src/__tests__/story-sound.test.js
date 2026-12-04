import { afterEach, expect, it, vi } from 'vitest'
import { playStorySound } from '../storySound.js'

afterEach(() => vi.unstubAllGlobals())

it('keeps reading possible when sound is absent or blocked', async () => {
  vi.stubGlobal('AudioContext', undefined)
  vi.stubGlobal('webkitAudioContext', undefined)
  await expect(playStorySound()).resolves.toBeUndefined()
  const close = vi.fn().mockRejectedValue(new Error('closed'))
  vi.stubGlobal('AudioContext', vi.fn(function () { return { state: 'suspended', resume: vi.fn().mockRejectedValue(new Error('blocked')), close } }))
  await expect(playStorySound()).resolves.toBeUndefined()
  expect(close).toHaveBeenCalled()
})

it('uses a running WebKit context and handles close failure after the note', async () => {
  const frequency = { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }
  const oscillator = { frequency, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
  const context = {
    state: 'running', currentTime: 2, destination: {}, close: vi.fn().mockRejectedValue(new Error('already closed')),
    createOscillator: () => oscillator,
    createGain: () => ({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() }),
  }
  vi.stubGlobal('AudioContext', undefined)
  vi.stubGlobal('webkitAudioContext', vi.fn(function () { return context }))
  await playStorySound()
  expect(frequency.setValueAtTime).toHaveBeenCalledWith(440, 2)
  await expect(oscillator.onended()).resolves.toBeUndefined()
})
