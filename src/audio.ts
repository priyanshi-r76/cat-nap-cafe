let audio: AudioContext | undefined
let ambience: GainNode | undefined

function context() {
  const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Audio) return
  try {
    audio ??= new Audio()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    return audio
  } catch { return }
}

function noise(ctx: AudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  let soft = 0
  for (let i = 0; i < samples.length; i++) {
    soft = soft * .86 + (Math.random() * 2 - 1) * .14
    samples[i] = soft
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  return src
}

export function roomTone(enabled: boolean) {
  if (!enabled) { if (audio && ambience) ambience.gain.setTargetAtTime(0, audio.currentTime, .16); return }
  const ctx = context()
  if (!ctx) return
  if (!ambience) {
    const source = noise(ctx, 5), filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 340
    ambience = ctx.createGain()
    ambience.gain.value = 0
    source.loop = true
    source.connect(filter).connect(ambience).connect(ctx.destination)
    source.start()
  }
  ambience.gain.setTargetAtTime(.085, ctx.currentTime, .3)
}

export function sound(kind: 'tap' | 'cat' | 'hiss' | 'purr', enabled: boolean) {
  if (!enabled) return
  const ctx = context()
  if (!ctx) return
  const now = ctx.currentTime, gain = ctx.createGain()
  gain.connect(ctx.destination)
  if (kind === 'hiss') {
    const source = noise(ctx, .36), filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1700
    source.connect(filter).connect(gain)
    gain.gain.setValueAtTime(.24, now)
    gain.gain.exponentialRampToValueAtTime(.001, now + .35)
    source.start()
    return
  }
  const osc = ctx.createOscillator()
  const time = kind === 'purr' ? 1.8 : .13
  osc.type = kind === 'purr' ? 'triangle' : 'sine'
  osc.frequency.setValueAtTime(kind === 'purr' ? 57 : kind === 'cat' ? 380 : 260, now)
  osc.frequency.exponentialRampToValueAtTime(kind === 'purr' ? 45 : 150, now + time)
  osc.connect(gain)
  gain.gain.setValueAtTime(.001, now)
  if (kind === 'purr') {
    for (let i = 0; i < 60; i++) gain.gain.linearRampToValueAtTime(i % 2 ? .065 * (1 - i / 60) : .006, now + (i + 1) * time / 60)
  } else {
    gain.gain.linearRampToValueAtTime(.09, now + .014)
    gain.gain.exponentialRampToValueAtTime(.001, now + time)
  }
  osc.start()
  osc.stop(now + time)
}
