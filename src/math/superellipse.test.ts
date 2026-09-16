import { describe, expect, it } from 'vitest'
import { centralDifference, createCurve, robustDomain, superellipsePoint } from './superellipse'
describe('superellipse core',()=>{
 it('n=2 is a unit circle',()=>{for(let i=0;i<16;i++){const p=superellipsePoint(i*Math.PI/8,2);expect(Math.hypot(p.x,p.y)).toBeCloseTo(1,8)}})
 it('n=1 is a diamond',()=>{for(let i=0;i<16;i++){const p=superellipsePoint(i*Math.PI/8,1);expect(Math.abs(p.x)+Math.abs(p.y)).toBeCloseTo(1,8)}})
 it('generated points satisfy the equation',()=>{const c=createCurve('superellipse',4,512);c.samples.forEach(s=>expect(Math.abs(s.point.x)**4+Math.abs(s.point.y)**4).toBeCloseTo(1,7))})
 it('circle speed and curvature are stable',()=>{const c=createCurve('superellipse',2,2048);const speed=c.samples.map(s=>s.speed.value!).filter(Boolean);const curve=c.samples.map(s=>s.curvature.value!).filter(Boolean);expect(Math.max(...speed)-Math.min(...speed)).toBeLessThan(.001);expect(Math.max(...curve)-Math.min(...curve)).toBeLessThan(.01);expect(curve[400]).toBeCloseTo(1,2)})
 it('converges across the documented sample counts',()=>{for(const count of [512,1024,2048,4096]){const c=createCurve('superellipse',2,count);const values=c.samples.map(s=>s.curvature.value).filter((v):v is number=>v!==null);const mean=values.reduce((a,b)=>a+b,0)/values.length;expect(mean).toBeCloseTo(1,2)}})
 it('central differences wrap at boundaries',()=>{const values=[{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}],d=centralDifference(values,1);expect(d[0].y).toBeCloseTo(1);expect(d[3].x).toBeCloseTo(1)})
 it('handles singular modes explicitly',()=>{expect(createCurve('superellipse',1).samples.some(s=>s.curvature.status==='singular')).toBe(true);expect(createCurve('superellipse',1.5).samples.some(s=>s.curvature.status==='singular')).toBe(true);expect(createCurve('superellipse',4).samples.some(s=>s.accelerationMagnitude.status==='singular')).toBe(true)})
 it('arc length is monotonic and wraps',()=>{const c=createCurve('superellipse',4);expect(c.perimeter).toBeGreaterThan(0);expect(c.samples[100].s).toBeGreaterThan(c.samples[99].s);expect(c.samples.at(-1)!.s).toBeLessThan(1)})
 it('rounded rectangle has finite edges and undefined joins',()=>{const c=createCurve('rounded',4);expect(c.samples.some(s=>s.curvature.value===0)).toBe(true);expect(c.samples.some(s=>s.curvature.status==='singular')).toBe(true)})
 it('rounded rectangle traces its perimeter without diagonal jumps',()=>{const c=createCurve('rounded',4,2048), steps=c.samples.map((p,i)=>Math.hypot(p.point.x-c.samples[(i+1)%c.samples.length].point.x,p.point.y-c.samples[(i+1)%c.samples.length].point.y));expect(Math.max(...steps)).toBeLessThan(.01)})
 it('robust domains ignore invalid values',()=>expect(robustDomain([{value:null,status:'singular'},{value:2,status:'finite'}])).toEqual([1.5,2.5]))
})
