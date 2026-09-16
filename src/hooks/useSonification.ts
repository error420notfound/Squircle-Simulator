import { useEffect, useRef } from 'react'
import { Sonifier, type VoiceName, type VoiceSettings } from '../audio/sonification'
import type { Sample } from '../math/superellipse'
export function useSonification(sample: Sample, domains: Record<VoiceName, [number, number]>, settings: VoiceSettings, solo: VoiceName | null, volume: number, panEnabled: boolean, enabled: boolean) {
 const ref = useRef(new Sonifier())
 useEffect(() => () => ref.current.close(), [])
 useEffect(() => { const normalize = (v: number | null, d: [number, number]) => v === null ? null : Math.min(1, Math.max(0, (v-d[0])/(d[1]-d[0] || 1)))
  ref.current.update({ speed: normalize(sample.speed.value, domains.speed), acceleration: normalize(sample.accelerationMagnitude.value, domains.acceleration), jerk: normalize(sample.jerkMagnitude.value, domains.jerk), curvature: normalize(sample.curvature.value, domains.curvature) }, settings, solo, volume, panEnabled ? sample.point.x * .25 : 0, enabled)
 }, [sample, domains, settings, solo, volume, panEnabled, enabled])
 return ref.current
}
