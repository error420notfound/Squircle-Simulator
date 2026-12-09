import type { VoiceName, VoiceSettings } from '../audio/sonification'

type TransportProps = { playing:boolean; rate:number; lap:number; axis:'parameter'|'distance'; onPlay:()=>void; onReset:()=>void; onRate:(n:number)=>void; onLap:(n:number)=>void; onAxis:(a:'parameter'|'distance')=>void }
export function TransportControls(p: TransportProps) {
  return <section className="controls transport" aria-label="Motion controls">
    <div className="transport-actions">
      <button className="primary play-button" onClick={p.onPlay}>{p.playing ? 'Pause' : 'Play'}</button>
      <button onClick={p.onReset}>Reset</button>
      <label className="speed-select"><span>Speed</span><select value={p.rate} onChange={e => p.onRate(+e.target.value)}><option value=".25">¼×</option><option value=".5">½×</option><option value="1">1×</option><option value="2">2×</option></select></label>
    </div>
    <label className="range-control"><span>Lap position</span><input aria-label="Lap position" type="range" min="0" max="1" step=".001" value={p.lap} onChange={e => p.onLap(+e.target.value)}/><output>{p.lap.toFixed(3)}</output></label>
    <fieldset><legend>Graph horizontal axis</legend><label><input type="radio" checked={p.axis === 'parameter'} onChange={() => p.onAxis('parameter')}/> Parameter <i>t</i></label><label><input type="radio" checked={p.axis === 'distance'} onChange={() => p.onAxis('distance')}/> Perimeter distance <i>s</i></label></fieldset>
  </section>
}

type ShapeProps = { model:'superellipse'|'rounded'|'editable'; exponent:number; normal:boolean; circle:boolean; onModel:(m:'superellipse'|'rounded'|'editable')=>void; onExponent:(n:number)=>void; onNormal:(v:boolean)=>void; onCircle:(v:boolean)=>void }
export function ShapeControls(p: ShapeProps) {
  return <section className="controls shape-controls" aria-label="Shape controls">
    <fieldset className="model-picker"><legend>Model</legend><div className="segmented-control" aria-label="Model">{(['superellipse', 'rounded', 'editable'] as const).map(model => <button key={model} type="button" aria-pressed={p.model === model} onClick={() => p.onModel(model)}>{model === 'superellipse' ? 'Superellipse' : model === 'rounded' ? 'Rounded rectangle' : 'Editable'}</button>)}</div><select aria-label="Model" value={p.model} onChange={e => p.onModel(e.target.value as ShapeProps['model'])}><option value="superellipse">Superellipse learning model</option><option value="rounded">Traditional rounded rectangle</option></select></fieldset>
    {p.model === 'superellipse' && <label className="range-control"><span>Exponent <i>n</i></span><input type="range" min="1" max="10" step=".1" value={p.exponent} onChange={e => p.onExponent(+e.target.value)}/><output>{p.exponent.toFixed(1)}</output><small>1 diamond · 2 circle · 4–5 squircle-like · 10 nearly square</small></label>}
    <label className="check"><input type="checkbox" checked={p.normal} onChange={e => p.onNormal(e.target.checked)}/> Show turning direction</label>
    <label className="check"><input type="checkbox" checked={p.circle} onChange={e => p.onCircle(e.target.checked)}/> Show osculating circle when useful</label>
  </section>
}

type AudioProps = { enabled:boolean; muted:boolean; volume:number; pan:boolean; voices:VoiceSettings; solo:VoiceName|null; onEnable:()=>void; onMute:()=>void; onVolume:(n:number)=>void; onPan:(n:boolean)=>void; onVoice:(n:VoiceName)=>void; onSolo:(n:VoiceName)=>void; onPreview:(n:VoiceName)=>void }
export function AudioControls(p: AudioProps) {
  const names: VoiceName[] = ['speed', 'acceleration', 'jerk', 'curvature']
  return <section className="audio controls" aria-label="Sound controls"><div className="audio-top"><div><h2>Sonification</h2><p>Sound supplements the graphs; it never starts on its own.</p></div><button className="primary" onClick={p.onEnable}>{p.enabled ? 'Sound enabled' : 'Enable sound'}</button></div>{p.enabled && <><div className="transport-actions"><button onClick={p.onMute}>{p.muted ? 'Unmute' : 'Mute'}</button><label className="range-control"><span>Master volume</span><input type="range" min="0" max=".65" step=".01" value={p.volume} onChange={e => p.onVolume(+e.target.value)}/></label></div><label className="check"><input type="checkbox" checked={p.pan} onChange={e => p.onPan(e.target.checked)}/> Gentle left/right position</label><div className="voice-list">{names.map(n => <div className="voice" key={n}><label><input type="checkbox" checked={p.voices[n]} onChange={() => p.onVoice(n)}/><span className={`dot ${n}`}/>{n}</label><button aria-pressed={p.solo === n} onClick={() => p.onSolo(n)}>Solo</button><button onClick={() => p.onPreview(n)}>Preview</button></div>)}</div><p className="sound-legend">Higher pitch means more of that quantity. Curvature uses the warmest, clearest tone; jerk is deliberately restrained.</p></>}</section>
}
