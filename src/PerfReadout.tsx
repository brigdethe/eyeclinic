import { useLayoutEffect, useRef } from 'react'
import { perfReport } from './perf'

// One text update per second, no React state and no extra animation loop.
export function PerfReadout() {
  const output = useRef<HTMLOutputElement>(null)
  useLayoutEffect(() => {
    const update = () => {
      const report = perfReport(), stats = report.stages.waves
      const f = (n = 0) => n.toFixed(1)
      const size = report.backing ? report.backing.join('×') : 'native'
      output.current!.textContent = [
        `${report.renderer || 'starting'} · ${report.paused ? 'paused' : 'running'} · ${report.viewport.join('×')} @${f(report.dpr)}`,
        `FPS ${f(stats?.fps)} · interval ${f(stats?.gapMean)}ms · p95 ${f(stats?.gapP95)}ms`,
        `JS p95 ${f(stats?.jsP95)}ms · buffer ${size} · n=${stats?.frames || 0}`,
        `${report.reason || 'default'} · callbacks/JS only; GPU not timed`,
      ].join('\n')
    }
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [])
  return <output className="perf-readout" ref={output} aria-label="Wave performance" />
}
