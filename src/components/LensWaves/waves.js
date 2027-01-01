// The six waves, from github.com/brigdethe/eyeclinic. They are drawn as if on a tall screen,
// 390 wide and 840 long, then laid along the diagonal of whatever box they are in.
export const WAVES = [
  { amplitude: 115, wavelength: 510, speed: 19, phase: 15, thickness: 1.25, opacity: 0.98, undulation: 24 },
  { amplitude: 95, wavelength: 560, speed: 16, phase: 56, thickness: 1, opacity: 0.94, undulation: 32 },
  { amplitude: 126, wavelength: 620, speed: 12, phase: 104, thickness: 1, opacity: 0.9, undulation: 18 },
  { amplitude: 85, wavelength: 490, speed: 14, phase: 172, thickness: 1.1, opacity: 0.96, undulation: 28 },
  { amplitude: 105, wavelength: 580, speed: 21, phase: 220, thickness: 1, opacity: 0.92, undulation: 21 },
  { amplitude: 72, wavelength: 680, speed: 13, phase: 268, thickness: 1, opacity: 0.9, undulation: 35 },
]

const RADIANS = Math.PI / 180
const LENGTH = 840
const STEP = 5
const FROM = -LENGTH / 2 // Half a length beyond each corner, so the ends are never seen.
export const POINTS = (LENGTH * 2) / STEP + 1
export const STRIDE = 6 // x, y, distance from the middle of the line, half its thickness, blur, strength.
export const MAX_BLUR = 4.2 // CSS px, the last of the shader's blurs.

// How far across the box's diagonal each wave swings: less on narrow boxes.
function spread(width) {
  const t = Math.min(Math.max((width - 600) / 300, 0), 1)
  return Math.min(width / 390, 1) * (0.65 + 0.35 * t * t * (3 - 2 * t))
}

// Sample the whole shape further down its length as time passes, so every bend
// travels toward the top right, including the slower changes in height.
function swing(wave, y) {
  const phase = wave.phase * RADIANS
  const height = 0.84 + 0.16 * Math.cos(y / 163 + phase)
  const warp = Math.sin(y / 112 + phase) * wave.undulation / 24
  return wave.amplitude * height * Math.sin((y * 2 * Math.PI) / wave.wavelength + phase + 0.48 * warp)
}

// The same shape held in place: every bend stays where it is and only deepens and eases.
function sway(wave, y, seconds) {
  const phase = wave.phase * RADIANS
  const beat = seconds * wave.undulation * 1.7 * RADIANS + phase
  const height = 0.84 + 0.16 * Math.cos(y / 163 + phase)
  const bend = Math.sin((y * 2 * Math.PI) / wave.wavelength + phase) * (0.8 + 0.2 * Math.cos(beat))
  return wave.amplitude * height * (bend + 0.35 * Math.sin(y / 112 + phase) * Math.sin(beat))
}

// The way the waves go unless they are given another: the box's diagonal, from its top right,
// 0, to its bottom left, 1. Each place comes with its direction, how wide the waves swing
// there, how thick their lines are, and, if they are soft all along, their blur and strength.
// Lines are thicker at the top of the box than at the bottom.
const straight = (width, height) => (u) => ({
  x: width - u * width,
  y: u * height,
  dx: -width,
  dy: height,
  swing: 1,
  thickness: 1.35 - 0.8 * Math.min(Math.max(u, 0), 1),
  blur: 0,
  strength: 1,
})

// The same way, but soft from one corner to the other. The lines are thicker, or the blur would
// leave nothing of them.
export const soft = (width, height) => {
  const along = straight(width, height)
  return (u) => {
    const at = along(u)
    at.thickness = 2.6
    at.blur = 3
    at.strength = 0.85
    return at
  }
}

// Fills `out` with one wave as a strip of triangles, wide enough to hold its blur. `inPlace`
// makes it sway where it is instead of travelling. A path's `bends`, up to 1, makes the bends
// longer to suit a short way.
export function fillWave(out, wave, seconds, width, height, pixel, { path = straight, inPlace = false } = {}) {
  const scale = spread(width)
  const along = path(width, height)
  const place = (i) => {
    const y = FROM + i * STEP
    const at = along(y / LENGTH)
    const length = Math.hypot(at.dx, at.dy)
    const offset = (inPlace ? sway(wave, y * (along.bends ?? 1), seconds) : swing(wave, y + seconds * wave.speed)) * scale * at.swing
    at.x += offset * at.dy / length
    at.y -= offset * at.dx / length
    return at
  }
  let before = place(0)
  let here = before
  let cursor = 0
  for (let i = 0; i < POINTS; i++) {
    const after = i < POINTS - 1 ? place(i + 1) : here
    const [dx, dy] = [after.x - before.x, after.y - before.y]
    const length = Math.hypot(dx, dy) || 1 // Points past the end of a path are all in one place.
    const half = (wave.thickness * here.thickness) / 2
    const reach = half + 4 * MAX_BLUR + pixel
    for (const side of [-1, 1]) {
      out[cursor++] = here.x - (dy / length) * reach * side
      out[cursor++] = here.y + (dx / length) * reach * side
      out[cursor++] = reach * side
      out[cursor++] = half
      out[cursor++] = here.blur
      out[cursor++] = here.strength
    }
    before = here
    here = after
  }
}

// Where the waves come into focus, just above the middle of the box. Nothing is drawn there:
// the user asked for the slanted line that marked it to be hidden.
export function lens(width, height) {
  const diagonal = Math.hypot(width, height)
  const lift = width < 768 ? 46 : 56
  return [width / 2 + (width / diagonal) * lift, height / 2 - (height / diagonal) * lift]
}
