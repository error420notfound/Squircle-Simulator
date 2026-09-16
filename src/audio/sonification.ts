export type VoiceName = 'speed' | 'acceleration' | 'jerk' | 'curvature'
export type VoiceSettings = Record<VoiceName, boolean>
export const safeAudioValue = (value: number, low: number, high: number) => Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : low
export const logFrequency = (normalized: number, low: number, high: number) => low * (high / low) ** safeAudioValue(normalized, 0, 1)

type Voice = { osc: OscillatorNode; gain: GainNode; filter?: BiquadFilterNode }
export class Sonifier {
  context: AudioContext | null = null; master: GainNode | null = null; compressor: DynamicsCompressorNode | null = null; panner: StereoPannerNode | null = null; voices = new Map<VoiceName, Voice>()
  async enable() {
    if (!this.context) {
      this.context = new AudioContext(); this.master = this.context.createGain(); this.compressor = this.context.createDynamicsCompressor(); this.panner = this.context.createStereoPanner()
      this.master.gain.value = .38; this.compressor.threshold.value = -18; this.compressor.ratio.value = 12
      this.master.connect(this.compressor).connect(this.panner).connect(this.context.destination)
      ;(['speed', 'acceleration', 'jerk', 'curvature'] as VoiceName[]).forEach(name => this.createVoice(name))
    }
    await this.context.resume()
  }
  private createVoice(name: VoiceName) {
    if (!this.context || !this.master) return
    const osc = this.context.createOscillator(), gain = this.context.createGain(); osc.type = name === 'speed' ? 'sine' : name === 'acceleration' ? 'triangle' : name === 'curvature' ? 'sine' : 'square'; gain.gain.value = 0
    let filter: BiquadFilterNode | undefined
    if (name === 'jerk') { filter = this.context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 550; osc.connect(filter).connect(gain) } else osc.connect(gain)
    gain.connect(this.master); osc.start(); this.voices.set(name, { osc, gain, filter })
  }
  update(values: Partial<Record<VoiceName, number | null>>, settings: VoiceSettings, solo: VoiceName | null, volume: number, pan: number, enabled: boolean) {
    if (!this.context || !this.master || !this.panner) return; const now = this.context.currentTime
    this.master.gain.setTargetAtTime(safeAudioValue(volume, 0, .65), now, .04); this.panner.pan.setTargetAtTime(safeAudioValue(pan, -.35, .35), now, .08)
    for (const [name, voice] of this.voices) {
      const value = values[name], audible = enabled && value !== null && settings[name] && (!solo || solo === name)
      const ranges: Record<VoiceName, [number, number]> = { speed: [160, 420], acceleration: [260, 620], jerk: [90, 210], curvature: [190, 720] }
      voice.osc.frequency.setTargetAtTime(logFrequency(value ?? 0, ...ranges[name]), now, .045)
      voice.gain.gain.setTargetAtTime(audible ? (name === 'curvature' ? .16 : .08) : 0, now, .035)
    }
  }
  preview(name: VoiceName) { if (!this.context) return; const v = this.voices.get(name); if (!v) return; const now = this.context.currentTime; const [low, high]: [number, number] = name === 'curvature' ? [190, 720] : [160, 420]; v.gain.gain.cancelScheduledValues(now); v.gain.gain.setValueAtTime(0, now); v.gain.gain.linearRampToValueAtTime(.12, now + .04); v.osc.frequency.linearRampToValueAtTime(logFrequency(.8, low, high), now + .32); v.gain.gain.linearRampToValueAtTime(0, now + .55) }
  async suspend() { if (this.context?.state === 'running') await this.context.suspend() }
  close() { this.voices.forEach(v => v.osc.stop()); this.voices.clear(); this.context?.close(); this.context = null }
}
