export function requestedRenderer(search: string): 'webgl' | 'svg' {
  return new URLSearchParams(search).get('renderer') === 'svg' ? 'svg' : 'webgl'
}
export type MotionState = { travel: number; bend: number }
