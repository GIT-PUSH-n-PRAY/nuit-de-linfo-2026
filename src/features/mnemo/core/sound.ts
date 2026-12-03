/**
 * WebAudio-synthesised casino sounds: no audio files to download.
 * Muted by default; the AudioContext is only created on the first sound
 * played after the player turns sound on (that click is the user gesture).
 */
export type Cue = 'tick' | 'clink' | 'glitch' | 'jackpot'

/** Offsets (ms) of the ball's ticks: dense at first, sparse as the wheel slows. */
export function rattleTimes(durationMs: number): number[] {
  const out: number[] = []
  if (durationMs <= 0) return out
  let t = 0
  let gap = 45
  while (t < durationMs) {
    out.push(Math.round(t))
    t += gap
    gap *= 1.07
  }
  return out
}

type Ctx = Pick<AudioContext, 'currentTime' | 'destination' | 'createOscillator' | 'createGain' | 'resume' | 'state'>

export class Sound {
  enabled = false
  private ctx: Ctx | null = null
  private pending: OscillatorNode[] = []
  private makeCtx: () => Ctx | null

  constructor(makeCtx: () => Ctx | null = defaultCtx) {
    this.makeCtx = makeCtx
  }

  setEnabled(on: boolean) {
    this.enabled = on
    if (!on) this.stop()
  }

  private context(): Ctx | null {
    if (!this.enabled) return null
    if (!this.ctx) this.ctx = this.makeCtx()
    if (this.ctx?.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  /** One enveloped oscillator note, `at` seconds from now. */
  private note(freq: number, at: number, dur: number, type: OscillatorType, peak: number, glideTo?: number) {
    const ctx = this.ctx
    if (!ctx) return
    const t0 = ctx.currentTime + at
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
    this.pending.push(osc)
    osc.onended = () => {
      this.pending = this.pending.filter((o) => o !== osc)
    }
  }

  play(cue: Cue) {
    if (!this.context()) return
    switch (cue) {
      case 'tick':
        this.note(1800, 0, 0.03, 'square', 0.05)
        break
      case 'clink':
        // Two chips touching: bright inharmonic partials, twice.
        for (const at of [0, 0.07]) {
          this.note(2650, at, 0.18, 'sine', 0.12)
          this.note(4120, at, 0.12, 'sine', 0.06)
        }
        break
      case 'glitch':
        for (let i = 0; i < 6; i++) this.note(180 + ((i * 397) % 900), i * 0.04, 0.05, 'sawtooth', 0.05)
        break
      case 'jackpot':
        ;[523, 659, 784, 1047, 1319].forEach((f, i) => this.note(f, i * 0.09, 0.5, 'triangle', 0.1))
        break
    }
  }

  /** The ball rattling around the wheel for the whole spin. */
  rattle(durationMs: number) {
    if (!this.context()) return
    for (const ms of rattleTimes(durationMs)) this.note(1500 + (ms % 7) * 40, ms / 1000, 0.025, 'square', 0.035)
  }

  /** Cut scheduled notes (skip, mute, unmount). */
  stop() {
    for (const o of this.pending) {
      try {
        o.stop()
      } catch {
        /* already stopped */
      }
    }
    this.pending = []
  }
}

function defaultCtx(): Ctx | null {
  const AC = globalThis.AudioContext
  return AC ? new AC() : null
}

/** The casino's one sound board. */
export const sound = new Sound()
