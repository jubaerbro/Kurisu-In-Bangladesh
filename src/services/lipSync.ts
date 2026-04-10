// src/services/lipSync.ts
import { setMouthOpen } from './live2dController'

export function startLipSync(audio: HTMLAudioElement) {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
  const ctx = new AudioCtx()

  // If browser blocks audio context, resume on first user interaction; this helps.
  void ctx.resume()

  const source = ctx.createMediaElementSource(audio)
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 2048

  source.connect(analyser)
  analyser.connect(ctx.destination)

  const data = new Uint8Array(analyser.fftSize)

  let raf = 0
  let smoothed = 0

  // Tuning (feel free to tweak)
  const floor = 0.02
  const gain = 0.8
  const attack = 0.25
  const release = 0.18

  const tick = () => {
    analyser.getByteTimeDomainData(data)

    let sum = 0
    for (let i = 0; i < data.length; i++) {
      const x = (data[i] - 128) / 128
      sum += x * x
    }
    let rms = Math.sqrt(sum / data.length)

    rms = Math.max(0, rms - floor) * gain
    const target = Math.max(0, Math.min(1, rms))

    const k = target > smoothed ? attack : release
    smoothed = smoothed + (target - smoothed) * k

    setMouthOpen(smoothed)

    raf = requestAnimationFrame(tick)
  }

  const stop = async () => {
    cancelAnimationFrame(raf)
    setMouthOpen(0)
    try {
      source.disconnect()
      analyser.disconnect()
    } catch {}
    try {
      await ctx.close()
    } catch {}
  }

  raf = requestAnimationFrame(tick)

  audio.addEventListener('pause', () => { void stop() }, { once: true })
  audio.addEventListener('ended', () => { void stop() }, { once: true })

  return { stop }
}
