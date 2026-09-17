import { useEffect, useMemo, useState } from 'react'
import { createCurve, robustDomain, sampleAt } from './math/superellipse'
import { ShapePlot } from './components/ShapePlot'
import { GraphPlot } from './components/GraphPlot'
import { AudioControls, ShapeControls, TransportControls } from './components/Controls'
import { ExplanationPanel } from './components/ExplanationPanel'
import { useAnimationClock } from './hooks/useAnimationClock'
import { useSonification } from './hooks/useSonification'
import type { VoiceName, VoiceSettings } from './audio/sonification'

const initialVoices: VoiceSettings = { speed:false, acceleration:false, jerk:false, curvature:true }

function useDesktopLayout() {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 901px)').matches)
  useEffect(() => { const query = window.matchMedia('(min-width: 901px)'), update = () => setDesktop(query.matches); update(); query.addEventListener('change', update); return () => query.removeEventListener('change', update) }, [])
  return desktop
}

function Disclosure({ title, description, children }: { title:string; description:string; children:React.ReactNode }) {
  const desktop = useDesktopLayout(), [expanded, setExpanded] = useState(false), open = desktop || expanded
  const contentId = `${title.toLowerCase().replaceAll(' ', '-')}-content`
  return <section className="disclosure"><button className="disclosure-trigger" type="button" aria-expanded={open} aria-controls={contentId} onClick={() => setExpanded(value => !value)}><span><strong>{title}</strong><small>{description}</small></span><span aria-hidden="true" className="disclosure-chevron">{open ? '−' : '+'}</span></button>{open && <div id={contentId} className="disclosure-content">{children}</div>}</section>
}

export default function App() {
  const [model, setModel] = useState<'superellipse'|'rounded'>('superellipse'), [exponent, setExponent] = useState(4), [lap, setLap] = useState(.125), [axis, setAxis] = useState<'parameter'|'distance'>('parameter'), [playing, setPlaying] = useState(false), [rate, setRate] = useState(1), [normal, setNormal] = useState(true), [circle, setCircle] = useState(true), [sound, setSound] = useState(false), [muted, setMuted] = useState(false), [volume, setVolume] = useState(.34), [pan, setPan] = useState(false), [voices, setVoices] = useState(initialVoices), [solo, setSolo] = useState<VoiceName|null>(null)
  const curve = useMemo(() => createCurve(model, exponent), [model, exponent]), sample = useMemo(() => sampleAt(curve, lap, axis), [curve, lap, axis])
  const domains = useMemo(() => ({ speed:robustDomain(curve.samples.map(s => s.speed)), acceleration:robustDomain(curve.samples.map(s => s.accelerationMagnitude)), jerk:robustDomain(curve.samples.map(s => s.jerkMagnitude)), curvature:robustDomain(curve.samples.map(s => s.curvature)) }), [curve])
  const sonifier = useSonification(sample, domains, voices, solo, volume, pan, sound && !muted)
  useAnimationClock(playing, rate, d => setLap(value => (value + d * .1) % 1))
  useEffect(() => { if (!playing) void sonifier.suspend() }, [playing, sonifier])
  useEffect(() => { const key = (e:KeyboardEvent) => { if ((e.target as HTMLElement).matches('input,select,button')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setLap(value => (value + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? .05 : .003) + 1) % 1) } if (e.key === ' ') { e.preventDefault(); setPlaying(value => !value) } if (e.key.toLowerCase() === 'm') setMuted(value => !value) }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) }, [])
  useEffect(() => { const hide = () => { if (document.hidden) { setPlaying(false); sonifier.suspend() } }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide) }, [sonifier])
  const enable = async () => { await sonifier.enable(); setSound(true) }
  const setLapFromGraph = (value:number) => { if (axis === 'parameter') setLap(value); else setLap(sampleAt(curve, value, 'distance').u) }
  const toggleVoice = (name:VoiceName) => setVoices(value => ({ ...value, [name]:!value[name] }))
  const play = () => { if (!playing) void sonifier.enable(); setPlaying(value => !value) }
  const reset = () => { setPlaying(false); setLap(0) }
  const audio = <AudioControls enabled={sound} muted={muted} volume={volume} pan={pan} voices={voices} solo={solo} onEnable={enable} onMute={() => setMuted(value => !value)} onVolume={setVolume} onPan={setPan} onVoice={toggleVoice} onSolo={name => setSolo(value => value === name ? null : name)} onPreview={async name => { await sonifier.enable(); sonifier.preview(name) }}/>
  const graphs = <div className="graphs"><div className="graphs-intro"><p className="eyebrow">Synchronized traces</p><h2>One moving point, four ways to describe it</h2><p>Tap or drag any graph or the shape. The coral line is the same position everywhere.</p></div><GraphPlot id="speed" label="Speed" notation="|v(t)|" description="How fast the simulated point moves under this parameter." color="#159c9b" samples={curve.samples} current={sample} axis={axis} value={s => s.speed} onLap={setLapFromGraph}/><GraphPlot id="accel" label="Acceleration" notation="|a(t)|" description="How much the simulated velocity is changing." color="#c77916" samples={curve.samples} current={sample} axis={axis} value={s => s.accelerationMagnitude} onLap={setLapFromGraph}/><GraphPlot id="jerk" label="Jerk" notation="|j(t)|" description="How quickly the simulated acceleration changes." color="#9953c7" samples={curve.samples} current={sample} axis={axis} value={s => s.jerkMagnitude} onLap={setLapFromGraph}/><GraphPlot id="curvature" label="Curvature" notation="κ(t)" description="A geometric measure of how sharply the outline itself turns." color="#1766ca" samples={curve.samples} current={sample} axis={axis} value={s => s.curvature} onLap={setLapFromGraph}/></div>
  return <main><header><div><p className="eyebrow">Interactive geometry instrument</p><h1>Squircle Lab</h1><p className="subtitle">A visual and auditory instrument for understanding smooth corners.</p></div><p className="model-note">Superellipse learning model<br/>Not an exact Figma or Apple curve</p></header><div className="instrument"><aside><ShapePlot curve={curve} sample={sample} axis={axis} onLap={setLapFromGraph} showNormal={normal} showOsculating={circle}/><TransportControls playing={playing} rate={rate} lap={axis === 'parameter' ? lap : sample.s} axis={axis} onPlay={play} onReset={reset} onRate={setRate} onLap={setLapFromGraph} onAxis={setAxis}/><Disclosure title="Shape options" description="Model, exponent, and visual guides"><ShapeControls model={model} exponent={exponent} normal={normal} circle={circle} onModel={setModel} onExponent={setExponent} onNormal={setNormal} onCircle={setCircle}/></Disclosure><Disclosure title="Sonification" description="Optional sound controls">{audio}</Disclosure></aside><Disclosure title="Graphs" description="Four synchronized traces">{graphs}</Disclosure></div>{sample.singular && <p className="warning" role="alert">This point is mathematically singular for the current parameterization. The simulator shows a gap rather than pretending it is an ordinary finite measurement.</p>}<ExplanationPanel curve={curve} sample={sample}/></main>
}
