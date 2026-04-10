// src/services/playAudio.ts

import { setMouthOpen } from './live2dController'

let sharedCtx: AudioContext | null = null
let activeAudio: HTMLAudioElement | null = null

const EMOTION_TAG_RE = /'''(?:blushing|angry|thinking|smile|normal)'''/gi
const PAREN_TAG_RE = /^\s*\((?:blushing|angry|thinking|smile|normal)\)\s*/i

function stripEmotionTags(text: string): string {
  return text
    .replace(EMOTION_TAG_RE, '')
    .replace(PAREN_TAG_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function playAudio(
  text: string,
  onSpeakingChange?: (speaking: boolean) => void
) {
  const cleanText = stripEmotionTags(text)
  if (!cleanText) return

  // Stop any currently playing audio (prevents overlap + keeps lipsync correct)
  try {
    if (activeAudio) {
      activeAudio.pause()
      activeAudio.currentTime = 0
    }
  } catch {}

  let url: string | null = null
  let raf = 0

  const audio = new Audio()
  activeAudio = audio

  let source: MediaElementAudioSourceNode | null = null
  let analyser: AnalyserNode | null = null

  // Mouth smoothing state
  let mouthSmooth = 0
  let speaking = false

  // Tuning knobs (adjust if mouth opens too much/too little)
  const floor = 0.02      // noise gate
  const gain = 3.0        // sensitivity
  const attack = 0.35     // open speed
  const release = 0.18    // close speed
  const speakThreshold = 0.08 // speaking true/false threshold after smoothing

  const cleanup = () => {
    cancelAnimationFrame(raf)
    raf = 0

    // reset mouth + speaking
    setMouthOpen(0)
    mouthSmooth = 0

    if (speaking) {
      speaking = false
      onSpeakingChange?.(false)
    } else {
      onSpeakingChange?.(false)
    }

    try {
      source?.disconnect()
    } catch {}
    try {
      analyser?.disconnect()
    } catch {}

    source = null
    analyser = null

    if (url) {
      URL.revokeObjectURL(url)
      url = null
    }

    if (activeAudio === audio) activeAudio = null
  }

  try {
    const res = await fetch('http://127.0.0.1:5055/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText }),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      console.error('TTS failed:', res.status, errText)
      cleanup()
      return
    }

    const blob = await res.blob()
    url = URL.createObjectURL(blob)
    audio.src = url

    if (!sharedCtx) {
      sharedCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
    const ctx = sharedCtx

    // Important:
    // createMediaElementSource() can only be used once per HTMLAudioElement.
    // We create a new Audio() each call, so it’s safe.
    source = ctx.createMediaElementSource(audio)
    analyser = ctx.createAnalyser()
    analyser.fftSize = 2048

    source.connect(analyser)
    analyser.connect(ctx.destination)

    const data = new Uint8Array(analyser.fftSize)

    const tick = () => {
      if (!analyser) return

      analyser.getByteTimeDomainData(data)

      // RMS (0..~1)
      let sum = 0
      for (let i = 0; i < data.length; i++) {
        const x = (data[i] - 128) / 128
        sum += x * x
      }
      let rms = Math.sqrt(sum / data.length)

      // Gate + gain
      rms = Math.max(0, rms - floor) * gain
      const target = Math.max(0, Math.min(1, rms))

      // Attack/Release smoothing
      const k = target > mouthSmooth ? attack : release
      mouthSmooth = mouthSmooth + (target - mouthSmooth) * k

      // Drive Live2D mouth
      setMouthOpen(mouthSmooth)

      // Speaking state (for UI / animation toggles)
      const nowSpeaking = mouthSmooth > speakThreshold
      if (nowSpeaking !== speaking) {
        speaking = nowSpeaking
        onSpeakingChange?.(speaking)
      }

      raf = requestAnimationFrame(tick)
    }

    audio.onplay = async () => {
      try {
        await ctx.resume()
      } catch {}
      tick()
    }

    audio.onended = cleanup
    audio.onerror = cleanup
    audio.onpause = () => {
      // If paused before ending, reset mouth
      cleanup()
    }

    await audio.play()
  } catch (e) {
    console.error('Audio error:', e)
    cleanup()
  }
}
