import { BARRIER_WIDTH } from './orbitTrack.ts'
import { diagonal, FOCUS_BLURS, waveX, type Line } from './waves.ts'

// Same two samples per quadratic, same source rounding and overscan as SVG.
export const CENTER_COUNT = 337
export const STRIDE = 4 // x, y, signed normal distance, half thickness (CSS px)
export const BLUR_SIGMAS = FOCUS_BLURS
export const MAX_DPR = 2
export const MAX_PIXELS = 2_000_000
export function backingSize(width: number, height: number, dpr: number, maxSize = 16384) {
  const scale = Math.min(MAX_DPR, dpr || 1, Math.sqrt(MAX_PIXELS / (width * height)), maxSize / width, maxSize / height)
  // Floor so neither the pixel nor the implementation dimension budget is exceeded.
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) }
}
export function createRibbon() {
  return { centers: new Float64Array(CENTER_COUNT * 2), vertices: new Float32Array(CENTER_COUNT * 2 * STRIDE), count: 0 }
}
export type Ribbon = ReturnType<typeof createRibbon>

export function sampleCenters(out: Float64Array, line: Line, travel: number, bend: number, width: number, height: number) {
  const [a, b, c, d, e, f] = diagonal(width, height)
  const xAt = waveX(line, travel, bend)
  const round = (v: number) => Number(v.toFixed(2))
  let index = 0
  const put = (x: number, y: number) => {
    out[index++] = a * x + c * y + e
    out[index++] = b * x + d * y + f
  }
  let x = round(xAt(-420)), y = -420, previous = xAt(-415)
  put(x, y)
  for (let cy = -415; cy < 1260; cy += 10) {
    const next = xAt(cy + 10), cx = round(previous), ex = round((previous + next) / 2), ey = cy + 5
    put(0.25 * x + 0.5 * cx + 0.25 * ex, 0.25 * y + 0.5 * cy + 0.25 * ey)
    put(ex, ey)
    x = ex; y = ey; previous = next
  }
}

export function fillRibbon(ribbon: Ribbon, line: Line, travel: number, bend: number, width: number, height: number, pixel: number) {
  const points = ribbon.centers, out = ribbon.vertices
  sampleCenters(points, line, travel, bend, width, height)
  const diagonalLength = Math.hypot(width, height)
  let first = 0, last = CENTER_COUNT - 1
  // Original diagonal guard planes; include a neighbor for caps and normals.
  for (let i = 0; i < CENTER_COUNT; i++) {
    const distance = ((width - points[i * 2]) * width + points[i * 2 + 1] * height) / diagonalLength
    if (distance < -32) first = i
    if (distance > diagonalLength + 32) { last = i; break }
  }
  let cursor = 0
  for (let i = first; i <= last; i++) {
    const x = points[i * 2], y = points[i * 2 + 1]
    const before = Math.max(0, i - 1) * 2, after = Math.min(CENTER_COUNT - 1, i + 1) * 2
    const dx = points[after] - points[before], dy = points[after + 1] - points[before + 1]
    const length = Math.hypot(dx, dy)
    const half = line.thickness * (1.35 - 0.8 * Math.max(0, Math.min(y / height, 1))) / 2
    // 4 sigma has <0.007% Gaussian tail; additional pixel covers AA.
    const support = half + 4 * BLUR_SIGMAS[3] + pixel
    for (let sign = -1; sign <= 1; sign += 2) {
      out[cursor++] = x - dy / length * support * sign
      out[cursor++] = y + dx / length * support * sign
      out[cursor++] = support * sign
      out[cursor++] = half
    }
  }
  ribbon.count = cursor / STRIDE
  return ribbon.count
}

// A separate four-vertex strip for the existing slanted shared-width barrier.
export function fillBarrier(out: Float32Array, start: number[], end: number[], pixel: number) {
  const dx = end[0] - start[0], dy = end[1] - start[1], length = Math.hypot(dx, dy)
  if (!length) return 0
  const support = BARRIER_WIDTH / 2 + pixel
  let i = 0
  for (const p of [start, end]) for (const sign of [-1, 1]) {
    out[i++] = p[0] - dy / length * support * sign
    out[i++] = p[1] + dx / length * support * sign
    out[i++] = support * sign
    out[i++] = BARRIER_WIDTH / 2
  }
  return 4
}
