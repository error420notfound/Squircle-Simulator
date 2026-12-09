export type Status = 'finite' | 'singular' | 'undefined'
export type Measured = { value: number | null; status: Status }
export type Point = { x: number; y: number }
export type Sample = { t: number; u: number; s: number; point: Point; velocity: Point; acceleration: Point; jerk: Point; speed: Measured; accelerationMagnitude: Measured; jerkMagnitude: Measured; curvature: Measured; snapMagnitude?: Measured; crackleMagnitude?: Measured; popMagnitude?: Measured; singular: boolean }
export type Curve = { model: 'superellipse' | 'rounded' | 'editable'; exponent: number; samples: Sample[]; perimeter: number }

const finite = (value: number): Measured => Number.isFinite(value) ? { value, status: 'finite' } : { value: null, status: 'undefined' }
const invalid = (status: Status = 'singular'): Measured => ({ value: null, status })
const mag = (p: Point) => Math.hypot(p.x, p.y)
const signedPow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p
const wrap = (i: number, n: number) => (i % n + n) % n

export function superellipsePoint(t: number, exponent: number): Point {
  return { x: signedPow(Math.cos(t), 2 / exponent), y: signedPow(Math.sin(t), 2 / exponent) }
}

export function centralDifference(values: Point[], h: number): Point[] {
  return values.map((_, i) => { const a = values[wrap(i - 1, values.length)], b = values[wrap(i + 1, values.length)]; return { x: (b.x - a.x) / (2 * h), y: (b.y - a.y) / (2 * h) } })
}

// Taylor coefficients of signed |sin(t)|^p and |cos(t)|^p away from axes.
function powerDerivatives(t:number, p:number, cosine:boolean):number[] {
  const z=Array.from({length:7},(_,k)=>Math.sin(t+(cosine?Math.PI/2:0)+k*Math.PI/2)/[1,1,2,6,24,120,720][k]);
  const sign=Math.sign(z[0]); const a=z.map(v=>v*sign), b=[a[0]**p];
  for(let n=1;n<=6;n++){let sum=0;for(let k=1;k<=n;k++)sum+=((p+1)*k-n)*a[k]*b[n-k];b[n]=sum/(n*a[0])}
  return b.map((v,i)=>sign*v*[1,1,2,6,24,120,720][i])
}

function buildSuperellipse(exponent: number, count: number): Curve {
  const h = 2 * Math.PI / count
  const points = Array.from({ length: count }, (_, i) => superellipsePoint(i * h, exponent))
  const velocities = centralDifference(points, h)
  const accelerations = centralDifference(velocities, h)
  const jerks = centralDifference(accelerations, h)
  const lengths = points.map((p, i) => mag({ x: points[wrap(i + 1, count)].x - p.x, y: points[wrap(i + 1, count)].y - p.y }))
  const perimeter = lengths.reduce((a, b) => a + b, 0)
  let walked = 0
  const samples = points.map((point, i) => {
    const t = i * h, axis = Math.abs(Math.sin(t)) < h * 0.6 || Math.abs(Math.cos(t)) < h * 0.6
    const dx = axis ? null : powerDerivatives(t, 2/exponent, true), dy = axis ? null : powerDerivatives(t, 2/exponent, false)
    const derivative = (order:number):Point => dx && dy ? {x:dx[order],y:dy[order]} : ({x:0,y:0})
    const v = dx ? derivative(1) : velocities[i], a = dx ? derivative(2) : accelerations[i], j = dx ? derivative(3) : jerks[i], vMag = mag(v)
    // The supplied parameterization is non-regular at axis crossings away from n=2.
    const motionSingular = axis && exponent !== 2
    const diamondCorner = exponent === 1 && axis
    const pointed = exponent > 1 && exponent < 2 && axis
    const flatLimit = exponent > 2 && axis
    const cross = Math.abs(v.x * a.y - v.y * a.x)
    const curvature = diamondCorner || pointed ? invalid('singular') : flatLimit ? finite(0) : vMag < 1e-8 ? invalid('undefined') : finite(cross / vMag ** 3)
    const sample: Sample = { t, u: i / count, s: walked / perimeter, point, velocity: v, acceleration: a, jerk: j, speed: finite(vMag), accelerationMagnitude: motionSingular ? invalid('singular') : finite(mag(a)), jerkMagnitude: motionSingular ? invalid('singular') : finite(mag(j)), curvature, snapMagnitude: dx ? finite(mag(derivative(4))) : invalid(), crackleMagnitude: dx ? finite(mag(derivative(5))) : invalid(), popMagnitude: dx ? finite(mag(derivative(6))) : invalid(), singular: motionSingular }
    walked += lengths[i]
    return sample
  })
  return { model: 'superellipse', exponent, samples, perimeter }
}

function roundedPoint(t: number, radius = 0.33): Point {
  // A square with radius r, traced clockwise by a simple analytic mapping.
  const q = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  const segment = q / (Math.PI / 2), side = Math.floor(segment), local = segment - side
  const edge = 1 - radius
  if (local < 0.5) {
    const p = local * 2
    // Each straight section begins where the preceding corner ends.  These
    // endpoints must follow the outline clockwise; using consecutive corner
    // points here joins unrelated sides with diagonals.
    const starts = [{ x: edge, y: 1 }, { x: -1, y: edge }, { x: -edge, y: -1 }, { x: 1, y: -edge }]
    const ends = [{ x: -edge, y: 1 }, { x: -1, y: -edge }, { x: edge, y: -1 }, { x: 1, y: edge }]
    const start = starts[side], end = ends[side]
    return { x: start.x + (end.x - start.x) * p, y: start.y + (end.y - start.y) * p }
  }
  const angle = [Math.PI / 2, Math.PI, Math.PI * 1.5, 0][side] + (local - .5) * Math.PI
  const centers = [{ x: -edge, y: edge }, { x: -edge, y: -edge }, { x: edge, y: -edge }, { x: edge, y: edge }]
  return { x: centers[side].x + radius * Math.cos(angle), y: centers[side].y + radius * Math.sin(angle) }
}
function buildRounded(count: number): Curve {
  const h = 2 * Math.PI / count, points = Array.from({ length: count }, (_, i) => roundedPoint(i * h))
  const v = centralDifference(points, h), a = centralDifference(v, h), j = centralDifference(a, h)
  const lengths = points.map((p, i) => mag({ x: points[wrap(i + 1, count)].x - p.x, y: points[wrap(i + 1, count)].y - p.y })), perimeter = lengths.reduce((x, y) => x + y, 0)
  let walked = 0
  const samples = points.map((point, i) => {
    const local = (i / count * 4) % 1, join = Math.abs(local - .5) < 2 / count || local < 2 / count
    const onArc = local > .5, velocity = v[i], acceleration = a[i]
    const sample: Sample = { t: i * h, u: i / count, s: walked / perimeter, point, velocity, acceleration, jerk: j[i], speed: finite(mag(velocity)), accelerationMagnitude: join ? invalid() : finite(mag(acceleration)), jerkMagnitude: join ? invalid() : finite(mag(j[i])), curvature: join ? invalid() : finite(onArc ? 1 / .33 : 0), singular: join }
    walked += lengths[i]; return sample
  })
  return { model: 'rounded', exponent: 0, samples, perimeter }
}
export function createCurve(model: Curve['model'], exponent: number, count = 2048, coefficients: number[] = [0,0,0,0,0,0]): Curve {
  const base = model === 'rounded' ? buildRounded(count) : buildSuperellipse(exponent, count)
  // Fourier modes permit exact derivatives at all orders, avoiding unstable sixth differences.
  if (exponent === 2 && model !== 'rounded') {
    const terms: [number, number][] = [[1,1]]
    if (model === 'editable') coefficients.forEach((a,k) => { terms.push([4*(k+1)+1,a/2], [1-4*(k+1),a/2]) })
    const derivative = (t:number, order:number):Point => terms.reduce((p,[freq,amp]) => ({x:p.x+amp*freq**order*Math.cos(freq*t+order*Math.PI/2),y:p.y+amp*freq**order*Math.sin(freq*t+order*Math.PI/2)}),{x:0,y:0})
    const points=base.samples.map(s=>derivative(s.t,0)), lengths=points.map((p,i)=>mag({x:points[(i+1)%count].x-p.x,y:points[(i+1)%count].y-p.y})), perimeter=lengths.reduce((a,b)=>a+b,0)
    let walked=0
    const samples=base.samples.map((s,i)=>{const [v,a,j,snap,crackle,pop]=[1,2,3,4,5,6].map(n=>derivative(s.t,n)); const speed=mag(v); const result:Sample={...s,point:points[i],s:walked/perimeter,velocity:v,acceleration:a,jerk:j,speed:finite(speed),accelerationMagnitude:finite(mag(a)),jerkMagnitude:finite(mag(j)),snapMagnitude:finite(mag(snap)),crackleMagnitude:finite(mag(crackle)),popMagnitude:finite(mag(pop)),curvature:speed<1e-8?invalid('undefined'):finite(Math.abs(v.x*a.y-v.y*a.x)/speed**3),singular:speed<1e-8}; walked+=lengths[i]; return result})
    return {...base,model,samples,perimeter}
  }
  return {...base, model}
}
export function robustDomain(values: Measured[]): [number, number] {
  const a = values.flatMap(v => v.value === null ? [] : [v.value]).sort((x, y) => x - y)
  if (!a.length) return [0, 1]; const lo = a[Math.floor(a.length * .05)], hi = a[Math.ceil(a.length * .95) - 1]
  return hi - lo < 1e-7 ? [Math.max(0, lo - .5), hi + .5] : [Math.min(0, lo), hi + (hi - lo) * .1]
}
export function sampleAt(curve: Curve, lap: number, axis: 'parameter' | 'distance') { const key = axis === 'parameter' ? 'u' : 's'; return curve.samples.reduce((best, s) => Math.abs(s[key] - lap) < Math.abs(best[key] - lap) ? s : best, curve.samples[0]) }
