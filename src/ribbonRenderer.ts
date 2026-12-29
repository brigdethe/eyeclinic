import { revealProgress } from './preloader.ts'
import { animate } from './animation.ts'
import { advance, focusPlane, type Line } from './waves.ts'
import { isolation, perfEnabled, setRendererInfo } from './perf.ts'
import { backingSize, createRibbon, fillBarrier, fillRibbon, STRIDE } from './ribbonGeometry.ts'
import { fragmentShader, vertexShader } from './ribbonShaders.ts'
import type { MotionState } from './rendererPolicy.ts'

export type RendererOptions = {
  externalBarrier?: boolean
  revealElapsed?: number
  lines: Line[]
  states: MotionState[]
  paused: boolean
  onFailure: (reason: string) => void
}

// Owns the only wave animation callback. React updates parameters only on edits.
export function startRibbonRenderer(canvas: HTMLCanvasElement, options: RendererOptions) {
  const gl = canvas.getContext('webgl', {
    alpha: true, premultipliedAlpha: true, antialias: false,
    depth: false, stencil: false, preserveDrawingBuffer: false,
  })
  if (!gl) throw Error('WebGL unavailable')
  const shaders: WebGLShader[] = []
  let program: WebGLProgram | null = null, buffer: WebGLBuffer | null = null
  const release = () => {
    if (buffer) gl.deleteBuffer(buffer)
    if (program) gl.deleteProgram(program)
    shaders.forEach(shader => gl.deleteShader(shader))
  }
  try {
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
      const shader = gl.createShader(kind)
      if (!shader) throw Error('WebGL shader allocation failed')
      shaders.push(shader)
      gl.shaderSource(shader, source); gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error('WebGL shader compile failed: ' + gl.getShaderInfoLog(shader))
    }
    program = gl.createProgram()
    if (!program) throw Error('WebGL program allocation failed')
    shaders.forEach(shader => gl.attachShader(program!, shader))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('WebGL shader link failed: ' + gl.getProgramInfoLog(program))
    buffer = gl.createBuffer()
    if (!buffer) throw Error('WebGL buffer allocation failed')
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    const ribbon = createRibbon(), barrier = new Float32Array(4 * STRIDE)
    // Fixed storage; neither CPU arrays nor GPU buffers are recreated per frame.
    gl.bufferData(gl.ARRAY_BUFFER, ribbon.vertices.byteLength, gl.DYNAMIC_DRAW)
    const location = gl.getAttribLocation(program, 'a_ribbon')
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, STRIDE, gl.FLOAT, false, 0, 0)
    const uniform = (name: string) => gl.getUniformLocation(program!, name)
    const viewport = uniform('u_viewport'), backing = uniform('u_backing'), pixelUniform = uniform('u_pixel')
    const focusOrigin=uniform('u_focusOrigin')
    const opacity = uniform('u_opacity'), crisp = uniform('u_crisp'), reveal = uniform('u_reveal')
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0, 0, 0, 0)
    const maxSize = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number
    let width = 0, height = 0, pixel = 1, dead = false, failed = false
    let lines = options.lines, paused = options.paused, vertices = 0
    let revealElapsed = options.revealElapsed ?? 500
    let revealValue = -1
    const states = options.states
    let stop: (() => void) | undefined
    const fail = (reason: string) => {
      if (dead || failed) return
      failed = true
      stop?.(); stop = undefined
      options.onFailure(reason)
    }
    const draw = (seconds: number) => {
      if (dead || failed || !width || !height) return
      revealElapsed = Math.min(500, revealElapsed + seconds * 1000)
      const progress = revealProgress(revealElapsed)
      if (progress !== revealValue) {
        gl.uniform1f(reveal, progress)
        canvas.dataset.reveal = revealElapsed >= 500 ? 'done' : 'active'
        revealValue = progress
      }
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(crisp, isolation === 'no-filters' ? 1 : 0)
      vertices = 0
      lines.forEach((line, i) => {
        const state = states[i] ??= { travel: 0, bend: 0 }
        advance(state, line, seconds)
        const count = fillRibbon(ribbon, line, state.travel, state.bend, width, height, pixel)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, ribbon.vertices.subarray(0, count * STRIDE))
        gl.uniform1f(opacity, line.opacity / 100)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, count)
        vertices += count
      })
      const plane = focusPlane(width, height, lines)
      const count = fillBarrier(barrier, plane.start, plane.end, pixel)
      if (count && !options.externalBarrier) {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, barrier)
        // 2 keeps the shared barrier crisp and exempt from wave contrast.
        gl.uniform1f(opacity, 0.22); gl.uniform1f(crisp, 2)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, count)
      }
      if (perfEnabled) setRendererInfo({ renderer: 'webgl', reason: 'default', backing: [canvas.width, canvas.height], vertices: vertices + count, effectiveDpr: 1 / pixel })
    }
    const resize = () => {
      if (dead || failed) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const size = backingSize(rect.width, rect.height, window.devicePixelRatio, maxSize)
      if (width === rect.width && height === rect.height && canvas.width === size.width && canvas.height === size.height) return
      width = rect.width; height = rect.height
      canvas.width = size.width; canvas.height = size.height
      pixel = Math.max(width / size.width, height / size.height)
      gl.viewport(0, 0, size.width, size.height)
      const origin=focusPlane(width,height,lines).origin
      gl.uniform2f(focusOrigin,origin[0],origin[1])
      gl.uniform2f(viewport, width, height); gl.uniform2f(backing, size.width, size.height)
      gl.uniform1f(pixelUniform, pixel)
      draw(0)
      // Check allocation only at resize, never synchronize the GPU every frame.
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) fail('WebGL drawing buffer unavailable')
    }
    const observer = new ResizeObserver(resize)
    const lost = (event: Event) => {
      event.preventDefault()
      fail('WebGL context lost')
    }
    canvas.addEventListener('webglcontextlost', lost)
    observer.observe(canvas)
    window.addEventListener('resize', resize)
    resize()
    const schedule = () => {
      stop?.(); stop = undefined
      if (!paused && !dead && !failed) stop = animate(delta => draw(delta / 1000), false, 'waves')
    }
    schedule()
    return {
      setLines(next: Line[]) { lines = next; states.length = lines.length; draw(0) },
      setPaused(next: boolean) { if (paused !== next) { paused = next; if (paused) { revealElapsed = 500; draw(0) }; schedule() } },
      destroy() {
        dead = true; stop?.(); observer.disconnect()
        window.removeEventListener('resize', resize)
        canvas.removeEventListener('webglcontextlost', lost)
        release()
      },
    }
  } catch (error) {
    release()
    throw error
  }
}
