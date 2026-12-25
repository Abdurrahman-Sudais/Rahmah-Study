'use client'
/** Small built-in sounds, made on the phone with Web Audio: nothing to download. */
const KEY = 'rpr-sound'
let ctx: AudioContext | null = null

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {}
}

function tone(freq: number, start: number, length: number, type: OscillatorType, volume: number) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start)
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start)
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(ctx.currentTime + start)
  osc.stop(ctx.currentTime + start + length + 0.05)
}

export function playSound(kind: 'right' | 'wrong' | 'win') {
  if (!soundOn()) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    if (kind === 'right') {
      tone(880, 0, 0.18, 'sine', 0.25) // A5
      tone(1318.5, 0.09, 0.32, 'sine', 0.22) // E6: a bright "ding"
    } else if (kind === 'wrong') {
      tone(196, 0, 0.22, 'triangle', 0.3)
      tone(155.6, 0.12, 0.3, 'triangle', 0.28) // a low "bonk"
    } else {
      ;[523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, i * 0.1, 0.35, 'sine', 0.2))
    }
  } catch {}
  if (kind === 'wrong') navigator.vibrate?.(60)
}
