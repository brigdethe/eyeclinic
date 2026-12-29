import { orbitTrack } from './orbitTrack.ts'
export type Line = {
  amplitude: number
  wavelength: number
  speed: number
  direction: 1 | -1
  phase: number
  thickness: number
  opacity: number
  undulation: number
}

export const defaults: Line[] = [
  [115, 510, 19, 1, 15, 1.25, 98, 24],
  [95, 560, 16, 1, 56, 1, 94, 32],
  [126, 620, 12, -1, 104, 1, 90, 18],
  [85, 490, 14, -1, 172, 1.1, 96, 28],
  [105, 580, 21, 1, 220, 1, 92, 21],
  [72, 680, 13, -1, 268, 1, 90, 35],
].map(
  ([
    amplitude,
    wavelength,
    speed,
    direction,
    phase,
    thickness,
    opacity,
    undulation,
  ]) => ({
    amplitude,
    wavelength,
    speed,
    direction: direction as 1 | -1,
    phase,
    thickness,
    opacity,
    undulation,
  }),
)

export function edit(lines: Line[], index: number, change: Partial<Line>) {
  return lines.map((line, i) => (i === index ? { ...line, ...change } : line))
}

// Integrate rates so changing speed or reversing never relocates the curve.
export function advance(
  state: { travel: number; bend: number },
  line: Line,
  seconds: number,
) {
  state.travel +=
    (seconds * line.direction * line.speed * 2 * Math.PI) / line.wavelength
  state.bend += (seconds * line.undulation * Math.PI) / 180
}

export function waveX(line: Line, travel: number, bend: number) {
  const phase = (line.phase * Math.PI) / 180
  return (y: number) => {
    const angle = (y * 2 * Math.PI) / line.wavelength + phase - travel
    const warp = Math.sin(y / 112 + bend + phase)
    const envelope = 0.84 + 0.16 * Math.cos(y / 163 - bend * 1.3 + phase)
    return 195 + line.amplitude * envelope * Math.sin(angle + 0.48 * warp)
  }
}

export function path(
  line: Line,
  travel: number,
  bend: number,
  start = 0,
  end = 840,
) {
  const x = waveX(line, travel, bend)
  // Midpoint quadratic splines share tangents at every join.
  let previous = x(start + 5)
  let d = 'M' + x(start).toFixed(2) + ' ' + start
  for (let y = start + 5; y < end; y += 10) {
    const next = x(y + 10)
    d +=
      ' Q' +
      previous.toFixed(2) +
      ' ' +
      y +
      ' ' +
      ((previous + next) / 2).toFixed(2) +
      ' ' +
      (y + 5)
    previous = next
  }
  return d
}

// Original longitudinal coordinates span the viewport diagonal. Offsets remain
// perpendicular to it, with the portrait width as the amplitude reference.
export function diagonal(width: number, height: number) {
  const length = Math.hypot(width, height)
  // Keep phones compact, then smoothly restore the full spread by 900px.
  const t = Math.max(0, Math.min((width - 600) / 300, 1))
  const spread = 0.65 + 0.35 * t * t * (3 - 2 * t)
  const scale = Math.min(width / 390, 1) * spread
  const a = (height / length) * scale
  const b = (width / length) * scale
  return [a, b, -width / 840, height / 840, width - 195 * a, -195 * b]
}

// Horizontal intersection of the diagonal envelope at the viewport midpoint.
export function opticalBounds(width: number, height: number, lines: Line[]) {
  const [a, b, c, d] = diagonal(width, height)
  const amplitude = Math.max(
    0,
    ...lines.map((line) => Math.abs(line.amplitude)),
  )
  const radius = Math.abs(a - (c * b) / d) * amplitude
  return {
    midpoint: height / 2,
    left: width / 2 - radius,
    right: width / 2 + radius,
  }
}

export function taperedPath(
  line: Line,
  travel: number,
  bend: number,
  width: number,
  height: number,
  visibleOnly = false,
) {
  const [a, b, c, d, e, f] = diagonal(width, height)
  // Keep the original two-decimal spline coordinates, without constructing
  // and reparsing an intermediate SVG string for every line on every update.
  const xAt = waveX(line, travel, bend)
  const source = [Number(xAt(-420).toFixed(2)), -420]
  let previous = xAt(-415)
  for (let y = -415; y < 1260; y += 10) {
    const next = xAt(y + 10)
    source.push(Number(previous.toFixed(2)), y,
      Number(((previous + next) / 2).toFixed(2)), y + 5)
    previous = next
  }
  const points: number[][] = []
  const project = (x: number, y: number) => [
    a * x + c * y + e,
    b * x + d * y + f,
  ]
  let [x, y] = source
  points.push(project(x, y))
  for (let i = 2; i < source.length; i += 4) {
    const [cx, cy, ex, ey] = source.slice(i, i + 4)
    for (const t of [0.5, 1])
      points.push(
        project(
          (1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * ex,
          (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ey,
        ),
      )
    x = ex
    y = ey
  }
  const sides = [[], []] as string[][]
  const diagonalLength = Math.hypot(width, height)
  const distance = (p: number[]) => ((width - p[0]) * width + p[1] * height) / diagonalLength
  // Retain one original neighbor beyond each guard plane. End caps stay
  // outside the viewport plus 32px blur guard; visible edges are unmodified.
  const first = visibleOnly ? Math.max(0, points.findIndex(p => distance(p) >= -32) - 1) : 0
  const beyond = visibleOnly ? points.findIndex(p => distance(p) > diagonalLength + 32) : -1
  const last = beyond < 0 ? points.length - 1 : beyond
  points.forEach(([x, y], i) => {
    if (i < first || i > last) return
    const before = points[Math.max(0, i - 1)],
      after = points[Math.min(points.length - 1, i + 1)]
    const dx = after[0] - before[0],
      dy = after[1] - before[1],
      length = Math.hypot(dx, dy)
    const half =
      (line.thickness * (1.35 - 0.8 * Math.max(0, Math.min(y / height, 1)))) / 2
    const leftX = (x - (dy / length) * half).toFixed(2)
    const leftY = (y + (dx / length) * half).toFixed(2)
    const rightX = (x + (dy / length) * half).toFixed(2)
    const rightY = (y - (dx / length) * half).toFixed(2)
    sides[0].push(leftX + ' ' + leftY)
    sides[1].push(rightX + ' ' + rightY)
  })
  return 'M' + sides[0].join(' L') + ' L' + sides[1].reverse().join(' L') + ' Z'
}

export const FOCUS_NODES = [0, 0.12, 0.42, 1] as const
export const FOCUS_BLURS = [0, 1.2, 2.6, 4.2] as const
export const FOCUS_BANDS = [[-2, FOCUS_NODES[1]], [0, FOCUS_NODES[2]], [FOCUS_NODES[1], 1], [FOCUS_NODES[2], 2]] as const
// Sample each smooth interval evenly, including the contrast endpoint. Static
// SVG stops approximate the same analytic shader curve to <0.003 opacity.
export const FOCUS_STOPS = [...new Set(FOCUS_NODES.flatMap((node, i) =>
  i < 3 ? Array.from({ length: 16 }, (_, j) => node + (FOCUS_NODES[i + 1] - node) * j / 16) : [node],
).concat(0.6))].sort((a, b) => a - b)

export function focusContrast(t: number) {
  const u = Math.max(0, Math.min(1, t / 0.6))
  return 1 - 0.16 * u * u * (3 - 2 * u)
}

// The first/last focus weights extend to the viewport edges; middle weights
// have finite support. Preserve their gradients while bounding alpha surfaces.
export function focusMaskRegion(width: number, height: number, axis: number[], length: number, layer: number) {
  return focusRegion(width, height, axis, FOCUS_BANDS[layer][0] * length, FOCUS_BANDS[layer][1] * length)
}

// Positive distance points toward bottom-left. The barrier is its zero plane.
export function focusPlane(width: number, height: number, lines: Line[]) {
  const length = Math.hypot(width, height)
  const axis = [-width / length, height / length]
  const normal = [height / length, width / length]
  const scale = Math.hypot(...diagonal(width, height).slice(0, 2))
  const radius =
    Math.max(0, ...lines.map((line) => Math.abs(line.amplitude))) * scale
  const center = orbitTrack(width,height).T
  const point = (distance: number, offset = 0) =>
    center.map((v, i) => v + axis[i] * distance + normal[i] * offset)
  return {
    axis,
    normal,
    length: length / 2,
    start: point(0, -radius),
    end: point(0, radius),
    origin: center,
    bottom: point(length / 2),
  }
}

// Smooth complementary weights, with no discontinuity at layer boundaries.
export function focusWeights(t: number) {
  const nodes = FOCUS_NODES
  if (t <= 0) return [1, 0, 0, 0]
  if (t >= 1) return [0, 0, 0, 1]
  const i = nodes.findIndex((n, j) => j < 3 && t >= n && t <= nodes[j + 1])
  const u = (t - nodes[i]) / (nodes[i + 1] - nodes[i])
  const blend = u * u * (3 - 2 * u)
  return nodes.map((_, j) => (j === i ? 1 - blend : j === i + 1 ? blend : 0))
}

// Bound each blur surface to the viewport intersection of its focus band.
export function focusRegion(
  width: number,
  height: number,
  axis: number[],
  low: number,
  high: number,
  guard = 10,
) {
  let polygon = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ]
  const origin=orbitTrack(width,height).T
  const distance = (p: number[]) =>
    (p[0] - origin[0]) * axis[0] + (p[1] - origin[1]) * axis[1]
  for (const [limit, sign] of [
    [low, 1],
    [high, -1],
  ]) {
    const output: number[][] = []
    polygon.forEach((p, i) => {
      const q = polygon[(i + 1) % polygon.length],
        a = (distance(p) - limit) * sign,
        b = (distance(q) - limit) * sign
      if (a >= 0) output.push(p)
      if (a >= 0 !== b >= 0) {
        const t = a / (a - b)
        output.push(p.map((v, j) => v + t * (q[j] - v)))
      }
    })
    polygon = output
  }
  const xs = polygon.map((p) => p[0]),
    ys = polygon.map((p) => p[1])
  return {
    x: Math.min(...xs) - guard,
    y: Math.min(...ys) - guard,
    width: Math.max(...xs) - Math.min(...xs) + 2 * guard,
    height: Math.max(...ys) - Math.min(...ys) + 2 * guard,
  }
}
