// src/services/live2dController.ts

export type MouthSetter = (v: number) => void

let mouthSetter: MouthSetter | null = null

export function registerMouthSetter(fn: MouthSetter) {
  mouthSetter = fn
}

export function setMouthOpen(v: number) {
  if (!mouthSetter) return
  mouthSetter(v)
}
