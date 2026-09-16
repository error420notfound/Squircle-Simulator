import { useEffect, useRef } from 'react'
export function useAnimationClock(playing: boolean, rate: number, onTick: (delta: number) => void) {
  const cb = useRef(onTick); cb.current = onTick
  useEffect(() => { if (!playing || document.hidden) return; let raf = 0, prev = performance.now(); const loop = (now: number) => { cb.current((now - prev) / 1000 * rate); prev = now; raf = requestAnimationFrame(loop) }; raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf) }, [playing, rate])
}
