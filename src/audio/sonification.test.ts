import { describe, expect, it } from 'vitest'
import { logFrequency, safeAudioValue } from './sonification'
describe('safe audio mappings',()=>{it('clamps invalid and unsafe values',()=>{expect(safeAudioValue(NaN,0,1)).toBe(0);expect(safeAudioValue(99,0,1)).toBe(1);expect(logFrequency(Infinity,100,800)).toBe(100);expect(logFrequency(.5,100,800)).toBeGreaterThan(100)})})
