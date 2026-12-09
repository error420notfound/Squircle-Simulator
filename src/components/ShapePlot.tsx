import type { Curve, Sample } from '../math/superellipse'
type Props = { curve: Curve; sample: Sample; onLap: (v: number) => void; axis: 'parameter' | 'distance'; showNormal: boolean; showOsculating: boolean; comb: boolean; combScale: number }
const coord = (v: number) => 160 + v * 116
export function ShapePlot({ curve, sample, onLap, axis, showNormal, showOsculating, comb, combScale }: Props) {
 const path = curve.samples.map((s, i) => `${i ? 'L' : 'M'} ${coord(s.point.x)} ${coord(-s.point.y)}`).join(' ') + ' Z', p = { x: coord(sample.point.x), y: coord(-sample.point.y) }
 const v = sample.speed.value && sample.speed.value > 1e-6 ? { x: sample.velocity.x / sample.speed.value, y: -sample.velocity.y / sample.speed.value } : null
 const curvature = sample.curvature.value
 const radius = curvature && curvature > .02 ? 1 / curvature * 116 : 0
 const normal = v ? { x: -v.y, y: v.x } : null
 const scrub = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); onLap(Math.max(0, Math.min(1, (e.clientX-r.left)/r.width))) }
 const beginScrub = (e: React.PointerEvent<SVGSVGElement>) => { e.currentTarget.setPointerCapture(e.pointerId); scrub(e) }
 return <section className="shape-panel" aria-labelledby="shape-heading"><div className="panel-heading"><div><p className="eyebrow">Live model</p><h2 id="shape-heading">{curve.model === 'superellipse' ? 'Superellipse' : curve.model === 'rounded' ? 'Rounded rectangle' : 'Editable squircle'}</h2></div><span className="lap-chip">lap {(axis === 'parameter' ? sample.u : sample.s).toFixed(3)}</span></div>
  <svg className="shape-svg" viewBox="0 0 320 320" role="img" aria-labelledby="shape-title shape-desc" onPointerDown={beginScrub} onPointerMove={e => (e.buttons || e.pointerType === 'touch') && scrub(e)}>
   <title id="shape-title">Interactive {curve.model} plot</title><desc id="shape-desc">A point on the outline moves with the shared graph cursor. Coordinates are x {sample.point.x.toFixed(3)}, y {sample.point.y.toFixed(3)}.</desc>
   <defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7z" fill="currentColor"/></marker></defs>
   {[-1,-.5,0,.5,1].map(x => <g key={x}><line x1={coord(x)} y1="35" x2={coord(x)} y2="285" className="grid"/><line x1="35" y1={coord(x)} x2="285" y2={coord(x)} className="grid"/></g>)}
   <line x1="35" y1="160" x2="285" y2="160" className="axis"/><line x1="160" y1="35" x2="160" y2="285" className="axis"/><path d={path} className="shape-line"/>
   {comb && curve.samples.filter((_,i)=>i%32===0).map((s,i)=>{const k=s.curvature.value, speed=s.speed.value; if(k===null || !speed || s.singular) return null; const len=Math.min(45,k*combScale); return <line key={i} x1={coord(s.point.x)} y1={coord(-s.point.y)} x2={coord(s.point.x)-s.velocity.y/speed*len} y2={coord(-s.point.y)-s.velocity.x/speed*len} stroke="#d9543d" strokeWidth="0.8"/>})}
   {showOsculating && curvature && curvature > .03 && radius < 220 && normal && <circle cx={p.x + normal.x * radius} cy={p.y + normal.y * radius} r={radius} className="osculating"/>}
   {v && <line x1={p.x} y1={p.y} x2={p.x + v.x * 34} y2={p.y + v.y * 34} className="tangent" markerEnd="url(#arrow)"/>}
   {showNormal && normal && <line x1={p.x} y1={p.y} x2={p.x + normal.x * 22} y2={p.y + normal.y * 22} className="normal"/>}<circle cx={p.x} cy={p.y} r="6.5" className="moving-point"/>
  </svg><div className="coordinate-readout"><span>x <b>{sample.point.x.toFixed(3)}</b></span><span>y <b>{sample.point.y.toFixed(3)}</b></span><span>κ <b>{sample.curvature.value?.toFixed(3) ?? 'undefined'}</b></span></div></section>
}
