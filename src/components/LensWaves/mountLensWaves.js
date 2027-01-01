import { fragmentShader, vertexShader } from './shaders.js'
import { fillWave, lens, POINTS, STRIDE, WAVES } from './waves.js'

const smooth = (t) => t * t * (3 - 2 * t)

// Draws the waves on `canvas` in its CSS `color`, only while it is on screen. Returns a
// function that stops it. Without WebGL the canvas simply stays empty. Options:
// `shape` is passed to fillWave in waves.js. The waves take `reveal` seconds to be drawn in,
// at the pace of `ease`, starting `delay` seconds after `isAwake` first returns true.
export default function mountLensWaves(canvas, { shape, reveal = 1.6, ease = smooth, delay = 0, isAwake = () => true, maxPixels = 2_000_000 } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false })
  if (!gl) return () => {}

  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const strip = new Float32Array(POINTS * 2 * STRIDE)
  let program
  let buffer
  let uniforms
  let size // { width, height, pixel }
  let visible = false
  let frame = 0
  let last = 0
  let seconds = 0
  let shown = -delay

  const setUp = () => {
    program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader) // Goes with the program.
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn('Waves not drawn:', gl.getProgramInfoLog(program))
      return false
    }
    gl.useProgram(program)
    buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, strip.byteLength, gl.DYNAMIC_DRAW)
    const place = gl.getAttribLocation(program, 'a_strip')
    gl.enableVertexAttribArray(place)
    gl.vertexAttribPointer(place, 4, gl.FLOAT, false, STRIDE * 4, 0)
    const look = gl.getAttribLocation(program, 'a_look')
    gl.enableVertexAttribArray(look)
    gl.vertexAttribPointer(look, 2, gl.FLOAT, false, STRIDE * 4, 16)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    uniforms = Object.fromEntries(['canvas', 'offset', 'size', 'lens', 'colour', 'pixel', 'opacity', 'reveal']
      .map((name) => [name, gl.getUniformLocation(program, `u_${name}`)]))
    gl.uniform3fv(uniforms.colour, getComputedStyle(canvas).color.match(/[\d.]+/g).slice(0, 3).map((v) => v / 255))
    return true
  }

  const draw = () => {
    const { width, height, pixel } = size
    const t = still.matches ? 1 : Math.min(Math.max(shown / reveal, 0), 1)
    gl.uniform1f(uniforms.reveal, ease(t))
    gl.clear(gl.COLOR_BUFFER_BIT)
    for (const wave of WAVES) {
      fillWave(strip, wave, seconds, width, height, pixel, shape)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, strip)
      gl.uniform1f(uniforms.opacity, wave.opacity)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, POINTS * 2)
    }
  }

  const tick = (now) => {
    const passed = (now - last) / 1000
    const step = Math.min(passed, 0.1) // A hidden tab must not cause a jump.
    last = now
    if (isAwake()) {
      seconds += step
      shown += Math.min(passed, 1) // Dropped frames must not make them late.
      draw()
    }
    frame = requestAnimationFrame(tick)
  }
  const update = () => {
    cancelAnimationFrame(frame)
    if (!ready || !size || !visible) return
    if (still.matches) return draw()
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!ready || !width || !height) return
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(maxPixels / (width * height)))
    canvas.width = Math.floor(width * scale)
    canvas.height = Math.floor(height * scale)
    // The box the waves cross from corner to corner: the canvas, unless its CSS gives insets
    // for it as fractions, such as `--waves-box: 0.4 -0.3 0 -0.3`.
    const [top, right, bottom, left] = (getComputedStyle(canvas).getPropertyValue('--waves-box') || '0 0 0 0').trim().split(/\s+/).map(Number)
    const box = { width: width * (1 - left - right), height: height * (1 - top - bottom) }
    size = { ...box, pixel: width / canvas.width }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uniforms.canvas, width, height)
    gl.uniform2f(uniforms.offset, width * left, height * top)
    gl.uniform2f(uniforms.size, box.width, box.height)
    gl.uniform2fv(uniforms.lens, lens(box.width, box.height))
    gl.uniform1f(uniforms.pixel, size.pixel)
    draw() // Resizing clears the canvas, so refill it before it is seen empty.
    update()
  }

  const onLost = (event) => {
    event.preventDefault() // Lets the browser give it back.
    ready = false
    cancelAnimationFrame(frame)
  }
  const onRestored = () => {
    ready = setUp()
    resize()
  }

  let ready = setUp()
  const resizing = new ResizeObserver(resize)
  const seeing = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }, { threshold: 0.15 })
  resizing.observe(canvas)
  seeing.observe(canvas)
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)
  still.addEventListener('change', update)

  return () => {
    cancelAnimationFrame(frame)
    resizing.disconnect()
    seeing.disconnect()
    canvas.removeEventListener('webglcontextlost', onLost)
    canvas.removeEventListener('webglcontextrestored', onRestored)
    still.removeEventListener('change', update)
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
  }
}
