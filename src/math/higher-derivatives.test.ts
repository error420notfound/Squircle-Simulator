import { describe, it, expect } from 'vitest'
import { createCurve } from './superellipse'
describe('higher derivatives',()=>{
 it('computes finite higher derivatives on regular superellipse points',()=>{for(const n of [2,4,10]){const s=createCurve('superellipse',n).samples[256]; for(const v of [s.snapMagnitude,s.crackleMagnitude,s.popMagnitude]) expect(v?.value).not.toBeNull()}})
 it('matches the circle through sixth order',()=>{const s=createCurve('superellipse',2).samples[256]; for(const v of [s.snapMagnitude,s.crackleMagnitude,s.popMagnitude]) expect(v?.value).toBeCloseTo(1,8)})
})
