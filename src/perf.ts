// Opt-in only: ?perf=1. Callback delivery is NOT a paint/GPU measurement.
const query = new URLSearchParams(typeof window === 'undefined' ? '' : window.location?.search || '')
export const perfEnabled = query.get('perf') === '1'
export const isolation = perfEnabled ? query.get('isolate') : null
const samples: Record<string, { gaps: number[]; js: number[] }> = {}
type RendererInfo = {
  renderer: 'webgl' | 'svg'; reason: string; backing: number[] | null
  vertices: number | null; effectiveDpr: number; paused: boolean
}
const rendererInfo: Partial<RendererInfo> = {}
export function setRendererInfo(info: Partial<RendererInfo>) {
  if (perfEnabled) Object.assign(rendererInfo, info)
}
export function measureFrame(stage: string, delta: number, draw: () => boolean | void) {
  if (!perfEnabled) return draw()
  const start = performance.now()
  const result = draw()
  const sample = samples[stage] ??= { gaps: [], js: [] }
  sample.gaps.push(delta); sample.js.push(performance.now() - start)
  if (sample.gaps.length > 1200) { sample.gaps.shift(); sample.js.shift() }
  return result
}
export function frameStats(gaps: number[], js: number[]) {
  const percentile = (values: number[], p: number) => [...values].sort((a,b)=>a-b)[Math.floor((values.length-1)*p)] ?? 0
  const intervals = gaps.filter(gap => gap > 0)
  const mean = intervals.length ? intervals.reduce((sum, value) => sum + value, 0) / intervals.length : 0
  return {
    frames: gaps.length, fps: mean ? 1000 / mean : 0,
    gapMean: mean, gapP50: percentile(intervals,.5), gapP95: percentile(intervals,.95),
    jsP50: percentile(js,.5), jsP95: percentile(js,.95), jsMax: js.length ? Math.max(...js) : 0,
  }
}
export function perfReport() {
  return {
    warning: 'Callback cadence and JS submission only; not presented FPS or GPU timings.',
    module: import.meta.url, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
    visibility: document.visibilityState, isolation, ...rendererInfo,
    stages: Object.fromEntries(Object.entries(samples).map(([stage,s])=>[stage,frameStats(s.gaps,s.js)])),
    maskDevicePixels: [...document.querySelectorAll('mask')].reduce((sum,m)=>sum+Number(m.getAttribute('width'))*Number(m.getAttribute('height'))*devicePixelRatio**2,0),
    vertices: rendererInfo.vertices ?? [...document.querySelectorAll('defs > path')].reduce((sum,p)=>sum+(p.getAttribute('d')?.match(/L/g)?.length ?? 0)+1,0),
  }
}
if (perfEnabled) {
  Object.assign(window, { eyePerf: { report: perfReport, reset: () => { for (const key of Object.keys(samples)) delete samples[key] } } })
}
