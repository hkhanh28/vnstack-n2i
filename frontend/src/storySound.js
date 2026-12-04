// Created only after a click with sound enabled; no downloaded audio.
export async function playStorySound(reward = false) {
  let context
  try {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    context = new Audio()
    if (context.state === 'suspended') await context.resume()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const start = context.currentTime
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(reward ? 660 : 440, start)
    oscillator.frequency.exponentialRampToValueAtTime(reward ? 990 : 550, start + 0.12)
    gain.gain.setValueAtTime(0.025, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.onended = async () => {
      try { await context.close() } catch { /* sound is optional */ }
    }
    oscillator.start(start)
    oscillator.stop(start + 0.26)
  } catch {
    try { await context?.close() } catch { /* reading continues without sound */ }
  }
}
