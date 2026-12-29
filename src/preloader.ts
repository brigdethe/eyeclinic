// Original outer curves/tips; inner curves are 45% of the former width.
// Smooth rounded heads retain tangent alignment without strokes or filters.
export const cyanCometPath = 'M56 110 C85 33 133 14 189 17 C265 20 332 76 338 157 C338.9 169.15 317.276 170.3605 315.95 158.35 C308.15 87.7 257.8 35.3 194.4 29.6 C133.45 20.3 84.1 47.4 56 110 Z'
export const greenCometPath = 'M2 155 C-0.025 144.425 23.312 144.36 24.95 155 C36.65 231 88.75 280.45 158.45 285.05 C219.35 291.3 263.4 249.6 282 201 C276 246 236 294 176 299 C91 307 20 249 2 155 Z'
// Deterministic single-comet choreography; readiness gating can precede it.
export const introTiming = { rest: 1000, approach: 480, sweep: 400, flatten: 480, reveal: 500 } as const
export const morphStart = introTiming.rest
export const sweepStart = morphStart + introTiming.approach
export const flattenStart = sweepStart + introTiming.sweep
export const handoffTime = Object.values(introTiming).slice(0,-1).reduce((a,b)=>a+b,0)
const smooth = (t: number) => t * t * (3 - 2 * t)
export function introFrame(elapsed: number, skip = false) {
 const t=Math.max(0,elapsed)
 if(skip || t>=handoffTime+500) return {phase:'done',opacity:0,waves:1}
 if(t<morphStart) return {phase:'rest',opacity:1,waves:0}
 if(t<sweepStart) return {phase:'combine',opacity:1,waves:0}
 if(t<flattenStart) return {phase:'sweep',opacity:1,waves:0}
 if(t<handoffTime) return {phase:'flatten',opacity:1,waves:0}
 return {phase:'reveal',opacity:0,waves:revealProgress(t-handoffTime)}
}

// Preserve wall-clock speed under dropped frames; visibility suspension is
// handled by the scheduler, rather than silently discarding large deltas.
export function advanceIntroTime(elapsed: number, delta: number) {
  return elapsed + Math.max(0, delta)
}

// Shared reveal clock: active elapsed time only, including handoff overshoot.
export function revealProgress(elapsed: number) {
  return smooth(Math.max(0, Math.min(1, elapsed / 500)))
}

// Explicit SVG fallback only: compositor clip, never an SVG reveal mask.
export function revealClip(progress: number) {
  return progress >= 1 ? 'none' : `polygon(0% 100%, 0% ${100 - 200 * progress}%, ${200 * progress}% 100%)`
}
