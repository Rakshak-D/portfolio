// Plays Punctum’s day. Loaded when its poster opens, and silent until someone presses play.
import { score, tine, type Note } from '../lib/score.ts'
export { pitch, minuteAt } from '../lib/score.ts'
export class Comb {
  private out: GainNode | null = null
  private waves = new Map<number, AudioBuffer>()
  private generation = 0
  private ringing = new Set<AudioBufferSourceNode>()
  /** `ctx` is made in the press itself, or browsers keep it silent. Null when the computer has no sound: the disc still turns. */
  constructor(private ctx: AudioContext | null) {
    if (!ctx) return
    const soft = ctx.createDynamicsCompressor()
    this.out = ctx.createGain(); this.out.gain.value = 0.34; this.out.connect(soft); soft.connect(ctx.destination)
  }
  get live() { return this.ctx?.state === 'running' }
  private pluck(n: Note, when: number) {
    const c = this.ctx!, key = Math.round(n.hz * 100)
    let wave = this.waves.get(key)
    if (!wave) { const d = tine(n.hz, c.sampleRate); wave = c.createBuffer(1, d.length, c.sampleRate); wave.copyToChannel(d, 0); this.waves.set(key, wave) }
    const s = c.createBufferSource(), g = c.createGain()
    s.buffer = wave; g.gain.value = n.gain; s.connect(g); g.connect(this.out!); s.start(when)
    this.ringing.add(s); s.onended = () => this.ringing.delete(s)
  }
  one(hz: number) { if (this.live) this.pluck({ at: 0, hz, gain: 0.8 }, this.ctx!.currentTime) }
  /** Starts the day and returns a clock in milliseconds that follows what is heard. */
  async play(minutes: number[]) {
    const generation = ++this.generation
    await Promise.race([this.ctx?.resume(), new Promise((r) => setTimeout(r, 300))]).catch(() => {})
    if (generation !== this.generation) return
    const s = score(minutes), live = this.live, t0 = live ? this.ctx!.currentTime + 0.06 : performance.now()
    if (live) for (const n of s.notes) this.pluck(n, t0 + n.at / 1000)
    return { ...s, audible: live, now: () => (live ? (this.ctx!.currentTime - t0) * 1000 : performance.now() - t0) }
  }
  stop() { this.generation++; for (const s of this.ringing) try { s.stop() } catch {} this.ringing.clear() }
}
